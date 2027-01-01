/* admin/orders.js — kelola pesanan: filter, aksi status tervalidasi, invoice */
App.views.adminOrders = (function(){
  const U = App.util;
  const ST = App.cfg.ORDER_STATUS;
  let filterStatus = 'all', page = 0;
  const PER = 12;
  function content(r){
    const s = App.db.state;
    const me = App.auth.user();
    let list = [...s.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (me && me.role === 'vendor') list = list.filter(o => o.items.some(i => i.vendorId === me.vendorId));
    if (filterStatus !== 'all') list = list.filter(o => o.status === filterStatus);
    const q = (r.params.q || '').toLowerCase();
    if (q) list = list.filter(o => (o.orderNo + ' ' + o.customerName + ' ' + o.phone).toLowerCase().includes(q));
    const pageCount = Math.max(1, Math.ceil(list.length / PER));
    page = Math.min(page, pageCount - 1);
    const slice = list.slice(page * PER, page * PER + PER);
    const counts = {};
    for (const o of s.orders) counts[o.status] = (counts[o.status] || 0) + 1;
    return `
    <h1 style="font-size:20px;margin-bottom:14px">Pesanan</h1>
    <div class="cat-scroll" style="margin-bottom:8px">
      <button class="chip ${filterStatus === 'all' ? 'active' : ''}" onclick="App.adminOrders.setFilter('all')">Semua (${s.orders.length})</button>
      ${Object.entries(ST).map(([k, v]) => counts[k] ? `<button class="chip ${filterStatus === k ? 'active' : ''}" onclick="App.adminOrders.setFilter('${k}')">${v.ico} ${v.label} (${counts[k]})</button>` : '').join('')}
    </div>
    <div class="tbl-tools">
      <input class="input" id="ord-q" placeholder="Cari no. pesanan / nama / HP…" value="${U.esc(r.params.q || '')}">
      <span class="spacer"></span>
      ${App.sync.linked() ? `<button class="btn btn-outline btn-sm" onclick="App.adminOrders.pullNew()" title="Tarik pesanan & akun pelanggan baru dari antrean cloud">${U.icon('refresh')} Tarik Pesanan Baru</button>` : ''}
      <button class="btn btn-ghost btn-sm" onclick="App.adminOrders.exportCsv()">${U.icon('dl')} Ekspor CSV</button>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>No. Pesanan</th><th>Pelanggan</th><th>Waktu</th><th>Bayar</th><th>Total</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>
      ${slice.map(o => `<tr>
        <td><b>${o.orderNo}</b></td>
        <td>${U.esc(o.customerName)}<br><span class="tiny muted">${U.esc(o.phone)}</span></td>
        <td class="small">${U.dtShort(o.createdAt)} ${U.dtTime(o.createdAt)}</td>
        <td>${o.paymentStatus === 'menunggu_verifikasi' ? '<span class="badge b-amber">💸 Perlu Verifikasi</span>' : o.source === 'pos' ? '<span class="badge b-accent">POS 🧾</span>' : o.source === 'subscription' ? '<span class="badge b-brand">📅 Langganan</span>' : o.paymentMethod === 'qris' ? '<span class="badge b-gray">📱 QRIS</span>' : o.paymentMethod === 'cod' ? '<span class="badge b-amber">COD</span>' : '<span class="badge b-gray">Transfer</span>'}</td>
        <td class="num"><b>${U.rp(o.total)}</b></td>
        <td><span class="badge ${o.status === 'dibatalkan' ? 'b-red' : o.status === 'selesai' ? 'b-green' : 'b-brand'}">${App.cfg.statusView(o.deliveryMethod, o.status).ico} ${App.cfg.statusView(o.deliveryMethod, o.status).label}</span></td>
        <td><button class="btn btn-outline btn-sm" onclick="App.adminOrders.detail('${o.orderNo}')">Detail</button></td>
      </tr>`).join('') || `<tr><td colspan="7" class="center muted" style="padding:30px">Tidak ada pesanan cocok.</td></tr>`}
      </tbody></table></div>
    <div class="pager">
      <button ${page === 0 ? 'disabled' : ''} onclick="App.adminOrders.page(-1)">‹ Sebelumnya</button>
      <span>Halaman ${page + 1} / ${pageCount}</span>
      <button ${page >= pageCount - 1 ? 'disabled' : ''} onclick="App.adminOrders.page(1)">Berikutnya ›</button>
    </div>`;
  }
  function detail(orderNo){
    const s = App.db.state;
    const o = App.orders.byNo(orderNo);
    if (!o) return;
    const nexts = ST[o.status].next;
    const isVendor = App.auth.role() === 'vendor';
    const foot = isVendor ? `<button class="btn btn-ghost" onclick="App.ui.close()">Tutup</button>` : `
      ${o.paymentStatus === 'menunggu_verifikasi' && ST[o.status].next.includes('dibayar') ? `<button class="btn btn-primary" onclick="App.adminOrders.verifyPay('${o.orderNo}')">✓ Verifikasi Pembayaran</button>` : ''}
      <button class="btn btn-ghost" onclick="App.adminOrders.printInvoice('${o.orderNo}')">${U.icon('print')} Cetak Invoice</button>
      ${nexts.includes('dibatalkan') ? `<button class="btn btn-soft-danger" onclick="App.adminOrders.move('${o.orderNo}','dibatalkan')">✖ Batalkan</button>` : ''}
      ${o.status === 'dibatalkan' ? `<button class="btn btn-soft-danger" onclick="App.adminOrders.del('${o.orderNo}')">${U.icon('trash')} Hapus</button>` : ''}
      ${nexts.filter(x => x !== 'dibatalkan').map(x =>
        `<button class="btn btn-primary" onclick="App.adminOrders.move('${o.orderNo}','${x}')">→ ${App.cfg.statusView(o.deliveryMethod, x).label}</button>`).join('')}`;
    App.ui.open('Pesanan ' + o.orderNo, `
      <div class="pd-meta" style="margin-bottom:10px">
        <span class="badge ${o.status === 'dibatalkan' ? 'b-red' : o.status === 'selesai' ? 'b-green' : 'b-brand'}">${App.cfg.statusView(o.deliveryMethod, o.status).ico} ${App.cfg.statusView(o.deliveryMethod, o.status).label}</span>
        <span class="badge b-gray">${o.source === 'pos' ? '🧾 POS ' + (o.paymentMethod === 'tunai' ? 'tunai' : 'transfer/QRIS') : o.source === 'subscription' ? '📅 Paket Langganan' : o.paymentMethod === 'cod' ? '💵 COD' : '🏦 Transfer'} • ${o.paymentStatus === 'diterima' ? 'sudah dibayar' : 'menunggu'}</span>
        <span class="badge b-gray">${o.deliveryMethod === 'pickup' ? '🏬 Pickup' : '🛵 ' + U.esc(o.deliverySlot || '')}</span>
      </div>
      <div class="frow small" style="margin-bottom:12px">
        <div><b>Pelanggan:</b> ${U.esc(o.customerName)}<br>${U.esc(o.phone)}<br>${U.esc(o.address)}
          <div style="margin-top:6px"><a class="btn btn-outline btn-sm" href="${U.waLink(App.wa.canon(o.phone), 'Halo ' + o.customerName + ', pesanan ' + o.orderNo + ' dari ' + App.db.state.settings.storeName + ' — status: ' + App.cfg.statusView(o.deliveryMethod, o.status).label + '. Terima kasih! 🙏')}" target="_blank" rel="noopener">${U.waIcon()} WA Pelanggan</a></div></div>
        <div><b>Dibuat:</b> ${U.dt(o.createdAt)}<br>${o.note ? '📝 ' + U.esc(o.note) : ''}</div>
      </div>
      ${o.paymentStatus === 'menunggu_verifikasi' ? `
      <div class="panel mb16" style="background:var(--warn-soft);padding:12px 14px;margin-bottom:14px;border:1px dashed var(--warn)">
        <b class="small">💸 Konfirmasi pembayaran menunggu verifikasi</b>
        <div class="small mt8">${U.esc(o.customerName)} menyatakan sudah bayar <b>${U.rp(o.total)}</b> via ${o.paymentMethod === 'qris' ? 'QRIS' : 'transfer'} pada ${U.dt(o.paymentConfirmAt || o.createdAt)}${o.paymentProofNote ? ' — catatan: “' + U.esc(o.paymentProofNote) + '”' : ''}.</div>
        ${o.paymentProof ? `<div class="mt8" style="margin-top:8px"><a href="${o.paymentProof}" target="_blank" rel="noopener"><img src="${o.paymentProof}" alt="Bukti pembayaran" style="max-width:100%;max-height:260px;border-radius:10px;border:1px solid var(--line)"></a><div class="tiny muted mt8">Klik gambar untuk memperbesar.</div></div>` : '<div class="tiny muted mt8" style="margin-top:6px">Tanpa bukti terlampir — verifikasi manual (cek mutasi rekening / QRIS merchant).</div>'}
      </div>` : ''}
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Produk</th><th class="num">Qty</th><th class="num">Harga</th><th class="num">Subtotal</th></tr></thead>
      <tbody>${o.items.map(i => `<tr><td>${i.imageUrl ? `<img src="${i.imageUrl}" alt="" style="width:30px;height:30px;object-fit:cover;border-radius:7px;vertical-align:middle"> ` : i.emoji + ' '}${U.esc(i.name)}</td><td class="num">${i.qty} ${U.esc(i.unit)}</td><td class="num">${U.rp(i.price)}${i.pwyw ? ' <span class="badge b-accent" title="Harga diketik pelanggan (bayar seikhlasnya)">💝</span>' : ''}</td><td class="num">${U.rp(i.subtotal)}</td></tr>`).join('')}
      </tbody></table></div>
      <div style="max-width:280px;margin-left:auto;margin-top:10px">
        <div class="sum-row"><span>Subtotal</span><b>${U.rp(o.subtotal)}</b></div>
        ${o.discountTotal ? `<div class="sum-row disc"><span>Diskon</span><b>−${U.rp(o.discountTotal)}</b></div>` : ''}
        <div class="sum-row"><span>Ongkir</span><b>${U.rp(o.deliveryFee)}</b></div>
        <div class="sum-row tot"><span>Total</span><span>${U.rp(o.total)}</span></div>
      </div>
      <h4 style="font-size:13px;margin:14px 0 8px">Riwayat Status</h4>
      <div class="track">${o.statusHistory.map(h => `<div class="tl-item done"><span class="dot"></span>
        <div class="tl-t" style="font-size:13px">${(() => { const v = App.cfg.statusView(o.deliveryMethod, h.status); return v.ico + ' ' + U.esc(v.label); })()}</div>
        <div class="tl-d">${U.dt(h.at)} — ${U.esc(h.by)}${h.note ? ' • ' + U.esc(h.note) : ''}</div></div>`).join('')}</div>`, foot, true);
  }
  async function verifyPay(orderNo){
    const o = App.orders.byNo(orderNo);
    if (!o) return;
    const ok = await App.ui.confirm({ title: 'Verifikasi pembayaran?',
      message: `Pastikan dana <b>${U.rp(o.total)}</b> benar telah diterima${o.paymentProof ? ' (periksa bukti terlampir)' : ' (cek mutasi rekening/QRIS merchant)'}. Setelah diverifikasi, pesanan berlanjut ke proses pengemasan.`,
      okLabel: '✓ Ya, pembayaran diterima' });
    if (!ok) return;
    const res = App.orders.verifyPayment(orderNo);
    if (!res.ok) return App.ui.toast(res.msg, 'err');
    App.ui.close();
    App.ui.toast('Pembayaran diverifikasi — pesanan siap diproses ✅');
    App.router.render();
  }
  async function move(orderNo, to){
    if (App.auth.role() === 'vendor') return App.ui.toast('Vendor tidak dapat mengubah status pesanan.', 'err');
    const o0 = App.orders.byNo(orderNo);
    const label = (o0 ? App.cfg.statusView(o0.deliveryMethod, to).label : ST[to].label);
    const ok = await App.ui.confirm({ title: 'Ubah status', message: `Ubah pesanan ke status <b>${label}</b>?${o0 && o0.deliveryMethod === 'pickup' && to === 'dikirim' ? '<br><span class="tiny muted">Pesanan ambil di toko — pelanggan datang mengambil (tanpa kurir).</span>' : ''}`, okLabel: 'Ya, ubah', danger: to === 'dibatalkan' });
    if (!ok) return;
    const res = App.orders.transition(orderNo, to, 'Diubah admin');
    if (!res.ok) return App.ui.toast(res.msg, 'err');
    App.ui.toast('Status → ' + label);
    App.auth.audit('order_status', `${orderNo} → ${label}`);
    App.ui.close();
    App.router.render();
  }
  /* hapus pesanan yang sudah dibatalkan (riwayat transaksi valid tidak bisa dihapus) */
  async function del(orderNo){
    if (App.auth.role() === 'vendor') return App.ui.toast('Vendor tidak dapat menghapus pesanan.', 'err');
    const s = App.db.state;
    const o = App.orders.byNo(orderNo);
    if (!o) return;
    if (o.status !== 'dibatalkan')
      return App.ui.toast('Hanya pesanan berstatus dibatalkan yang dapat dihapus — batalkan dulu bila perlu.', 'err');
    const ok = await App.ui.confirm({ title: 'Hapus pesanan?', danger: true,
      message: `Pesanan <b>${o.orderNo}</b> (${U.esc(o.customerName)} — ${U.rp(o.total)}) akan dihapus permanen dari daftar beserta catatan mutasinya. Stok sudah dikembalikan saat pembatalan.`,
      okLabel: 'Ya, hapus' });
    if (!ok) return;
    s.orders = s.orders.filter(x => x.orderNo !== orderNo);
    s.movements = s.movements.filter(m => !(m.ref === orderNo && (m.type === 'order' || m.type === 'return')));
    App.auth.audit('order_delete', `Pesanan dibatalkan dihapus: ${orderNo}`);
    App.db.save();
    App.ui.close();
    App.ui.toast('Pesanan dihapus.', 'warn');
    App.router.render();
  }
  function printInvoice(orderNo){
    const o = App.orders.byNo(orderNo);
    const s = App.db.state.settings;
    App.ui.close();
    document.getElementById('print-root').innerHTML = `
    <div style="font-family:Arial;max-width:640px;margin:0 auto">
      <div class="inv-head">
        <div><b style="font-size:18px">${U.esc(s.storeName)}</b><br><span style="font-size:12px">${U.esc(s.address)}<br>WA +${U.esc(s.whatsapp)} • ${U.esc(s.email)}</span></div>
        <div style="text-align:right"><b style="font-size:16px">INVOICE</b><br><span style="font-size:12px">${o.orderNo}<br>${U.dt(o.createdAt)}</span></div>
      </div>
      <p style="font-size:13px;margin:12px 0"><b>Kepada:</b> ${U.esc(o.customerName)} — ${U.esc(o.phone)}<br>${U.esc(o.address)}</p>
      <table class="inv-table"><thead><tr><th>Produk</th><th>Qty</th><th>Harga</th><th>Subtotal</th></tr></thead>
      <tbody>${o.items.map(i => `<tr><td>${U.esc(i.name)}</td><td>${i.qty} ${U.esc(i.unit)}</td><td>Rp${U.rpPlain(i.price)}</td><td>Rp${U.rpPlain(i.subtotal)}</td></tr>`).join('')}</tbody></table>
      <table style="width:280px;margin-left:auto;margin-top:10px">
        <tr class="inv-tot"><td>Subtotal</td><td>Rp${U.rpPlain(o.subtotal)}</td></tr>
        ${o.discountTotal ? `<tr class="inv-tot"><td>Diskon</td><td>−Rp${U.rpPlain(o.discountTotal)}</td></tr>` : ''}
        <tr class="inv-tot"><td>Ongkir</td><td>Rp${U.rpPlain(o.deliveryFee)}</td></tr>
        <tr class="inv-tot"><td><b>TOTAL</b></td><td><b>Rp${U.rpPlain(o.total)}</b></td></tr>
      </table>
      <p style="font-size:11px;margin-top:14px">Metode: ${o.source === 'subscription' ? 'Paket Langganan — ' : ''}${o.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Transfer'} — Status: ${App.cfg.statusView(o.deliveryMethod, o.status).label}<br>${U.esc(s.storeName)} • ${U.esc(s.companyName)} • Terima kasih 🙏</p>
    </div>`;
    document.body.classList.add('printing');
    window.print();
    setTimeout(() => { document.body.classList.remove('printing'); document.getElementById('print-root').innerHTML = ''; }, 400);
  }
  function exportCsv(){
    if (App.auth.role() === 'vendor') return App.ui.toast('Ekspor data pelanggan tidak tersedia untuk vendor.', 'err');
    const s = App.db.state;
    const rows = [['No Pesanan','Tanggal','Pelanggan','HP','Alamat','Metode','Status','Subtotal','Diskon','Ongkir','Total','Item']];
    for (const o of s.orders){
      rows.push([o.orderNo, o.createdAt, o.customerName, o.phone, o.address, o.paymentMethod, o.status,
        o.subtotal, o.discountTotal, o.deliveryFee, o.total,
        o.items.map(i => `${i.name} x${i.qty}`).join(' | ')]);
    }
    U.downloadFile('pesanan-and-mkt-001.csv', U.toCsv(rows), 'text/csv;charset=utf-8');
    App.ui.toast('CSV pesanan diunduh.');
    App.auth.audit('export', 'Ekspor CSV daftar pesanan');
  }
  /* v0.9.7: tarik antrean cloud (pesanan/akun dari pelanggan online) */
  async function pullNew(){
    App.ui.toast('Menarik pesanan baru dari cloud…', 'ok');
    const r = await App.sync.pullQueue({});
    if (r.ok){
      if (r.newOrders || r.newAccounts){
        App.ui.toast(`✅ ${r.newOrders} pesanan + ${r.newAccounts} akun pelanggan baru diterima.`, 'ok');
        App.router.render();
      } else App.ui.toast('Tidak ada pesanan baru di antrean cloud.', 'warn');
    } else if (r.msg) App.ui.toast(r.msg, 'err');
  }
  return {
    render(r){ return App.admin.layout.shell(content(r), 'Pesanan'); },
    after(r){
      const el = document.getElementById('ord-q');
      el.addEventListener('input', U.debounce(() => {
        const p = new URLSearchParams(); p.set('q', el.value);
        App.router.go('/admin/pesanan?' + p.toString());
      }, 400));
      /* v0.9.7: tarik antrean cloud otomatis setiap kali halaman pesanan dibuka */
      if (App.sync.linked() && App.auth.isAdmin())
        App.sync.pullQueue({}).then(res => { if (res && res.ok && (res.newOrders || res.newAccounts)) App.router.render(); }).catch(() => {});
    },
    setFilter(f){ filterStatus = f; page = 0; App.router.render(); },
    page(d){ page += d; App.router.render(); },
    detail, move, verifyPay, del, printInvoice, exportCsv, pullNew
  };
})();
App.adminOrders = App.views.adminOrders;
