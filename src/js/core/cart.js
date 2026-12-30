/* cart.js — keranjang + kalkulasi total (sumber kebenaran dihitung ulang,
   bukan mempercayai angka dari frontend secara mentah — lihat Formula Registry) */
App.cart = (function(){
  const S = () => App.db.state;
  function key(){
    const u = App.auth.user();
    return u ? 'u:' + u.id : 'g:anon';
  }
  function items(){ return S().carts[key()] || []; }
  function save(items){
    S().carts[key()] = items;
    App.db.save();
    App.chrome.updateBadges();
  }
  function add(productId, qty){
    const p = S().products.find(x => x.id === productId);
    if (!p || !p.active) return { ok: false, msg: 'Produk tidak tersedia.' };
    const it = items();
    const cur = it.find(i => i.productId === productId);
    const newQty = (cur ? cur.qty : 0) + qty;
    if (p.stock < newQty) return { ok: false, msg: `Stok tersedia ${p.stock} ${p.unit}.` };
    if (cur) cur.qty = newQty; else it.push({ productId, qty, note: '' });
    save(it);
    return { ok: true };
  }
  function setQty(productId, qty){
    const p = S().products.find(x => x.id === productId);
    const it = items();
    const cur = it.find(i => i.productId === productId);
    if (!cur || !p) return;
    if (qty <= 0) return remove(productId);
    if (qty > p.stock){ App.ui.toast(`Maksimal stok ${p.stock} ${p.unit}`, 'warn'); qty = p.stock; }
    cur.qty = qty; save(it);
  }
  function setNote(productId, note){
    const cur = items().find(i => i.productId === productId);
    if (cur){ cur.note = note.slice(0, 120); save(items()); }
  }
  function remove(productId){ save(items().filter(i => i.productId !== productId)); }
  function clear(){ save([]); S().carts['_coupon:' + key()] = null; App.db.save(); }
  function coupon(c){ if (c === undefined) return S().carts['_coupon:' + key()] || null; S().carts['_coupon:' + key()] = c; App.db.save(); }

  /* ----- Formula Registry (docs/05-formula-registry) -----
     unitPrice = promoPrice ?? price
     subtotal  = Σ qty × unitPrice
     diskon    = kupon: percent → min(round(subtotal×value/100), max) — hanya jika subtotal ≥ minBuy
                 shipping → 0 pada ongkir
     ongkir    = pickup → 0; else (subtotal ≥ freeOngkirMin ? 0 : flatFee)
     total     = subtotal − diskon + ongkir + serviceFee(0) */
  function totals(){
    const it = items();
    let subtotal = 0, count = 0;
    for (const i of it){
      const p = S().products.find(x => x.id === i.productId);
      if (!p || !p.active) continue;
      const unitPrice = p.promoPrice || p.price;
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
    for (const i of it){
      const p = S().products.find(x => x.id === i.productId);
      if (!p || !p.active){ problems.push('Ada produk yang sudah tidak tersedia.'); break; }
      if (i.qty > p.stock) problems.push(`${p.name}: sisa stok ${p.stock}.`);
    }
    const min = S().settings.delivery.minOrder;
    if (min > 0 && totals().subtotal < min) problems.push(`Minimal belanja ${App.util.rp(min)}.`);
    return problems;
  }
  return { key, items, add, setQty, setNote, remove, clear, coupon, totals, applyCoupon, removeCoupon, validate, save };
})();
