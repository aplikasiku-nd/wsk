/* cart.js — keranjang + kalkulasi total (sumber kebenaran dihitung ulang,
   bukan mempercayai angka dari frontend secara mentah — lihat Formula Registry) */
App.cart = (function(){
  const S = () => App.db.state;
  function key(){
    const u = App.auth.user();
    return u ? 'u:' + u.id : 'g:anon';
  }
  function items(){ return S().carts[key()] || []; }
  /* kunci baris keranjang: lid utk baris baru; produkId utk data lama (pra-v0.9.3) */
  function lineKey(i){ return i.lid || i.productId; }
  function save(items){
    S().carts[key()] = items;
    App.db.save();
    App.chrome.updateBadges();
  }
  /* add(productId, qty, opts) — opts.price = harga seikhlasnya per unit (v0.9.3).
     Baris digabung hanya bila produk & harga sama; harga beda = baris terpisah.
     Stok dicek sebagai TOTAL semua baris produk tsb (harga normal + seikhlasnya). */
  function add(productId, qty, opts={}){
    const p = S().products.find(x => x.id === productId);
    if (!p || !p.active) return { ok: false, msg: 'Produk tidak tersedia.' };
    const it = items();
    const custom = (opts && opts.price != null) ? Math.max(0, Math.round(opts.price)) : null;
    const totalOf = id => it.filter(i => i.productId === id).reduce((s, i) => s + i.qty, 0);
    if (p.stock < totalOf(productId) + qty) return { ok: false, msg: `Stok tersedia ${p.stock} ${p.unit}.` };
    const cur = custom != null
      ? it.find(i => i.productId === productId && i.customPrice === custom)
      : it.find(i => i.productId === productId && i.customPrice == null);
    if (cur) cur.qty += qty;
    else it.push(Object.assign({ productId, qty, note: '', lid: App.util.uid() },
      custom != null ? { customPrice: custom, pwyw: true } : {}));
    save(it);
    return { ok: true };
  }
  function setQty(key, qty){
    const it = items();
    const cur = it.find(i => lineKey(i) === key);
    if (!cur) return;
    const p = S().products.find(x => x.id === cur.productId);
    if (!p) return;
    if (qty <= 0) return remove(key);
    const others = it.filter(i => i !== cur && i.productId === cur.productId).reduce((s, i) => s + i.qty, 0);
    const avail = Math.max(0, p.stock - others);   /* sisa utk baris ini = stok − baris lain produk sama */
    if (qty > avail){ App.ui.toast(`Maksimal stok ${avail} ${p.unit}`, 'warn'); qty = avail; }
    if (qty <= 0) return;
    cur.qty = qty; save(it);
  }
  function setNote(key, note){
    const cur = items().find(i => lineKey(i) === key);
    if (cur){ cur.note = note.slice(0, 120); save(items()); }
  }
  function remove(key){ save(items().filter(i => lineKey(i) !== key)); }
  function clear(){ save([]); S().carts['_coupon:' + key()] = null; App.db.save(); }
  function coupon(c){ if (c === undefined) return S().carts['_coupon:' + key()] || null; S().carts['_coupon:' + key()] = c; App.db.save(); }

  /* ----- Formula Registry (docs/05-formula-registry) -----
     unitPrice = promoPrice ?? price
     subtotal  = Σ qty × unitPrice
     diskon    = kupon: percent → min(round(subtotal×value/100), max) — hanya jika subtotal ≥ minBuy
                 shipping → 0 pada ongkir
     ongkir    = pickup → 0; else (subtotal ≥ freeOngkirMin ? 0 : flatFee)
     total     = subtotal − diskon + ongkir + serviceFee(0)
     (v0.9.6) produk dgn kategori nonaktif dianggap tidak tersedia — tidak ikut subtotal */
  function catHidden(p){
    if (!p) return true;
    const c = S().categories.find(x => x.id === p.categoryId);
    return c ? c.active === false : false;
  }
  function totals(){
    const it = items();
    let subtotal = 0, count = 0;
    for (const i of it){
      const p = S().products.find(x => x.id === i.productId);
      if (!p || !p.active || catHidden(p)) continue;
      const unitPrice = i.customPrice != null ? i.customPrice : (p.promoPrice || p.price);   /* seikhlasnya (v0.9.3) */
      subtotal += unitPrice * i.qty; count += i.qty;
    }
    const del = S().settings.delivery;
    const c = coupon();
    let discount = 0, freeShip = false;
    if (c && c.active && subtotal >= c.minBuy){
      if (c.type === 'percent') discount = Math.min(Math.round(subtotal * c.value / 100), c.max || Infinity);
      if (c.type === 'flat') discount = Math.min(c.value, subtotal);   /* F-12: potongan tetap */
      if (c.type === 'shipping'){ freeShip = true; }
    }
    return { subtotal, count, discount, freeShip, serviceFee: 0, deliveryFeePreview: (subtotal >= del.freeOngkirMin || freeShip) ? 0 : del.flatFee };
  }
  function applyCoupon(code){
    const codeU = code.trim().toUpperCase();
    const c = S().settings.coupons.find(x => x.code === codeU);
    if (!c || !c.active) return { ok: false, msg: 'Kode kupon tidak valid atau tidak aktif.' };
    const t = totals();
    if (t.subtotal < c.minBuy) return { ok: false, msg: `Min. belanja Rp${(c.minBuy).toLocaleString('id-ID')} untuk kupon ini.` };
    coupon(c);
    return { ok: true, msg: 'Kupon diterapkan: ' + c.code };
  }
  function removeCoupon(){ coupon(null); }
  function validate(){
    const problems = [];
    const it = items();
    if (!it.length) problems.push('Keranjang masih kosong.');
    const byProd = {};
    for (const i of it){
      const p = S().products.find(x => x.id === i.productId);
      if (!p || !p.active){ problems.push('Ada produk yang sudah tidak tersedia.'); break; }
      if (catHidden(p)){ problems.push(`Produk "${p.name}" sedang tidak tersedia (kategori disembunyikan toko).`); break; }
      byProd[i.productId] = (byProd[i.productId] || 0) + i.qty;   /* total lintas baris (normal + seikhlasna) */
    }
    for (const [pid, q] of Object.entries(byProd)){
      const p = S().products.find(x => x.id === pid);
      if (p && q > p.stock) problems.push(`${p.name}: sisa stok ${p.stock}.`);
    }
    const min = S().settings.delivery.minOrder;
    if (min > 0 && totals().subtotal < min) problems.push(`Minimal belanja ${App.util.rp(min)}.`);
    return problems;
  }
  return { key, items, add, setQty, setNote, remove, clear, coupon, totals, applyCoupon, removeCoupon, validate, save };
})();
