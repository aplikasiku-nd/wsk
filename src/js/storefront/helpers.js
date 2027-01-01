/* helpers.js — aksi storefront: quick add, wishlist, terima pesanan */
App.storefront = App.storefront || {};
/* v0.9.6 — kategori aktif/nonaktif: kategori nonaktif menyembunyikan dirinya
   + produk-produknya dari seluruh tampilan toko (beranda, katalog, pencarian,
   wishlist). Admin (tabel produk, POS, inventori) tetap melihat semuanya. */
App.storefront.activeCats = function(){
  return App.db.state.categories.filter(c => c.active !== false);
};
App.storefront.catHidden = function(p){
  if (!p) return false;
  const c = App.db.state.categories.find(x => x.id === p.categoryId);
  return c ? c.active === false : false;
};
App.storefront.visibleProducts = function(){
  return App.db.state.products.filter(p => p.active && !App.storefront.catHidden(p));
};
App.storefront.quickAdd = function(productId){
  const res = App.cart.add(productId, 1);
  if (res.ok) App.ui.toast('Masuk keranjang 🛒');
  else App.ui.toast(res.msg, 'err');
};
App.storefront.cartRemove = function(productId){
  App.cart.remove(productId);
  App.ui.toast('Produk dihapus dari keranjang.', 'warn');
  App.router.render();
};
App.storefront.wishlist = (function(){
  const key = () => { const u = App.auth.user(); return u ? 'w-u:' + u.id : 'w-anon'; };
  function has(pid){ return (App.db.state.wishlist[key()] || []).includes(pid); }
  function toggle(pid){
    const s = App.db.state;
    const k = key();
    const cur = s.wishlist[k] || [];
    if (cur.includes(pid)) s.wishlist[k] = cur.filter(x => x !== pid);
    else s.wishlist[k] = [...cur, pid];
    App.db.save();
  }
  function list(){
    const ids = App.db.state.wishlist[key()] || [];
    /* produk dgn kategori nonaktif disembunyikan dari wishlist toko (v0.9.6) */
    return App.db.state.products.filter(p => ids.includes(p.id) && p.active && !App.storefront.catHidden(p));
  }
  return { has, toggle, list };
})();
App.storefront.receiveOrder = async function(orderNo){
  const ok = await App.ui.confirm({ title: 'Pesanan diterima?', message: 'Pastikan semua barang sudah kamu terima dengan baik.', okLabel: 'Ya, sudah diterima' });
  if (!ok) return;
  const res = App.orders.transition(orderNo, 'diterima', 'Diterima pelanggan');
  if (res.ok) App.ui.toast('Terima kasih! Pesanan ditandai diterima 🤝');
  App.router.render();
};

/* ---------- v0.12.0: keputusan pelanggan atas usulan penggantian ----------
   Dipanggil dari halaman pelacakan (panel "Penggantian perlu keputusanmu").
   Setuju → item ditukar produk pengganti (total diperbarui); Tolak → item
   lama di-refund. Semua perubahan tercatat di adjustLog pesanan. */
App.storefront.subApprove = async function(orderNo, idx){
  const o = App.orders.byNo(orderNo);
  const it = o && o.items[idx];
  if (!it || !it.sub) return;
  const U = App.util;
  const ok = await App.ui.confirm({ title: 'Setuju diganti?',
    message: `Item <b>${U.esc(it.name)} ×${it.qty}</b> diganti <b>${it.sub.emoji} ${U.esc(it.sub.name)} ×${it.sub.qty}</b> (${U.rp(it.sub.price * it.sub.qty)}). Total pesanan diperbarui otomatis.`,
    okLabel: '✅ Ya, ganti' });
  if (!ok) return;
  const by = (App.auth.user() || {}).name || o.customerName || 'pelanggan';
  const res = App.orders.subDecision(orderNo, idx, 'approve', by);
  if (!res.ok) return App.ui.toast(res.msg, 'err');
  App.ui.toast('✅ Item diganti — total diperbarui.');
  App.router.render();
};
App.storefront.subReject = async function(orderNo, idx){
  const o = App.orders.byNo(orderNo);
  const it = o && o.items[idx];
  if (!it || !it.sub) return;
  const U = App.util;
  const ok = await App.ui.confirm({ title: 'Tolak penggantian?', danger: true,
    message: `Item <b>${U.esc(it.name)} ×${it.qty}</b> (${U.rp(App.orders.effSubtotal(it))}) akan <b>di-refund</b> — kamu tidak menerima penggantinya. Total diperbarui otomatis.`,
    okLabel: 'Ya, tolak & refund' });
  if (!ok) return;
  const by = (App.auth.user() || {}).name || o.customerName || 'pelanggan';
  const res = App.orders.subDecision(orderNo, idx, 'reject', by);
  if (!res.ok) return App.ui.toast(res.msg, 'err');
  App.ui.toast('Item di-refund — total diperbarui.', 'warn');
  App.router.render();
};

/* ---------- QRIS: modal kode QR (encoder mandiri, terverifikasi) ---------- */
/* Tautan WhatsApp untuk kirim bukti pembayaran (QRIS/transfer) —
   pesan terisi otomatis (nomor pesanan, total, metode); bukti dilampirkan
   pelanggan langsung di chat WA. */
App.storefront.waProofLink = function(orderNo){
  const o = App.orders.byNo(orderNo);
  if (!o) return '#';
  const st = App.db.state.settings;
  const U = App.util;
  const via = o.paymentMethod === 'qris' ? 'QRIS' : 'transfer bank';
  const text = `Halo ${st.storeName}, saya sudah membayar pesanan ${orderNo} sejumlah ${U.rp(o.total)} via ${via}. Berikut bukti pembayarannya — saya lampirkan gambarnya di chat ini. Mohon diverifikasi ya 🙏`;
  return U.waLink(st.whatsapp, text);
};

