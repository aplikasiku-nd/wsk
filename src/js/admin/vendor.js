/* admin/vendor.js — Manajemen Vendor / Mitra (§14 master prompt):
   daftar & CRUD, status tervalidasi (pending→verified→active→suspended),
   komisi per vendor, performa, pembuatan akun portal mitra. */
App.views.adminVendor = (function(){
  const U = App.util;
  const VST = () => App.cfg.VENDOR_STATUS;
  let q = '', filterStatus = 'all';

  function vendorName(id){ const v = App.db.state.vendors.find(x => x.id === id); return v ? v.name : null; }

  function salesOf(v){
    const s = App.db.state;
    let gross = 0, orders = 0;
    for (const o of s.orders){
      if (o.status === 'dibatalkan') continue;
      const mine = o.items.filter(i => i.vendorId === v.id);
      if (!mine.length) continue;
      gross += mine.reduce((t, i) => t + i.subtotal, 0); orders++;
    }
    return { gross, orders };
  }

  function content(){
    const s = App.db.state;
    const me = App.auth.user();
    let list = [...s.vendors];
    if (filterStatus !== 'all') list = list.filter(v => v.status === filterStatus);
    if (q) list = list.filter(v => (v.name + ' ' + v.ownerName + ' ' + v.phone + ' ' + (v.email || '')).toLowerCase().includes(q.toLowerCase()));
    const counts = {};
    for (const v of s.vendors) counts[v.status] = (counts[v.status] || 0) + 1;
    return `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap">
      <h1 style="font-size:20px">Manajemen Vendor / Mitra</h1>
      <div style="display:flex;gap:8px">
        <button class="btn btn-ghost btn-sm" onclick="App.adminVendor.exportCsv()">${U.icon('dl')} CSV</button>
        <button class="btn btn-primary btn-sm" onclick="App.adminVendor.form()">${U.icon('plus')} Vendor Baru</button>
      </div>
    </div>
    <div class="kpi-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px">
      <div class="kpi"><span class="k-label">Total vendor</span><span class="k-value">${s.vendors.length}</span></div>
      <div class="kpi"><span class="k-label">🟢 Aktif berjualan</span><span class="k-value" style="color:var(--ok)">${counts.active || 0}</span></div>
      <div class="kpi"><span class="k-label">⏳ Menunggu verifikasi</span><span class="k-value" style="color:var(--warn)">${counts.pending || 0}</span></div>
      <div class="kpi"><span class="k-label">⛔ Ditangguhkan</span><span class="k-value" style="color:var(--danger)">${counts.suspended || 0}</span></div>
    </div>
    <div class="cat-scroll" style="margin-bottom:8px">
      <button class="chip ${filterStatus === 'all' ? 'active' : ''}" onclick="App.adminVendor.setFilter('all')">Semua (${s.vendors.length})</button>
      ${Object.entries(VST()).map(([k, v]) => counts[k] ? `<button class="chip ${filterStatus === k ? 'active' : ''}" onclick="App.adminVendor.setFilter('${k}')">${v.ico} ${v.label} (${counts[k]})</button>` : '').join('')}
    </div>
    <div class="tbl-tools">
      <input class="input" id="ven-q" placeholder="Cari vendor / pemilik / HP…">
      <span class="spacer"></span>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Vendor</th><th>Kontak</th><th class="num">Produk</th><th class="num">Penjualan</th><th class="num">Komisi</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>
      ${list.map(v => {
        const st = VST()[v.status];
        const prods = s.products.filter(p => p.vendorId === v.id);
        const perf = salesOf(v);
        return `<tr>
        <td><b>${U.esc(v.name)}</b><br><span class="tiny muted">a.n. ${U.esc(v.ownerName)}${v.rating ? ' • ⭐ ' + v.rating.toFixed(1) : ''}</span></td>
        <td class="small">${U.esc(v.phone)}<br><span class="tiny muted">${U.esc(v.email || '—')}</span></td>
        <td class="num">${prods.length}</td>
        <td class="num"><b>${U.rp(perf.gross)}</b><br><span class="tiny muted">${perf.orders} pesanan</span></td>
        <td class="num">${v.commissionRate}%</td>
        <td><span class="badge ${st.badge}">${st.ico} ${st.label}</span></td>
        <td><div style="display:flex;gap:5px">
          <button class="btn btn-ghost btn-sm" title="Detail & performa" onclick="App.adminVendor.detail('${v.id}')">${U.icon('chart')}</button>
          ${st.next.filter(n2 => n2 !== 'ditolak').map(n2 => `
            <button class="btn ${n2 === 'active' ? 'btn-primary' : 'btn-outline'} btn-sm" onclick="App.adminVendor.move('${v.id}','${n2}')">${n2 === 'verified' ? '✅ Verifikasi' : n2 === 'active' ? (v.status === 'suspended' ? '▶ Aktifkan' : '🟢 Aktifkan') : '⏸ Tangguhkan'}</button>`).join('')}
          ${v.status === 'pending' ? `<button class="btn btn-soft-danger btn-sm" onclick="App.adminVendor.move('${v.id}','ditolak')">✖ Tolak</button>` : ''}
          <button class="btn btn-ghost btn-sm" title="Edit" onclick="App.adminVendor.form('${v.id}')">${U.icon('edit')}</button>
          <button class="btn btn-ghost btn-sm" title="Hapus vendor" onclick="App.adminVendor.del('${v.id}')">${U.icon('trash')}</button>
        </div></td></tr>`;
      }).join('') || '<tr><td colspan="7" class="center muted" style="padding:30px">Tidak ada vendor cocok.</td></tr>'}
      </tbody></table></div>
    <p class="tiny muted mt8">Vendor aktif dapat menjual katalognya di toko. Komisi marketplace dipotong otomatis saat settlement (lihat menu <a href="#/admin/settlement">Settlement &amp; Komisi</a>). Pengajuan baru dari pelanggan masuk lewat halaman <a href="#/mitra">Jadi Mitra</a>.</p>`;
  }

  function form(id){
    const s = App.db.state;
    const v = id ? s.vendors.find(x => x.id === id) : null;
    App.ui.open(v ? 'Edit Vendor — ' + U.esc(v.name) : 'Vendor Baru', `
      <div class="frow">
        <div class="field"><label>Nama toko/vendor <span class="req">*</span></label><input class="input" id="vd-name" value="${v ? U.esc(v.name) : ''}" placeholder="mis. Kebun Pak Budi"></div>
        <div class="field"><label>Nama pemilik <span class="req">*</span></label><input class="input" id="vd-owner" value="${v ? U.esc(v.ownerName) : ''}"></div>
      </div>
      <div class="frow">
        <div class="field"><label>No. HP <span class="req">*</span></label><input class="input" id="vd-phone" value="${v ? U.esc(v.phone) : ''}" placeholder="08xxxxxxxxxx"></div>
        <div class="field"><label>Email</label><input class="input" type="email" id="vd-email" value="${v ? U.esc(v.email || '') : ''}"></div>
      </div>
      <div class="field"><label>Alamat / asal produk</label><input class="input" id="vd-addr" value="${v ? U.esc(v.address || '') : ''}"></div>
      <div class="frow3">
        <div class="field"><label>Komisi marketplace (%) <span class="req">*</span></label>
          <input class="input" type="number" id="vd-comm" min="0" max="50" step="0.5" value="${v ? v.commissionRate : 10}"></div>
        <div class="field"><label>Rating awal (opsional)</label>
          <input class="input" type="number" id="vd-rating" min="0" max="5" step="0.1" value="${v && v.rating ? v.rating : ''}" placeholder="0–5"></div>
        <div class="field"><label>Status awal</label>
          <select class="input" id="vd-status">
            ${['pending', 'verified', 'active'].map(st => `<option value="${st}" ${v && v.status === st ? 'selected' : ''}>${VST()[st].label}</option>`).join('')}
          </select></div>
      </div>
      <div class="field"><label>Catatan</label><input class="input" id="vd-note" value="${v ? U.esc(v.note || '') : ''}"></div>
      ${!v ? `
      <div class="panel" style="background:var(--brand-softer);padding:12px 14px">
        <b class="small">Portal mitra (opsional)</b>
        <p class="tiny muted mb8">Buat akun login agar vendor mengelola produk & melihat settlement-nya sendiri.</p>
        <div class="frow">
          <div class="field"><label>Sandi akun (email = kolom Email di atas)</label>
            <input class="input" type="password" id="vd-pass" placeholder="min. 6 karakter"></div>
        </div>
      </div>` : ''}`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminVendor.save('${v ? v.id : ''}')">${v ? 'Simpan' : 'Tambah Vendor'}</button>`, true);
  }

  async function save(id){
    const s = App.db.state;
    const g = x => document.getElementById(x).value.trim();
    const name = g('vd-name'), owner = g('vd-owner'), phone = g('vd-phone');
    const comm = parseFloat(document.getElementById('vd-comm').value);
    if (name.length < 3) return App.ui.toast('Nama vendor minimal 3 karakter.', 'err');
    if (owner.length < 3) return App.ui.toast('Nama pemilik minimal 3 karakter.', 'err');
    if (!/^[0-9+\-\s]{9,16}$/.test(phone)) return App.ui.toast('Nomor HP tidak valid.', 'err');
    if (isNaN(comm) || comm < 0 || comm > 50) return App.ui.toast('Komisi 0–50%.', 'err');
    const ratingRaw = document.getElementById('vd-rating').value;
    const rating = ratingRaw ? Math.min(5, Math.max(0, parseFloat(ratingRaw))) : null;
    const status = document.getElementById('vd-status').value;
    if (id){
      const v = s.vendors.find(x => x.id === id);
      if (s.vendors.some(x => x.id !== id && x.name.toLowerCase() === name.toLowerCase())) return App.ui.toast('Nama vendor sudah ada.', 'err');
      Object.assign(v, { name, ownerName: owner, phone, email: g('vd-email') || null, address: g('vd-addr'),
        commissionRate: comm, rating, note: g('vd-note') });
      App.auth.audit('vendor_update', `Vendor diperbarui: ${name} (komisi ${comm}%)`);
    } else {
      if (s.vendors.some(x => x.name.toLowerCase() === name.toLowerCase())) return App.ui.toast('Nama vendor sudah ada.', 'err');
      const v = { id: U.uid(), name, ownerName: owner, phone, email: g('vd-email') || null, address: g('vd-addr'),
        status, commissionRate: comm, rating, joinedAt: new Date().toISOString(), userId: null, note: g('vd-note') };
      s.vendors.push(v);
      const pw = document.getElementById('vd-pass') ? document.getElementById('vd-pass').value : '';
      if (pw && v.email){
        if (pw.length < 6) return App.ui.toast('Sandi portal minimal 6 karakter.', 'err');
        if (s.users.some(u => u.email.toLowerCase() === v.email.toLowerCase())) return App.ui.toast('Email sudah dipakai akun lain.', 'err');
        const uid = U.uid();
        s.users.push({ id: uid, name: owner, email: v.email, phone, role: 'vendor', vendorId: v.id, active: true,
          createdAt: new Date().toISOString(), pwHash: await U.sha256(pw + ':' + v.email.toLowerCase()) });
        v.userId = uid;
      }
      App.auth.audit('vendor_create', `Vendor baru: ${name} (${status}, komisi ${comm}%)`);
    }
    App.db.save();
    App.ui.close();
    App.ui.toast('Vendor disimpan ✅');
    App.router.render();
  }

  async function move(id, to){
    const s = App.db.state;
    const v = s.vendors.find(x => x.id === id);
    const st = VST()[v.status];
    if (!st.next.includes(to)) return App.ui.toast('Transisi status vendor tidak valid.', 'err');
    const label = VST()[to].label;
    const ok = await App.ui.confirm({ title: 'Ubah status vendor',
      message: `Vendor <b>${U.esc(v.name)}</b> → <b>${label}</b>?${to === 'active' ? ' Produk vendor akan tampil di katalog (bila aktif).' : ''}${to === 'suspended' ? ' Produk vendor disembunyikan dari penjualan baru.' : ''}`,
      okLabel: 'Ya, ubah', danger: to === 'suspended' || to === 'ditolak' });
    if (!ok) return;
    v.status = to;
    /* vendor ditangguhkan/ditolak → produk nonaktif otomatis (isolasasi §14);
       saat diaktifkan kembali → produk yang dinonaktif otomatis tadi diaktifkan lagi */
    if (to === 'suspended' || to === 'ditolak'){
      for (const p of s.products.filter(p2 => p2.vendorId === v.id && p2.active)){
        p.active = false; p.suspendedByVendor = true;
      }
    }
    if (to === 'active'){
      for (const p of s.products.filter(p2 => p2.vendorId === v.id && p2.suspendedByVendor)){
        p.active = true; p.suspendedByVendor = false;
      }
    }
    if (to === 'active' && v.userId){
      App.auth.notify(v.userId, 'Vendor aktif 🎉', 'Toko kamu kini aktif berjualan di marketplace.', '🟢');
    }
    App.auth.audit('vendor_status', `${v.name}: ${v.status} → ${label}`);
    App.db.save();
    App.ui.toast('Status vendor → ' + label);
    App.router.render();
  }

  function detail(id){
    const s = App.db.state;
    const v = s.vendors.find(x => x.id === id);
    const prods = s.products.filter(p => p.vendorId === v.id);
    const perf = salesOf(v);
    const settle = s.settlements.filter(x => x.vendorId === v.id);
    const paid = settle.filter(x => x.status === 'paid');
    const u = v.userId ? s.users.find(x => x.id === v.userId) : null;
    App.ui.open('Vendor — ' + U.esc(v.name), `
      <div class="frow small" style="margin-bottom:12px">
        <div><b>Pemilik:</b> ${U.esc(v.ownerName)}<br><b>Kontak:</b> ${U.esc(v.phone)}${v.email ? ' • ' + U.esc(v.email) : ''}<br><b>Alamat:</b> ${U.esc(v.address || '—')}</div>
        <div><b>Bergabung:</b> ${U.dt(v.joinedAt)}<br><b>Komisi:</b> ${v.commissionRate}%<br><b>Rating:</b> ${v.rating ? '⭐ ' + v.rating.toFixed(1) : '—'}<br><b>Portal:</b> ${u ? '✅ ' + U.esc(u.email) : '— belum ada akun'}</div>
      </div>
      <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px">
        <div class="kpi"><span class="k-label">Produk</span><span class="k-value">${prods.length}</span><span class="k-sub">${prods.filter(p => p.active).length} aktif</span></div>
        <div class="kpi"><span class="k-label">Penjualan (valid)</span><span class="k-value">${U.rp(perf.gross)}</span><span class="k-sub">${perf.orders} pesanan</span></div>
        <div class="kpi"><span class="k-label">Settlement dibayar</span><span class="k-value">${paid.length}</span><span class="k-sub">${U.rp(paid.reduce((t, x) => t + x.net, 0))} total payout</span></div>
      </div>
      <h4 style="font-size:13.5px;margin-bottom:8px">Produk Vendor</h4>
      ${prods.slice(0, 8).map(p => `<div class="low-item"><span class="li-art cgrad-${parseInt(p.categoryId.slice(1), 10) || 0}">${p.imageUrl ? `<img src="${p.imageUrl}" alt="">` : p.emoji}</span>
        <span style="flex:1">${U.esc(p.name)}</span><span class="badge ${p.active ? 'b-green' : 'b-gray'}">${p.active ? 'aktif' : 'nonaktif'}</span>
        <b class="num" style="min-width:70px;text-align:right">${U.rp(p.promoPrice || p.price)}</b></div>`).join('') || '<p class="muted small">Belum ada produk — atur lewat form Produk (kolom Vendor).</p>'}
      ${settle.length ? `<h4 style="font-size:13.5px;margin:12px 0 8px">Riwayat Settlement</h4>
      ${settle.slice(0, 5).map(x => `<div class="stat-line"><span>${x.periodDays} hari • ${U.dt(x.createdAt)}</span>
      <span>${U.rp(x.net)} <span class="badge ${x.status === 'paid' ? 'b-green' : 'b-amber'}">${x.status === 'paid' ? 'dibayar' : 'draft'}</span></span></div>`).join('')}` : ''}`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Tutup</button>
       <button class="btn btn-primary" onclick="App.ui.close();App.adminVendor.form('${v.id}')">Edit Vendor</button>`, true);
  }

  /* ---------- hapus vendor ---------- */
  async function del(id){
    const s = App.db.state;
    const v = s.vendors.find(x => x.id === id);
    if (!v) return;
    const prods = s.products.filter(p => p.vendorId === v.id);
    if (prods.length)
      return App.ui.toast(`Vendor masih memiliki ${prods.length} produk — pindahkan (edit kolom Vendor) atau hapus produknya terlebih dahulu.`, 'err');
    const portal = v.userId ? s.users.find(u => u.id === v.userId) : null;
    const ok = await App.ui.confirm({ title: 'Hapus vendor?', danger: true,
      message: `Vendor <b>${U.esc(v.name)}</b> akan dihapus permanen.${portal ? `<br><br>Akun portal mitranya (<b>${U.esc(portal.email)}</b>) akan dinonaktifkan.` : ''}<br><br>Riwayat settlement &amp; pesanan lama tetap tersimpan (menjadi catatan arsip).`,
      okLabel: 'Ya, hapus' });
    if (!ok) return;
    s.vendors = s.vendors.filter(x => x.id !== id);
    if (portal){ portal.active = false; portal.vendorId = null; }
    App.auth.audit('vendor_delete', `Vendor dihapus: ${v.name}`);
    App.db.save();
    App.ui.toast('Vendor dihapus.', 'warn');
    App.router.render();
  }

  function setFilter(f){ filterStatus = f; App.router.render(); }

  function exportCsv(){
    const s = App.db.state;
    const rows = [['Vendor', 'Pemilik', 'HP', 'Email', 'Status', 'Komisi %', 'Produk', 'Penjualan (Rp)', 'Rating']];
    for (const v of s.vendors){
      const perf = salesOf(v);
      rows.push([v.name, v.ownerName, v.phone, v.email || '', VST()[v.status].label, v.commissionRate,
        s.products.filter(p => p.vendorId === v.id).length, perf.gross, v.rating || '']);
    }
    U.downloadFile('vendor-and-mkt-001.csv', U.toCsv(rows), 'text/csv;charset=utf-8');
    App.auth.audit('export', 'Ekspor CSV vendor');
    App.ui.toast('CSV vendor diunduh.');
  }

  return {
    render(){ return App.admin.layout.shell(content(), 'Manajemen Vendor'); },
    after(){
      const el = document.getElementById('ven-q');
      el.value = q;
      el.addEventListener('input', U.debounce(() => { q = el.value; App.router.render();
        const e2 = document.getElementById('ven-q'); if (e2){ e2.focus(); e2.setSelectionRange(e2.value.length, e2.value.length); } }, 350));
    },
    form, save, move, detail, del, setFilter, exportCsv, vendorName
  };
})();
App.adminVendor = App.views.adminVendor;
