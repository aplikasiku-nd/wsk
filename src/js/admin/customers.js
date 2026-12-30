/* admin/customers.js — database pelanggan: CRUD lengkap (tambah/edit/hapus/lihat)
   + segmentasi sederhana */
App.views.adminCustomers = (function(){
  const U = App.util;
  let q = '';
  function content(){
    const s = App.db.state;
    let list = [...s.customers].sort((a, b) => b.spend - a.spend);
    if (q) list = list.filter(c => (c.name + ' ' + c.phone).toLowerCase().includes(q.toLowerCase()));
    const totalSpend = list.reduce((t, c) => t + c.spend, 0);
    const seg = n => { if (n >= 3) return '<span class="badge b-green">Loyal</span>'; if (n === 2) return '<span class="badge b-brand">Repeat</span>'; if (n === 1) return '<span class="badge b-amber">Baru</span>'; return '<span class="badge b-gray">Belum belanja</span>'; };
    return `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap">
      <h1 style="font-size:20px">Pelanggan <span class="muted" style="font-size:13px">(${s.customers.length})</span></h1>
      <button class="btn btn-primary btn-sm" onclick="App.adminCustomers.form()">${U.icon('plus')} Pelanggan Baru</button>
    </div>
    <div class="tbl-tools">
      <input class="input" id="cust-q" placeholder="Cari nama / HP…" value="${U.esc(q)}">
      <span class="spacer"></span>
      <button class="btn btn-ghost btn-sm" onclick="App.adminCustomers.exportCsv()">${U.icon('dl')} CSV</button>
    </div>
    <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:14px">
      <div class="kpi"><span class="k-label">Total belanja pelanggan</span><span class="k-value">${U.rp(totalSpend)}</span></div>
      <div class="kpi"><span class="k-label">Pelanggan loyal (≥3 pesanan)</span><span class="k-value">${s.customers.filter(c => c.orders >= 3).length}</span></div>
      <div class="kpi"><span class="k-label">Total poin loyalti beredar</span><span class="k-value">${s.customers.reduce((t, c) => t + c.points, 0)} 💚</span></div>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Pelanggan</th><th>Kontak</th><th class="num">Pesanan</th><th class="num">Total Belanja</th><th class="num">Poin</th><th>Segmen</th><th>Aksi</th></tr></thead>
      <tbody>${list.map(c => `<tr>
        <td><b>${U.esc(c.name)}</b>${c.userId ? ' <span class="badge b-brand" style="margin-left:4px">akun</span>' : ''}</td>
        <td class="small">${U.esc(c.phone)}<br><span class="tiny muted">${U.esc((c.address || '').slice(0, 40))}${(c.address || '').length > 40 ? '…' : ''}</span></td>
        <td class="num">${c.orders}</td>
        <td class="num"><b>${U.rp(c.spend)}</b></td>
        <td class="num">${c.points}</td>
        <td>${seg(c.orders)}</td>
        <td><div style="display:flex;gap:5px">
          <button class="btn btn-outline btn-sm" title="Riwayat belanja" onclick="App.adminCustomers.detail('${c.id}')">Riwayat</button>
          <button class="btn btn-ghost btn-sm" title="Edit pelanggan" onclick="App.adminCustomers.form('${c.id}')">${U.icon('edit')}</button>
          <button class="btn btn-ghost btn-sm" title="Hapus pelanggan" onclick="App.adminCustomers.del('${c.id}')">${U.icon('trash')}</button>
        </div></td></tr>`).join('')}
      </tbody></table></div>`;
  }

  /* ---------- tambah / edit pelanggan ---------- */
  function form(id){
    const s = App.db.state;
    const c = id ? s.customers.find(x => x.id === id) : null;
    App.ui.open(c ? 'Edit Pelanggan — ' + U.esc(c.name) : 'Pelanggan Baru', `
      <div class="frow">
        <div class="field"><label>Nama pelanggan <span class="req">*</span></label>
          <input class="input" id="cu-name" value="${c ? U.esc(c.name) : ''}" placeholder="mis. Siti Aminah"></div>
        <div class="field"><label>No. HP <span class="req">*</span></label>
          <input class="input" id="cu-phone" value="${c ? U.esc(c.phone) : ''}" placeholder="08xxxxxxxxxx"></div>
      </div>
      <div class="frow">
        <div class="field"><label>Email</label>
          <input class="input" type="email" id="cu-email" value="${c && c.email ? U.esc(c.email) : ''}" placeholder="opsional"></div>
        <div class="field"><label>Poin loyalti</label>
          <input class="input" type="number" id="cu-points" min="0" value="${c ? c.points : 0}"></div>
      </div>
      <div class="field"><label>Alamat</label>
        <input class="input" id="cu-addr" value="${c ? U.esc(c.address || '') : ''}" placeholder="Jl. …"></div>
      ${c && c.userId ? '<p class="tiny muted mt8">⚠️ Pelanggan ini terhubung ke akun login — perubahan data kontak di sini tidak mengubah akun loginnya (kelola di menu Pengelola).</p>' : ''}
      <p class="tiny muted mt8">Statistik pesanan &amp; total belanja dihitung otomatis dari transaksi.</p>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminCustomers.save('${c ? c.id : ''}')">${c ? 'Simpan' : 'Tambah Pelanggan'}</button>`);
  }
  function save(id){
    const s = App.db.state;
    const g = x => document.getElementById(x).value.trim();
    const name = g('cu-name'), phone = g('cu-phone'), email = g('cu-email'), addr = g('cu-addr');
    const points = Math.max(0, parseInt(document.getElementById('cu-points').value, 10) || 0);
    if (name.length < 3) return App.ui.toast('Nama minimal 3 karakter.', 'err');
    if (!/^[0-9+\-\s]{9,16}$/.test(phone)) return App.ui.toast('Nomor HP tidak valid (9–16 digit).', 'err');
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return App.ui.toast('Email tidak valid.', 'err');
    if (s.customers.some(x => x.phone === phone && x.id !== id)) return App.ui.toast('Nomor HP sudah dipakai pelanggan lain.', 'err');
    if (id){
      const c = s.customers.find(x => x.id === id);
      c.name = name; c.phone = phone; c.email = email || null; c.address = addr; c.points = points;
      App.auth.audit('customer_update', `Pelanggan diperbarui: ${name} (${phone})`);
    } else {
      s.customers.push({ id: U.uid(), userId: null, name, phone, email: email || null, address: addr,
        createdAt: new Date().toISOString(), points, orders: 0, spend: 0 });
      App.auth.audit('customer_create', `Pelanggan baru: ${name} (${phone})`);
    }
    App.db.save();
    App.ui.close();
    App.ui.toast('Pelanggan disimpan ✅');
    App.router.render();
  }
  async function del(id){
    const s = App.db.state;
    const c = s.customers.find(x => x.id === id);
    if (!c) return;
    const n = s.orders.filter(o => o.customerId === c.id).length;
    if (n) return App.ui.toast(`Pelanggan punya ${n} riwayat pesanan — tidak dapat dihapus (data transaksi harus tetap utuh).`, 'err');
    const ok = await App.ui.confirm({ title: 'Hapus pelanggan?', danger: true,
      message: `Hapus pelanggan <b>${U.esc(c.name)}</b> (${U.esc(c.phone)})?`, okLabel: 'Ya, hapus' });
    if (!ok) return;
    s.customers = s.customers.filter(x => x.id !== id);
    App.auth.audit('customer_delete', `Pelanggan dihapus: ${c.name} (${c.phone})`);
    App.db.save();
    App.ui.toast('Pelanggan dihapus.', 'warn');
    App.router.render();
  }
  function detail(id){
    const s = App.db.state;
    const c = s.customers.find(x => x.id === id);
    if (!c) return;
    const orders = s.orders.filter(o => o.customerId === c.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const last = orders[0];
    const lastItems = last ? last.items.map(i => `${i.emoji} ${U.esc(i.name)} ×${i.qty}`).join(' • ') : '';
    const segLabel = c.orders >= 3 ? 'Loyal' : c.orders === 2 ? 'Repeat' : c.orders === 1 ? 'Baru' : 'Belum belanja';
    App.ui.open('Riwayat — ' + U.esc(c.name), `
      <div class="frow small" style="margin-bottom:12px">
        <div><b>Kontak:</b> ${U.esc(c.phone)}${c.email ? '<br>' + U.esc(c.email) : ''}<br>${U.esc(c.address || '—')}</div>
        <div><b>Terdaftar:</b> ${U.dt(c.createdAt)}<br><b>Segmen:</b> ${segLabel}<br><b>Poin:</b> ${c.points}</div>
      </div>
      <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px">
        <div class="kpi"><span class="k-label">Total pesanan</span><span class="k-value">${c.orders}</span></div>
        <div class="kpi"><span class="k-label">Total belanja</span><span class="k-value">${U.rp(c.spend)}</span></div>
        <div class="kpi"><span class="k-label">AOV</span><span class="k-value">${U.rp(c.orders ? Math.round(c.spend / c.orders) : 0)}</span></div>
      </div>
      ${last ? `<div class="panel" style="background:var(--brand-softer);padding:12px 14px;margin-bottom:12px">
        <b class="small">Pesanan terakhir — ${last.orderNo} (${U.dt(last.createdAt)})</b>
        <div class="small muted mt8">${lastItems}</div>
      </div>` : ''}
      <h4 style="font-size:13.5px;margin-bottom:8px">Semua pesanan (${orders.length})</h4>
      ${orders.slice(0, 12).map(o => `<div class="ord-item" style="margin-bottom:8px">
        <div class="oi-top"><span class="oi-no">${o.orderNo} ${o.source === 'pos' ? '<span class="badge b-accent">POS</span>' : ''}</span>${App.views.orders.statusBadge(o.status, o.deliveryMethod)}</div>
        <div class="oi-items">${o.items.map(i => `${i.emoji} ${U.esc(i.name)} ×${i.qty}`).join(' • ')}</div>
        <div class="oi-bot"><span class="small muted">${U.dt(o.createdAt)}</span><span><b>${U.rp(o.total)}</b></span></div>
      </div>`).join('') || '<p class="muted small">Belum ada pesanan.</p>'}`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Tutup</button>
       <button class="btn btn-primary" onclick="App.ui.close();App.adminCustomers.form('${c.id}')">${U.icon('edit')} Edit Pelanggan</button>`, true);
  }
  function exportCsv(){
    const s = App.db.state;
    const rows = [['Nama','HP','Email','Alamat','Jumlah Pesanan','Total Belanja','Poin','Terdaftar']];
    for (const c of s.customers) rows.push([c.name, c.phone, c.email || '', c.address, c.orders, c.spend, c.points, c.createdAt]);
    U.downloadFile('pelanggan-and-mkt-001.csv', U.toCsv(rows), 'text/csv;charset=utf-8');
    App.auth.audit('export', 'Ekspor CSV pelanggan');
    App.ui.toast('CSV pelanggan diunduh.');
  }
  return {
    render(){ return App.admin.layout.shell(content(), 'Pelanggan'); },
    after(){
      const el = document.getElementById('cust-q');
      el.addEventListener('input', U.debounce(() => { q = el.value; App.router.render(); }, 350));
    },
    detail, form, save, del, exportCsv
  };
})();
App.adminCustomers = App.views.adminCustomers;
