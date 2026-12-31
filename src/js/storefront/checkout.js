/* checkout.js — alur checkout: data, pengiriman, pembayaran, konfirmasi */
App.views.checkout = (function(){
  const U = App.util;
  let deliveryMethod = 'kirim', paymentMethod = 'cod';
  function render(){
    const s = App.db.state;
    const st = s.settings;
    const items = App.cart.items();
    if (!items.length) return App.views.cart.render();
    const me = App.auth.user();
    if (!st.features.guestCheckout && !me) return App.views.login.render({ segs: [], params: {} }); /* guard guest checkout off */
    const myCust = me ? s.customers.find(c => c.userId === me.id) : null;
    const t = App.cart.totals();
    const c = App.cart.coupon();
    const vendorSet = new Set(items.map(i => { const pr = s.products.find(x => x.id === i.productId); return pr && pr.vendorId; }).filter(Boolean));
    const multiNote = (st.features.multiVendor && vendorSet.size > 1)
      ? `<div class="panel mt8" style="background:var(--brand-softer);padding:10px 13px"><span class="small">🤝 Pesanan berisi produk dari <b>${vendorSet.size} mitra</b> — pengiriman &amp; penyiapan dikoordinasikan marketplace.</span></div>` : '';
    /* item SOLD OUT / tidak tersedia → pesanan diblokir */
    const deadItems = items.filter(i => { const pr = s.products.find(x => x.id === i.productId); return !pr || !pr.active || App.storefront.catHidden(pr) || pr.stock < i.qty; });
    const blocked = deadItems.length > 0 || t.subtotal <= 0;
    const fee = deliveryMethod === 'pickup' ? 0 : ((t.subtotal >= st.delivery.freeOngkirMin || (c && c.type === 'shipping' && t.subtotal >= c.minBuy)) ? 0 : st.delivery.flatFee);
    const total = t.subtotal - t.discount + fee;
    return `
    <div class="wrap">
      <h1 style="font-size:22px;margin:14px 0">Checkout</h1>
      <div class="cart-layout co-form">
        <div>
          <div class="panel">
            <h3 style="font-size:15px;margin-bottom:12px">1. Data Penerima</h3>
            <div class="frow">
              <div class="field"><label>Nama lengkap <span class="req">*</span></label>
                <input class="input" id="co-name" value="${U.esc(me ? me.name : myCust ? myCust.name : '')}" placeholder="Nama penerima"></div>
              <div class="field"><label>No. WhatsApp / HP <span class="req">*</span></label>
                <input class="input" id="co-phone" value="${U.esc(me ? (me.phone || '') : '')}" placeholder="08xxxxxxxxxx"></div>
            </div>
            <div class="field"><label>Alamat lengkap ${deliveryMethod === 'kirim' ? '<span class="req">*</span>' : '(opsional jika ambil di toko)'}</label>
              <textarea class="input" id="co-addr" placeholder="Jalan, nomor rumah, RT/RW, kecamatan, kota">${U.esc(myCust ? myCust.address || '' : '')}</textarea></div>
            <div class="field"><label>Catatan pesanan (opsional)</label>
              <input class="input" id="co-note" placeholder="mis: tolong pisahkan cabai"></div>
          </div>
          <div class="panel">
            <h3 style="font-size:15px;margin-bottom:12px">2. Metode Pengiriman</h3>
            <div class="opt-list">
              <label class="del-opt ${deliveryMethod === 'kirim' ? 'sel' : ''}">
                <input type="radio" name="dm" value="kirim" ${deliveryMethod === 'kirim' ? 'checked' : ''}>
                <div><div class="pt">🛵 Diantar kurir</div>
                <div class="pd2">${fee === 0 ? 'Gratis ongkir' : U.rp(st.delivery.flatFee)} • sampai 5 km dari toko</div></div></label>
              <label class="del-opt ${deliveryMethod === 'pickup' ? 'sel' : ''}">
                <input type="radio" name="dm" value="pickup" ${deliveryMethod === 'pickup' ? 'checked' : ''}>
                <div><div class="pt">🏬 Ambil di toko</div><div class="pd2">${U.esc(st.address)}</div></div></label>
            </div>
            ${deliveryMethod === 'kirim' ? `<div class="field mt8"><label>Pilih slot pengiriman</label>
              <select class="input" id="co-slot">${st.delivery.slots.map(sl => `<option>${sl}</option>`).join('')}</select></div>` : ''}
          </div>
          <div class="panel">
            <h3 style="font-size:15px;margin-bottom:12px">3. Metode Pembayaran</h3>
            <div class="opt-list">
              ${st.features.codPayment ? `<label class="pay-opt ${paymentMethod === 'cod' ? 'sel' : ''}">
                <input type="radio" name="pm" value="cod" ${paymentMethod === 'cod' ? 'checked' : ''}>
                <div><div class="pt">💵 COD — Bayar saat barang tiba</div><div class="pd2">Siapkan uang pas; kurir membawa kembalian terbatas</div></div></label>` : ''}
              ${st.features.transferPayment ? `<label class="pay-opt ${paymentMethod === 'transfer' ? 'sel' : ''}">
                <input type="radio" name="pm" value="transfer" ${paymentMethod === 'transfer' ? 'checked' : ''}>
                <div><div class="pt">🏦 Transfer bank</div>
                <div class="pd2">${st.bankAccounts.map(b => U.esc(b.bank) + ' ' + U.esc(b.no)).join(' • ')}</div></div></label>` : ''}
              ${st.features.qrisPayment ? `<label class="pay-opt ${paymentMethod === 'qris' ? 'sel' : ''}">
                <input type="radio" name="pm" value="qris" ${paymentMethod === 'qris' ? 'checked' : ''}>
                <div><div class="pt">📱 QRIS — scan &amp; bayar</div>
                <div class="pd2">Kode QR ditampilkan setelah pesanan dibuat (semua e-wallet/bank)</div></div></label>` : ''}
            </div>
            <p class="tiny muted mt8">Pembayaran gateway (QRIS otomatis, VA) tersedia pada fase berikutnya — lihat roadmap.</p>
          </div>
        </div>
        <div class="panel sum-card">
          <h3 style="font-size:16px;margin-bottom:10px">Ringkasan Pesanan</h3>
          ${items.map(i => { const p = s.products.find(x => x.id === i.productId);
            if (!p) return `<div class="sum-row" style="color:var(--danger)"><span>Produk tidak tersedia ×${i.qty} <span class="badge b-red">SOLD OUT</span></span></div>`;
            const dead = !p.active || p.stock < i.qty;
            const up = i.customPrice != null ? i.customPrice : (p.promoPrice || p.price);   /* seikhlasnya (v0.9.3) */
            return `<div class="sum-row" style="${dead ? 'color:var(--danger)' : ''}"><span>${p.emoji} ${U.esc(p.name)} ×${i.qty}${i.customPrice != null ? ' <span class="badge b-accent">💝</span>' : ''}${dead ? ' <span class="badge b-red">SOLD OUT</span>' : ''}${(p.vendorId && st.features.multiVendor && !dead) ? ` <span class="tiny muted">(${U.esc(p.vendor)})</span>` : ''}</span>${dead ? '' : `<b>${U.rp(up * i.qty)}</b>`}</div>`; }).join('')}
          ${multiNote}
          ${blocked ? `<div class="panel" style="background:var(--danger-soft,#FDECEC);border:1px solid var(--danger);border-radius:10px;padding:9px 12px;margin-top:8px">
            <b class="small" style="color:var(--danger)">🚫 Pesanan tidak dapat dibuat</b>
            <div class="tiny muted" style="margin-top:4px">Ada produk SOLD OUT / stok tidak mencukupi di keranjang. Kembali ke <a href="#/keranjang" style="font-weight:700">Keranjang</a>, hapus produk tersebut, lalu lanjutkan.</div></div>` : ''}
          <div class="sum-row" style="margin-top:8px"><span>Subtotal</span><b>${U.rp(t.subtotal)}</b></div>
          ${t.discount ? `<div class="sum-row disc"><span>Diskon ${U.esc((c && c.code) || '')}</span><b>−${U.rp(t.discount)}</b></div>` : ''}
          <div class="sum-row"><span>Ongkir</span><span>${fee === 0 ? 'Gratis 🎉' : U.rp(fee)}</span></div>
          ${s.settings.features.loyalty ? `<p class="tiny muted">💚 Kamu mendapat ~${Math.floor(total / App.cfg.LOYALTY_DIVISOR)} poin dari pesanan ini</p>` : ''}
          <div class="sum-row tot"><span>Total bayar</span><span>${U.rp(total)}</span></div>
          ${blocked
            ? `<button class="btn btn-primary btn-block mt16" style="opacity:.5" aria-disabled="true" onclick="App.ui.toast('Hapus produk SOLD OUT dari keranjang terlebih dahulu.','err')">🚫 Pesanan diblokir — ada produk SOLD OUT</button>`
            : `<button class="btn btn-primary btn-block mt16" id="co-submit">✅ Buat Pesanan</button>`}
          <p class="tiny muted mt8 center">Dengan membuat pesanan kamu menyetujui ketentuan ${U.esc(st.storeName)}.</p>
        </div>
      </div>
    </div>`;
  }
  function after(){
    /* bila keranjang kosong, view fallback keranjang yang dirender — tidak ada form */
    if (!document.getElementById('co-submit')) return;
    const st = App.db.state.settings;
    document.querySelectorAll('input[name="dm"]').forEach(el => el.addEventListener('change', e => {
      deliveryMethod = e.target.value; App.router.render(); }));
    document.querySelectorAll('input[name="pm"]').forEach(el => el.addEventListener('change', e => {
      paymentMethod = e.target.value; App.router.render(); }));
    document.getElementById('co-submit').addEventListener('click', async () => {
      const name = document.getElementById('co-name').value.trim();
      const phone = document.getElementById('co-phone').value.trim();
      const addr = document.getElementById('co-addr').value.trim();
      const note = document.getElementById('co-note').value.trim();
      const slot = document.getElementById('co-slot') ? document.getElementById('co-slot').value : null;
      if (name.length < 3) return App.ui.toast('Nama penerima minimal 3 karakter.', 'err');
      if (!/^[0-9+\-\s]{9,16}$/.test(phone)) return App.ui.toast('Nomor HP tidak valid.', 'err');
      if (deliveryMethod === 'kirim' && addr.length < 10) return App.ui.toast('Alamat terlalu singkat — tulis jalan & kota.', 'err');
      if (!st.features.codPayment && !st.features.transferPayment) return App.ui.toast('Metode pembayaran belum aktif.', 'err');
      if (!paymentMethod) paymentMethod = st.features.qrisPayment ? 'qris' : (st.features.transferPayment ? 'transfer' : 'cod');
      const probs = App.cart.validate();
      if (probs.length) return App.ui.toast(probs[0], 'err');
      const ok = await App.ui.confirm({ title: 'Konfirmasi pesanan',
        message: `Total pembayaran <b>${U.rp(App.cart.totals().subtotal - App.cart.totals().discount + (deliveryMethod === 'pickup' ? 0 : (App.cart.totals().deliveryFeePreview)))}</b>. Lanjutkan membuat pesanan?`,
        okLabel: 'Ya, buat pesanan' });
      if (!ok) return;
      const res = App.orders.create({ customerName: name, phone, address: addr, note,
        deliveryMethod, deliverySlot: slot || 'ambil di toko', paymentMethod });
      if (res.ok){ App.router.go('/sukses/' + res.orderNo); }
      else App.ui.toast(res.msg, 'err');
    });
  }
  return { render, after };
})();
