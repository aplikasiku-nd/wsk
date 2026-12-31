/* admin/users.js — Manajemen Pengelola: CRUD user, role, aktif/nonaktif,
   reset sandi, matriks izin. Akses: Owner saja (§5 master prompt). */
App.views.adminUsers = (function(){
  const U = App.util;
  let q = '', roleFilter = 'all';

  function content(){
    const s = App.db.state;
    const me = App.auth.user();
    let list = [...s.users];
    if (roleFilter !== 'all') list = list.filter(u => u.role === roleFilter);
    if (q) list = list.filter(u => (u.name + ' ' + (u.email || '') + ' ' + (u.phone || '')).toLowerCase().includes(q.toLowerCase()));
    const roles = ['owner', 'admin', 'kasir', 'gudang'];
    return `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap">
      <h1 style="font-size:20px">Manajemen Pengelola</h1>
      <div style="display:flex;gap:8px">
        <button class="btn btn-ghost btn-sm" onclick="App.adminUsers.matrix()">${U.icon('users')} Matriks Izin</button>
        <button class="btn btn-primary btn-sm" onclick="App.adminUsers.form()">${U.icon('plus')} Pengelola Baru</button>
      </div>
    </div>
    <div class="kpi-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px">
      ${roles.map(r => `<div class="kpi"><span class="k-label">${App.cfg.ROLE_LABEL[r]}</span>
        <span class="k-value">${s.users.filter(u => u.role === r && u.active).length}</span>
        <span class="k-sub">${s.users.filter(u => u.role === r).length} akun</span></div>`).join('')}
    </div>
    <div class="tbl-tools">
      <input class="input" id="usr-q" placeholder="Cari nama / email / HP…" value="${U.esc(q)}">
      <select class="input" id="usr-role">
        <option value="all">Semua role</option>
        ${roles.concat(['customer']).map(r => `<option value="${r}" ${roleFilter === r ? 'selected' : ''}>${App.cfg.ROLE_LABEL[r]}</option>`).join('')}
      </select>
      <span class="spacer"></span>
      <button class="btn btn-ghost btn-sm" onclick="App.adminUsers.exportCsv()">${U.icon('dl')} CSV</button>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Nama</th><th>Kontak</th><th>Role</th><th>Status</th><th>Dibuat</th><th>Aksi</th></tr></thead>
      <tbody>
      ${list.map(u => `<tr style="${u.active ? '' : 'opacity:.55'}">
        <td><b>${U.esc(u.name)}</b>${u.id === me.id ? ' <span class="badge b-brand">Anda</span>' : ''}</td>
        <td class="small">${u.email ? U.esc(u.email) : '<span class="tiny muted">— tanpa email</span>'}<br><span class="tiny muted">${U.esc(u.phone || '—')}</span></td>
        <td><span class="badge ${u.role === 'owner' ? 'b-brand' : u.role === 'customer' ? 'b-gray' : 'b-green'}">${App.cfg.ROLE_LABEL[u.role] || u.role}</span></td>
        <td>${u.active ? '<span class="badge b-green">Aktif</span>' : '<span class="badge b-red">Nonaktif</span>'}</td>
        <td class="small">${U.dtShort(u.createdAt)}</td>
        <td><div style="display:flex;gap:5px">
          <button class="btn btn-ghost btn-sm" title="Detail akun" onclick="App.adminUsers.detail('${u.id}')">${U.icon('search')}</button>
          <button class="btn btn-ghost btn-sm" title="Edit" onclick="App.adminUsers.form('${u.id}')">${U.icon('edit')}</button>
          ${u.id !== me.id ? `<button class="btn btn-ghost btn-sm" title="${u.active ? 'Nonaktifkan' : 'Aktifkan'}" onclick="App.adminUsers.toggle('${u.id}')">${u.active ? '⏸' : '▶'}</button>` : ''}
          <button class="btn btn-ghost btn-sm" title="Reset sandi" onclick="App.adminUsers.resetPw('${u.id}')">🔑</button>
          ${u.id !== me.id ? `<button class="btn btn-ghost btn-sm" title="Hapus akun" onclick="App.adminUsers.del('${u.id}')">${U.icon('trash')}</button>` : ''}
        </div></td></tr>`).join('') || '<tr><td colspan="6" class="center muted" style="padding:24px">Tidak ada akun cocok.</td></tr>'}
      </tbody></table></div>
    <p class="tiny muted mt8">Pengelola nonaktif tidak dapat masuk. Akun pelanggan (role customer) juga dapat dikelola di sini. Setiap perubahan tercatat di audit log.</p>`;
  }

  function form(id){
    const u = id ? App.db.state.users.find(x => x.id === id) : null;
    const me = App.auth.user();
    App.ui.open(u ? 'Edit Pengelola — ' + U.esc(u.name) : 'Pengelola Baru', `
      <div class="field"><label>Nama lengkap <span class="req">*</span></label>
        <input class="input" id="us-name" value="${u ? U.esc(u.name) : ''}" placeholder="Nama pengelola"></div>
      <div class="frow">
        <div class="field"><label>Email <span class="tiny muted">(opsional)</span></label>
          <input class="input" type="email" id="us-email" value="${u && u.email ? U.esc(u.email) : ''}" placeholder="nama@toko.id (boleh kosong)">
          <div class="hint">Tanpa email: akun masuk dengan No. WhatsApp (v0.9.4).</div></div>
        <div class="field"><label>No. HP / WhatsApp <span class="req">*</span></label>
          <input class="input" id="us-phone" value="${u ? U.esc(u.phone || '') : ''}" placeholder="08xxxxxxxxxx"></div>
      </div>
      <div class="frow">
        <div class="field"><label>Role <span class="req">*</span></label>
          <select class="input" id="us-role">
            ${['owner', 'admin', 'kasir', 'gudang', 'customer'].map(r =>
              `<option value="${r}" ${u && u.role === r ? 'selected' : ''}>${App.cfg.ROLE_LABEL[r]}</option>`).join('')}
          </select></div>
        <div class="field"><label>${u ? 'Sandi baru (kosong = tetap)' : 'Sandi' + ' <span class="req">*</span>'}</label>
          <input class="input" type="password" id="us-pass" placeholder="min. 6 karakter"></div>
      </div>
      ${u ? `<label class="check"><input type="checkbox" id="us-active" ${u.active ? 'checked' : ''}> Akun aktif (boleh masuk)</label>` : ''}
      ${u && u.id === me.id ? '<p class="tiny muted mt8">Ini akun Anda sendiri — role owner tidak dapat diturunkan dari sini.</p>' : ''}
      <p class="tiny muted mt8">Matrix izin per role: lihat tombol "Matriks Izin" (deny-by-default).</p>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminUsers.save('${u ? u.id : ''}')">Simpan</button>`);
  }

  async function save(id){
    const s = App.db.state;
    const g = x => document.getElementById(x);
    const name = g('us-name').value.trim();
    const email = g('us-email').value.trim().toLowerCase() || null;   /* opsional (v0.9.4) */
    const phone = g('us-phone').value.trim();
    const role = g('us-role').value;
    const pass = g('us-pass').value;
    if (name.length < 3) return App.ui.toast('Nama minimal 3 karakter.', 'err');
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return App.ui.toast('Email tidak valid.', 'err');
    if (App.auth.canonPhone(phone).length < 9) return App.ui.toast('No. HP/WhatsApp wajib diisi (9–16 digit).', 'err');
    if (email && s.users.some(x => x.email && x.email.toLowerCase() === email && x.id !== id)) return App.ui.toast('Email sudah dipakai akun lain.', 'err');
    if (App.auth.phoneTaken(phone, id)) return App.ui.toast('No. HP sudah dipakai akun lain.', 'err');
    if (pass && pass.length < 6) return App.ui.toast('Sandi minimal 6 karakter.', 'err');
    const salt = email || App.auth.canonPhone(phone);
    if (id){
      const u = s.users.find(x => x.id === id);
      const me = App.auth.user();
      if (u.id === me.id && role !== 'owner') return App.ui.toast('Role akun Anda sendiri tidak boleh diturunkan.', 'err');
      u.name = name; u.email = email; u.phone = phone; u.role = role;
      if (g('us-active')) u.active = g('us-active').checked;
      if (pass) u.pwHash = await U.sha256(pass + ':' + salt);
      App.auth.audit('user_update', `Pengelola diperbarui: ${name} (${App.cfg.ROLE_LABEL[role]})`);
    } else {
      if (!pass) return App.ui.toast('Sandi wajib untuk pengelola baru.', 'err');
      s.users.push({ id: U.uid(), name, email, phone, role, active: true,
        createdAt: new Date().toISOString(), pwHash: await U.sha256(pass + ':' + salt) });
      App.auth.audit('user_create', `Pengelola baru: ${name} (${App.cfg.ROLE_LABEL[role]})`);
    }
    App.db.save();
    App.ui.close();
    App.ui.toast('Pengelola disimpan ✅');
    App.router.render();
  }

  async function toggle(id){
    const s = App.db.state;
    const me = App.auth.user();
    if (id === me.id) return App.ui.toast('Tidak bisa menonaktifkan akun sendiri.', 'err');
    const u = s.users.find(x => x.id === id);
    const ok = await App.ui.confirm({ title: u.active ? 'Nonaktifkan akun?' : 'Aktifkan akun?',
      message: u.active ? `Akun <b>${U.esc(u.name)}</b> tidak akan bisa masuk.` : `Akun <b>${U.esc(u.name)}</b> bisa masuk kembali.`,
      okLabel: u.active ? 'Ya, nonaktifkan' : 'Ya, aktifkan', danger: u.active });
    if (!ok) return;
    u.active = !u.active;
    App.auth.audit(u.active ? 'user_activate' : 'user_deactivate', `${u.name} → ${u.active ? 'aktif' : 'nonaktif'}`);
    App.db.save();
    App.ui.toast('Status akun diperbarui.', u.active ? 'ok' : 'warn');
    App.router.render();
  }

  function resetPw(id){
    const u = App.db.state.users.find(x => x.id === id);
    App.ui.open('Reset Sandi — ' + U.esc(u.name), `
      <div class="field"><label>Sandi baru <span class="req">*</span></label>
        <input class="input" type="password" id="rpw" placeholder="min. 6 karakter"></div>
      <p class="tiny muted">Sandi lama diganti penuh. Pengelola perlu masuk ulang dengan sandi baru.</p>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminUsers.doResetPw('${u.id}')">Reset Sandi</button>`);
  }

  async function doResetPw(id){
    const u = App.db.state.users.find(x => x.id === id);
    const pw = document.getElementById('rpw').value;
    if (pw.length < 6) return App.ui.toast('Sandi minimal 6 karakter.', 'err');
    u.pwHash = await U.sha256(pw + ':' + App.auth.pwSalt(u));   /* email ATAU No. WA utk akun tanpa email (v0.9.4) */
    App.auth.audit('user_resetpw', `Reset sandi: ${u.name}`);
    App.db.save();
    App.ui.close();
    App.ui.toast('Sandi ' + u.name.split(' ')[0] + ' direset 🔑');
  }

  /* ---------- detail akun (lihat) ---------- */
  function detail(id){
    const s = App.db.state;
    const u = s.users.find(x => x.id === id);
    if (!u) return;
    const role = App.cfg.ROLE_LABEL[u.role] || u.role;
    const pages = Object.entries(App.cfg.ADMIN_PAGES)
      .filter(([path, allowed]) => u.role !== 'customer' && allowed.includes(u.role))
      .map(([path]) => path).join(' • ') || '— tidak ada akses dashboard —';
    const vendor = u.role === 'vendor' ? s.vendors.find(v => v.userId === u.id) : null;
    const cust = s.customers.find(c => c.userId === u.id);
    const logs = s.auditLogs.filter(l => l.by === u.name + ' (' + role + ')').slice(0, 8);
    App.ui.open('Detail Pengelola — ' + U.esc(u.name), `
      <div class="pd-meta" style="margin-bottom:10px">
        <span class="badge ${u.role === 'owner' ? 'b-brand' : u.role === 'customer' ? 'b-gray' : 'b-green'}">${role}</span>
        ${u.active ? '<span class="badge b-green">Aktif</span>' : '<span class="badge b-red">Nonaktif</span>'}
        ${vendor ? '<span class="badge b-accent">🤝 ' + U.esc(vendor.name) + '</span>' : ''}
      </div>
      <div class="pd-specs">
        <div class="sp"><div class="l">Nama</div><div class="v">${U.esc(u.name)}</div></div>
        <div class="sp"><div class="l">Email</div><div class="v">${u.email ? U.esc(u.email) : '— (login via No. WA)'}</div></div>
        <div class="sp"><div class="l">No. HP</div><div class="v">${U.esc(u.phone || '—')}</div></div>
        <div class="sp"><div class="l">Dibuat</div><div class="v">${U.dt(u.createdAt)}</div></div>
        ${vendor ? `<div class="sp"><div class="l">Toko vendor</div><div class="v">${U.esc(vendor.name)} (komisi ${vendor.commissionRate}%)</div></div>` : ''}
        ${cust ? `<div class="sp"><div class="l">Profil pelanggan</div><div class="v">${U.esc(cust.name)} • ${cust.orders} pesanan • ${U.rp(cust.spend)}</div></div>` : ''}
      </div>
      <h4 style="font-size:13px;margin:12px 0 6px">Akses menu admin</h4>
      <p class="small" style="word-break:break-word">${pages}</p>
      ${logs.length ? `<h4 style="font-size:13px;margin:12px 0 6px">Aktivitas terakhir</h4>
        ${logs.map(l => `<div class="stat-line"><span class="small">${U.dt(l.at)} • ${U.esc(l.action)}</span><span class="small muted" style="max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${U.esc(l.detail)}</span></div>`).join('')}` : ''}`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Tutup</button>
       <button class="btn btn-primary" onclick="App.ui.close();App.adminUsers.form('${u.id}')">${U.icon('edit')} Edit</button>`, true);
  }

  /* ---------- hapus akun ---------- */
  async function del(id){
    const s = App.db.state;
    const me = App.auth.user();
    if (id === me.id) return App.ui.toast('Tidak bisa menghapus akun sendiri.', 'err');
    const u = s.users.find(x => x.id === id);
    if (!u) return;
    if (u.role === 'vendor'){
      const v = s.vendors.find(x => x.userId === u.id);
      if (v) return App.ui.toast(`Akun ini terhubung ke vendor "${v.name}" — atur lewat Manajemen Vendor (hapus/hubungkan ulang akunnya di sana).`, 'err');
    }
    if (u.role === 'owner'){
      const owners = s.users.filter(x => x.role === 'owner' && x.active);
      if (owners.length <= 1) return App.ui.toast('Minimal harus ada satu Owner aktif.', 'err');
    }
    const ok = await App.ui.confirm({ title: 'Hapus akun?', danger: true,
      message: `Akun <b>${U.esc(u.name)}</b> (${U.esc(u.email || u.phone)}) akan dihapus permanen — pengguna tidak bisa masuk lagi.${u.role === 'owner' ? '<br><br>⚠️ Ini akun Owner — pastikan ada Owner lain yang aktif.' : ''}`,
      okLabel: 'Ya, hapus' });
    if (!ok) return;
    s.users = s.users.filter(x => x.id !== id);
    for (const c of s.customers) if (c.userId === id) c.userId = null;
    App.auth.audit('user_delete', `Akun dihapus: ${u.name} (${App.cfg.ROLE_LABEL[u.role] || u.role})`);
    App.db.save();
    App.ui.toast('Akun dihapus.', 'warn');
    App.router.render();
  }

  function matrix(){
    const roles = App.cfg.ADMIN_ROLES;
    App.ui.open('Matriks Izin Akses — deny by default', `
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>Halaman Admin</th>${roles.map(r => `<th class="center">${App.cfg.ROLE_LABEL[r]}</th>`).join('')}</tr></thead>
        <tbody>${Object.entries(App.cfg.ADMIN_PAGES).map(([path, allowed]) => `
          <tr><td class="small"><b>${path}</b></td>
          ${roles.map(r => `<td class="center">${allowed.includes(r) ? '✅' : '—'}</td>`).join('')}</tr>`).join('')}
        </tbody></table></div>
      <p class="tiny muted mt8">Role pelanggan tidak punya akses dashboard sama sekali; pelanggan hanya melihat data miliknya sendiri.</p>`,
      `<button class="btn btn-primary" onclick="App.ui.close()">Tutup</button>`, true);
  }

  function exportCsv(){
    const s = App.db.state;
    const rows = [['Nama', 'Email', 'HP', 'Role', 'Status', 'Dibuat']];
    for (const u of s.users) rows.push([u.name, u.email || '', u.phone || '', App.cfg.ROLE_LABEL[u.role] || u.role, u.active ? 'aktif' : 'nonaktif', u.createdAt]);
    U.downloadFile('pengelola-and-mkt-001.csv', U.toCsv(rows), 'text/csv;charset=utf-8');
    App.auth.audit('export', 'Ekspor CSV daftar pengelola');
    App.ui.toast('CSV pengelola diunduh.');
  }

  return {
    render(r){ return App.admin.layout.shell(content(), 'Manajemen Pengelola'); },
    after(r){
      const el = document.getElementById('usr-q');
      el.addEventListener('input', U.debounce(() => { q = el.value; App.router.render(); }, 350));
      document.getElementById('usr-role').addEventListener('change', e => { roleFilter = e.target.value; App.router.render(); });
    },
    form, save, toggle, resetPw, doResetPw, detail, del, matrix, exportCsv
  };
})();
App.adminUsers = App.views.adminUsers;
