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
    return `
    <div class="wrap">
      <h1 style="font-size:22px;margin:14px 0 14px">Keranjang <span class="muted" style="font-size:14px;font-weight:600">(${items.length} produk)</span></h1>
      <div class="cart-layout">
        <div class="panel" style="padding:0">
          ${items.map(i => {
            const p = s.products.find(x => x.id === i.productId);
            const catIdx = parseInt((p.categoryId || 'c0').slice(1), 10) || 0;
            const unitPrice = p.promoPrice || p.price;
            return `<div class="cart-item">
              <div class="ci-art cgrad-${catIdx}">${p.imageUrl ? `<img src="${p.imageUrl}" alt="${U.esc(p.name)}">` : p.emoji}</div>
              <div class="ci-mid">
                <div class="ci-name">${U.esc(p.name)}</div>
                <div class="ci-unit">${U.rp(unitPrice)} / ${U.esc(p.unit)} ${p.promoPrice ? `<span class="badge b-red" style="margin-left:4px">PROMO</span>` : ''}</div>
                <input class="input ci-note" style="margin-top:6px;padding:6px 10px;font-size:12.5px" placeholder="Catatan (mis: pilih yang segar)"
                  value="${U.esc(i.note || '')}" onchange="App.cart.setNote('${p.id}', this.value)">
              </div>
              <div class="ci-right">
                ${App.ui.stepper('ci-' + p.id, i.qty, { min: 0 })}
                <div class="ci-total">${U.rp(unitPrice * i.qty)}</div>
                <button class="ci-del" onclick="App.storefront.cartRemove('${p.id}')">Hapus</button>
              </div>
            </div>`;
          }).join('')}
        </div>
        <div class="panel sum-card">
          <h3 style="font-size:16px;margin-bottom:10px">Ringkasan</h3>
          <div class="coupon-row">
            <input class="input" id="coupon-input" placeholder="Kode kupon (mis: SEGAR10)" value="${c ? U.esc(c.code) : ''}">
            <button class="btn btn-outline btn-sm" id="coupon-apply">Terapkan</button>
          </div>
          ${c ? `<div class="small" style="color:var(--ok);margin-bottom:8px">✅ ${U.esc(c.code)} aktif — ${U.esc(c.note)}
            <button class="ci-del" onclick="App.cart.removeCoupon();App.router.render()">hapus</button></div>` : ''}
          <div class="sum-row"><span>Subtotal (${t.count} item)</span><b>${U.rp(t.subtotal)}</b></div>
          ${t.discount ? `<div class="sum-row disc"><span>Diskon kupon</span><b>−${U.rp(t.discount)}</b></div>` : ''}
          <div class="sum-row"><span>Ongkir (estimasi)</span><span>${t.deliveryFeePreview === 0 ? 'Gratis 🎉' : U.rp(t.deliveryFeePreview)}</span></div>
          <div class="sum-row"><span>Total sementara</span><b>${U.rp(t.subtotal - t.discount + t.deliveryFeePreview)}</b></div>
          <div class="sum-row tot"><span>Total*</span><span>${U.rp(t.subtotal - t.discount + t.deliveryFeePreview)}</span></div>
          <p class="tiny muted mt8">*Dihitung ulang saat checkout (pilih zona/slot pengiriman di sana).</p>
          <a class="btn btn-primary btn-block mt16" href="#/checkout">Lanjut ke Checkout →</a>
          <a class="btn btn-ghost btn-block mt8" href="#/katalog">+ Tambah produk lain</a>
        </div>
      </div>
    </div>`;
  }
  function after(){
    const items = App.cart.items();
    window.App._qtyHandlers = window.App._qtyHandlers || {};
    items.forEach(i => {
      const p = App.db.state.products.find(x => x.id === i.productId);
      App._qtyHandlers['ci-' + p.id] = dir => { App.cart.setQty(p.id, i.qty + dir); App.router.render(); };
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
