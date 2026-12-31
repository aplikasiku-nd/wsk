/* cart.js (view) — halaman keranjang + kupon */
App.views.cart = (function(){
  const U = App.util;
  function render(){
    const s = App.db.state;
    const items = App.cart.items();
    const t = App.cart.totals();
    const c = App.cart.coupon();
    if (!items.length) return `
      <div class="wrap"><div class="empty" style="padding-top:70px">
        <div class="e-ico">🛒</div><h3>Keranjang masih kosong</h3>
        <p class="muted small mb8">Yuk isi keranjangmu dengan produk segar hari ini.</p>
        <a class="btn btn-primary mt8" href="#/katalog">Mulai Belanja</a>
      </div></div>`;
    /* item bermasalah: produk hilang / nonaktif / stok habis → SOLD OUT, tidak ikut checkout;
       stok kurang dari jumlah diminta → peringatan, kurangi jumlahnya */
    const dead = items.filter(i => { const p = s.products.find(x => x.id === i.productId); return !p || !p.active || p.stock <= 0; });
    const insuff = items.filter(i => { const p = s.products.find(x => x.id === i.productId); return p && p.active && p.stock > 0 && p.stock < i.qty; });
    const blocked = dead.length > 0 || insuff.length > 0 || t.subtotal <= 0;
    return `
    <div class="wrap">
      <h1 style="font-size:22px;margin:14px 0 14px">Keranjang <span class="muted" style="font-size:14px;font-weight:600">(${items.length} produk)</span></h1>
      ${(dead.length || insuff.length) ? `<div class="panel" style="background:var(--danger-soft,#FDECEC);border:1px solid var(--danger);border-radius:12px;padding:10px 14px;margin-bottom:12px">
        <b class="small" style="color:var(--danger)">🚫 Pesanan tidak dapat diproses dulu</b>
        <div class="small muted mt8">${dead.length ? `${dead.length} produk <b>SOLD OUT / tidak tersedia</b> — hapus lewat tombol <b>Hapus</b> di baris produk.` : ''}
        ${insuff.length ? `${insuff.length} produk <b>jumlahnya melebihi sisa stok</b> — kurangi jumlahnya agar bisa checkout.` : ''}</div>
      </div>` : ''}
      <div class="cart-layout">
        <div class="panel" style="padding:0">
          ${items.map(i => {
            const p = s.products.find(x => x.id === i.productId);
            const isDead = !p || !p.active || p.stock <= 0 || App.storefront.catHidden(p);   /* kategori nonaktif → tidak tersedia (v0.9.6) */
            const isInsuff = !isDead && p.stock < i.qty;
            const catIdx = p ? (parseInt((p.categoryId || 'c0').slice(1), 10) || 0) : 0;
            const isPwyw = i.customPrice != null;                       /* baris seikhlasnya (v0.9.3) */
            const unitPrice = isPwyw ? i.customPrice : (p ? (p.promoPrice || p.price) : 0);
            const lk = i.lid || i.productId;                            /* kunci baris (lid utk baris baru) */
            const name = p ? p.name : i.productId;
            return `<div class="cart-item" style="${isDead ? 'opacity:.62;background:var(--surface2,#f4f6f4)' : ''}">
              <div class="ci-art cgrad-${catIdx}">${p && p.imageUrl ? `<img src="${p.imageUrl}" alt="${U.esc(name)}">` : (p ? p.emoji : '❔')}
                ${isDead ? '<div class="soldout-ov"><span>SOLD OUT</span></div>' : ''}</div>
              <div class="ci-mid">
                <div class="ci-name">${U.esc(name)} ${isDead ? '<span class="badge b-red">SOLD OUT</span>' : ''}${isInsuff ? `<span class="badge b-amber">Sisa stok ${p.stock}</span>` : ''}${isPwyw ? ' <span class="badge b-accent">💝 seikhlasnya</span>' : ''}</div>
                <div class="ci-unit">${p
                  ? (isPwyw
                      ? `${U.rp(unitPrice)} / ${U.esc(p.unit)} <span class="tiny muted">(harga tertera ${U.rp(p.promoPrice || p.price)})</span>`
                      : `${U.rp(unitPrice)} / ${U.esc(p.unit)} ${p.promoPrice ? '<span class="badge b-red" style="margin-left:4px">PROMO</span>' : ''}`)
                  : 'produk sudah tidak tersedia'}</div>
                ${!isDead ? `<input class="input ci-note" style="margin-top:6px;padding:6px 10px;font-size:12.5px" placeholder="Catatan (mis: pilih yang segar)"
                  value="${U.esc(i.note || '')}" onchange="App.cart.setNote('${lk}', this.value)">` : `<div class="tiny muted" style="margin-top:6px">Stok habis — tidak bisa dipesan</div>`}
              </div>
              <div class="ci-right">
                ${isDead ? `<div class="tiny muted" style="padding:4px 0">×${i.qty}</div>` : App.ui.stepper('ci-' + lk, i.qty, { min: 0 })}
                ${!isDead ? `<div class="ci-total">${U.rp(unitPrice * i.qty)}</div>` : ''}
                <button class="ci-del" onclick="App.storefront.cartRemove('${lk}')">Hapus</button>
              </div>
            </div>`;
          }).join('')}
        </div>
        <div class="panel sum-card">
          <h3 style="font-size:16px;margin-bottom:10px">Ringkasan</h3>
          <div class="coupon-row">
            <input class="input" id="coupon-input" placeholder="Kode kupon (mis: SEGAR10)" value="${c ? U.esc(c.code) : ''}" ${blocked ? 'disabled' : ''}>
            <button class="btn btn-outline btn-sm" id="coupon-apply" ${blocked ? 'disabled' : ''}>Terapkan</button>
          </div>
          ${c ? `<div class="small" style="color:var(--ok);margin-bottom:8px">✅ ${U.esc(c.code)} aktif — ${U.esc(c.note)}
            <button class="ci-del" onclick="App.cart.removeCoupon();App.router.render()">hapus</button></div>` : ''}
          <div class="sum-row"><span>Subtotal (${t.count} item)</span><b>${U.rp(t.subtotal)}</b></div>
          ${t.discount ? `<div class="sum-row disc"><span>Diskon kupon</span><b>−${U.rp(t.discount)}</b></div>` : ''}
          <div class="sum-row"><span>Ongkir (estimasi)</span><span>${t.deliveryFeePreview === 0 ? 'Gratis 🎉' : U.rp(t.deliveryFeePreview)}</span></div>
          <div class="sum-row"><span>Total sementara</span><b>${U.rp(t.subtotal - t.discount + t.deliveryFeePreview)}</b></div>
          <div class="sum-row tot"><span>Total*</span><span>${U.rp(t.subtotal - t.discount + t.deliveryFeePreview)}</span></div>
          ${blocked ? `<a class="btn btn-primary btn-block mt16" style="opacity:.5;pointer-events:none" aria-disabled="true" href="javascript:void(0)">🚫 Bereskan produk SOLD OUT / stok kurang dulu</a>`
            : `<a class="btn btn-primary btn-block mt16" href="#/checkout">Lanjut ke Checkout →</a>`}
          <a class="btn btn-ghost btn-block mt8" href="#/katalog">+ Tambah produk lain</a>
          <p class="tiny muted mt8">*Dihitung ulang saat checkout (pilih zona/slot pengiriman di sana).</p>
        </div>
      </div>
    </div>`;
  }
  function after(){
    const items = App.cart.items();
    const s = App.db.state;
    window.App._qtyHandlers = window.App._qtyHandlers || {};
    items.forEach(i => {
      const p = s.products.find(x => x.id === i.productId);
      if (!p || !p.active || p.stock <= 0) return;   /* item SOLD OUT: tanpa stepper */
      const lk = i.lid || i.productId;
      App._qtyHandlers['ci-' + lk] = dir => { App.cart.setQty(lk, i.qty + dir); App.router.render(); };
    });
    const btn = document.getElementById('coupon-apply');
    if (btn) btn.addEventListener('click', () => {
      const res = App.cart.applyCoupon(document.getElementById('coupon-input').value);
      App.ui.toast(res.msg, res.ok ? 'ok' : 'err');
      if (res.ok) App.router.render();
    });
  }
  return { render, after };
})();