/* Modal kode QRIS: pakai GAMBAR QRIS statis milik toko bila Owner mengunggah
   (Pengaturan → Bisnis); jika belum ada, pakai kode QR QRIS yang dibuat
   otomatis (jumlah tertanam). */
App.storefront.showQris = function(orderNo){
  const o = App.orders.byNo(orderNo);
  if (!o) return;
  const st = App.db.state.settings;
  const U = App.util;
  const waBtn = `<a class="btn btn-ghost" href="${App.storefront.waProofLink(orderNo)}" target="_blank" rel="noopener">${U.waIcon()} Kirim Bukti via WA</a>`;
  let bodyHtml;
  if (st.qrisImage){
    bodyHtml = `<div class="center">
      <img src="${st.qrisImage}" alt="QRIS ${U.esc(st.storeName)}" style="width:280px;max-width:100%;border:1px solid var(--line);border-radius:12px;background:#fff;padding:8px">
      <div style="margin-top:10px"><b style="font-size:18px">${U.rp(o.total)}</b></div>
      <div class="tiny muted">${U.esc(st.storeName)}</div>
      <div class="tiny muted mt8">Pindai QRIS di atas dengan e-wallet / m-banking apa pun, lalu <b>masukkan total ${U.rp(o.total)}</b>. Setelah bayar, kirim buktinya lewat WhatsApp atau tekan “Saya Sudah Bayar”.</div>
    </div>`;
    App.ui.open('Kode QRIS — ' + orderNo, bodyHtml,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Tutup</button>
       ${waBtn}
       <button class="btn btn-primary" onclick="App.storefront.confirmPay('${orderNo}');App.ui.close()">✅ Saya Sudah Bayar</button>`);
  } else {
    const city = (st.address || 'Jakarta').split(',').pop().trim() || 'Jakarta';
    const payload = App.qris.payload({ storeName: st.storeName, city, amount: o.total, txid: orderNo });
    bodyHtml = `<div class="center">
      <canvas id="qris-canvas" style="max-width:280px;width:100%;border:1px solid var(--line);border-radius:12px;background:#fff"></canvas>
      <div style="margin-top:10px"><b style="font-size:18px">${U.rp(o.total)}</b></div>
      <div class="tiny muted">${U.esc(st.storeName)} • ${U.esc(st.appName)}</div>
      <div class="tiny muted mt8">Pindai dengan aplikasi e-wallet / m-banking apa pun — total sudah tertanam dalam kode. Setelah bayar, kirim bukti lewat WhatsApp atau tekan “Saya Sudah Bayar”.</div>
    </div>`;
    App.ui.open('Kode QRIS — ' + orderNo, bodyHtml,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Tutup</button>
       ${waBtn}
       <button class="btn btn-primary" onclick="App.storefront.confirmPay('${orderNo}');App.ui.close()">✅ Saya Sudah Bayar</button>`);
    try{
      const c = document.getElementById('qris-canvas');
      App.qr.toCanvas(c, payload, 7, 4);
    }catch(e){ App.ui.toast('Gagal membuat QR: ' + e.message, 'err'); }
  }
};

/* ---------- Konfirmasi pembayaran pelanggan (bukti opsional) ---------- */
App.storefront.confirmPay = function(orderNo){
  const o = App.orders.byNo(orderNo);
  if (!o) return;
  App.ui.open('Konfirmasi Pembayaran — ' + orderNo, `
    <p class="small muted">Total <b style="color:var(--text)">${App.util.rp(o.total)}</b> via ${o.paymentMethod === 'qris' ? 'QRIS' : 'transfer bank'}.</p>
    <div class="field"><label>Bukti pembayaran (screenshot/transfer — opsional)</label>
      <input class="input" type="file" id="pay-proof" accept="image/png,image/jpeg,image/webp" style="padding:8px">
      <div class="hint">PNG/JPG/WebP maks. 300 KB — admin akan memeriksa bukti ini.</div></div>
    <div class="field"><label>Catatan (opsional)</label>
      <input class="input" id="pay-note" placeholder="mis. transfer dari BCA pukul 14.05"></div>
    <p class="tiny muted mt8" style="margin-top:8px">Atau kirim bukti lewat WhatsApp:
      <a href="${App.storefront.waProofLink(orderNo)}" target="_blank" rel="noopener"><b>💬 buka chat WA toko</b></a>
      — lampirkan gambar bukti langsung di chat, admin akan memverifikasi dari sana.</p>`,
    `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
     <button class="btn btn-primary" onclick="App.storefront.doConfirmPay('${orderNo}')">Kirim Konfirmasi</button>`);
};
App.storefront.doConfirmPay = function(orderNo){
  const f = document.getElementById('pay-proof');
  const note = document.getElementById('pay-note').value.trim();
  const finish = (dataUrl) => {
    const res = App.orders.confirmPayment(orderNo, dataUrl, note);
    if (res.ok){ App.ui.close(); App.ui.toast('Konfirmasi terkirim — menunggu verifikasi admin ⏳'); App.router.render(); }
    else App.ui.toast(res.msg, 'err');
  };
  if (f && f.files && f.files[0]){
    const file = f.files[0];
    if (file.size > 300 * 1024) return App.ui.toast('Ukuran bukti maksimal 300 KB.', 'err');
    const r = new FileReader();
    r.onload = () => finish(r.result);
    r.readAsDataURL(file);
  } else finish(null);
};
