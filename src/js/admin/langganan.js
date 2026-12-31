/* admin/langganan.js — kelola Paket Langganan (CRUD) + daftar pelanggan
   berlangganan + jeda/lanjut/batal (§17 master prompt). */
App.views.adminLangganan = (function(){
  const U = App.util;
  let tab = 'paket';
  let editId = null;

  function paketTab(){
    const s = App.db.state;
    return `
    <div class="panel">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
        <h3 style="font-size:15px">Paket Langganan</h3>
        <button class="btn btn-primary btn-sm" onclick="App.adminLangganan.newForm()">${U.icon('plus')} Paket Baru</button>
      </div>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>Paket</th><th>Frekuensi</th><th>Isi</th><th class="num">Harga</th><th class="num">Langganan aktif</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>
        ${s.packages.map(pk => {
          const subs = s.subscriptions.filter(x => x.packageId === pk.id && x.status !== 'batal');
          const items = (pk.items || []).map(it => { const pr = s.products.find(p => p.id === it.productId); return pr ? `${pr.emoji} ${U.esc(pr.name)} ×${it.qty}` : '?'; });
          return `<tr style="${pk.active ? '' : 'opacity:.5'}">
            <td><span style="font-size:20px">${pk.emoji}</span> <b>${U.esc(pk.name)}</b><br><span class="tiny muted">${U.esc(pk.description || '')}</span></td>
            <td class="small">${pk.frequency}</td>
            <td class="tiny" style="max-width:260px">${items.join(' • ')}</td>
            <td class="num"><b>${U.rp(pk.price)}</b></td>
            <td class="num">${subs.length}</td>
            <td>${pk.active ? '<span class="badge b-green">Aktif</span>' : '<span class="badge b-gray">Nonaktif</span>'}</td>
            <td><div style="display:flex;gap:5px">
              <button class="btn btn-ghost btn-sm" title="Edit" onclick="App.adminLangganan.editForm('${pk.id}')">${U.icon('edit')}</button>
              <button class="btn btn-ghost btn-sm" title="${pk.active ? 'Nonaktifkan' : 'Aktifkan'}" onclick="App.adminLangganan.toggle('${pk.id}')">${pk.active ? '⏸' : '▶'}</button>
              <button class="btn btn-ghost btn-sm" title="Hapus paket" onclick="App.adminLangganan.delPaket('${pk.id}')">${U.icon('trash')}</button>
            </div></td></tr>`;
        }).join('') || '<tr><td colspan="7" class="center muted" style="padding:24px">Belum ada paket.</td></tr>'}
        </tbody></table></div>
      <p class="tiny muted mt8">Paket aktif tampil di beranda & halaman Langganan pelanggan. Pelanggan dapat menjeda/melanjutkan/membatalkan sendiri (§17).</p>
    </div>`;
  }

  function pelangganTab(){
    const s = App.db.state;
    const subs = [...s.subscriptions].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    return `
    <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:14px">
      <div class="kpi"><span class="k-label">Langganan aktif</span><span class="k-value" style="color:var(--ok)">${subs.filter(x => x.status === 'aktif').length}</span></div>
      <div class="kpi"><span class="k-label">Dijeda</span><span class="k-value" style="color:var(--warn)">${subs.filter(x => x.status === 'jeda').length}</span></div>
      <div class="kpi"><span class="k-label">Dibatalkan</span><span class="k-value">${subs.filter(x => x.status === 'batal').length}</span></div>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Pelanggan</th><th>Paket</th><th>Status</th><th>Mulai</th><th>Jadwal berikutnya</th><th class="num">Pesanan</th><th>Aksi</th></tr></thead>
      <tbody>
      ${subs.map(x => {
        const pk = s.packages.find(p => p.id === x.packageId);
        const st = { aktif: ['b-green', '🟢 Aktif'], jeda: ['b-amber', '⏸ Jeda'], batal: ['b-gray', '✖ Batal'] }[x.status];
        return `<tr>
          <td class="small"><b>${U.esc(x.customerName)}</b><br><span class="tiny muted">${U.esc((x.address || '').slice(0, 34))}${(x.address || '').length > 34 ? '…' : ''}</span></td>
          <td class="small">${pk ? pk.emoji + ' ' + U.esc(pk.name) : '—'}</td>
          <td><span class="badge ${st[0]}">${st[1]}</span></td>
          <td class="small">${U.dtShort(x.startedAt)}</td>
          <td class="small">${x.status === 'aktif' ? U.dtDate(x.nextDeliveryAt) : '—'}</td>
          <td class="num">${x.ordersCreated}</td>
          <td><div style="display:flex;gap:5px">
            ${x.status === 'aktif' ? `<button class="btn btn-ghost btn-sm" title="Jeda langganan" onclick="App.adminLangganan.setStatus('${x.id}','jeda')">⏸</button>` : ''}
            ${x.status === 'jeda' ? `<button class="btn btn-outline btn-sm" title="Lanjutkan" onclick="App.adminLangganan.setStatus('${x.id}','aktif')">▶</button>` : ''}
            ${x.status !== 'batal' ? `<button class="btn btn-soft-danger btn-sm" title="Batalkan" onclick="App.adminLangganan.setStatus('${x.id}','batal')">✖</button>` : ''}
            <button class="btn btn-ghost btn-sm" title="Hapus catatan langganan" onclick="App.adminLangganan.delSub('${x.id}')">${U.icon('trash')}</button>
          </div></td></tr>`;
      }).join('') || '<tr><td colspan="7" class="center muted" style="padding:24px">Belum ada pelanggan berlangganan.</td></tr>'}
      </tbody></table></div>`;
  }

  function openForm(){
    const s = App.db.state;
    const pk = editId ? s.packages.find(p => p.id === editId) : null;
    App.ui.open(pk ? 'Edit Paket — ' + U.esc(pk.name) : 'Paket Langganan Baru', `
      <div class="frow">
        <div class="field"><label>Nama paket <span class="req">*</span></label><input class="input" id="pk-name" value="${pk ? U.esc(pk.name) : ''}" placeholder="mis. Paket Sayur Mingguan"></div>
        <div class="field"><label>Emoji</label>
          <div class="emoji-pick-row">
            <input class="input" id="pk-emoji" value="${pk ? U.esc(pk.emoji) : '🧺'}" maxlength="4">
            <button type="button" class="btn btn-outline" onclick="App.ui.emojiPicker('pk-emoji')">😊 Pilih</button>
          </div></div>
      </div>
      <div class="frow">
        <div class="field"><label>Frekuensi</label><select class="input" id="pk-freq">
          ${['mingguan', 'harian', 'bulanan'].map(f => `<option ${pk && pk.frequency === f ? 'selected' : ''}>${f}</option>`).join('')}
        </select></div>
        <div class="field"><label>Harga paket (Rp) <span class="req">*</span></label>
          <input class="input" type="number" id="pk-price" min="0" value="${pk ? pk.price : ''}" placeholder="di bawah total komponen = diskon"></div>
      </div>
      <div class="field"><label>Deskripsi</label><input class="input" id="pk-desc" value="${pk ? U.esc(pk.description || '') : ''}"></div>
      <div class="field"><label>Isi paket — centang produk & atur jumlah</label>
        <div style="max-height:210px;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:8px">
          ${s.products.filter(p => p.active).map(p => {
            const cur = pk && (pk.items || []).find(i => i.productId === p.id);
            return `<label class="check" style="justify-content:flex-start;gap:6px">
              <input type="checkbox" class="pk-item" value="${p.id}" ${cur ? 'checked' : ''}> ${p.emoji} ${U.esc(p.name)}
              <input type="number" class="input pk-qty" data-pid="${p.id}" style="width:64px;padding:4px 8px;margin-left:auto" min="1" value="${cur ? cur.qty : 1}" placeholder="qty">
            </label>`;
          }).join('')}
        </div>
        <div class="hint">Centang produk + atur kuantitas. Minimal 1 produk.</div></div>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminLangganan.save()">Simpan Paket</button>`, true);
  }
  function save(){
    const s = App.db.state;
    const g = id => document.getElementById(id);
    const name = g('pk-name').value.trim();
    const price = parseInt(g('pk-price').value, 10);
    const freq = g('pk-freq').value;
    if (name.length < 3) return App.ui.toast('Nama paket minimal 3 karakter.', 'err');
    if (!price || price < 1000) return App.ui.toast('Harga paket minimal Rp1.000.', 'err');
    const items = [...document.querySelectorAll('.pk-item:checked')].map(cb => {
      const qtyEl = document.querySelector('.pk-qty[data-pid="' + cb.value + '"]');
      return { productId: cb.value, qty: Math.max(1, parseInt(qtyEl.value, 10) || 1) };
    });
    if (!items.length) return App.ui.toast('Pilih minimal 1 produk untuk paket.', 'err');
    for (const it of items){
      const p = s.products.find(x => x.id === it.productId);
      if (!p) return App.ui.toast('Ada produk tidak valid.', 'err');
      if (p.stock < 1) return App.ui.toast(p.name + ' stok habis — keluarkan dari paket dulu.', 'err');
    }
    const data = { name, emoji: g('pk-emoji').value.trim() || '🧺', frequency: freq, price,
      description: g('pk-desc').value.trim(), items };
    if (editId){
      Object.assign(s.packages.find(p => p.id === editId), data);
      App.auth.audit('package_update', 'Paket: ' + name + ' (' + freq + ', ' + U.rp(price) + ')');
    } else {
      s.packages.push({ id: U.uid(), ...data, active: true });
      App.auth.audit('package_create', 'Paket baru: ' + name + ' (' + freq + ', ' + U.rp(price) + ')');
    }
    App.db.save();
    App.ui.close();
    App.ui.toast('Paket disimpan ✅');
    App.router.render();
  }
  function toggle(id){
    const pk = App.db.state.packages.find(p => p.id === id);
    pk.active = !pk.active;
    App.auth.audit(pk.active ? 'package_activate' : 'package_deactivate', pk.name + ' → ' + (pk.active ? 'aktif' : 'nonaktif'));
    App.db.save();
    App.ui.toast(pk.active ? 'Paket diaktifkan.' : 'Paket disembunyikan.', 'warn');
    App.router.render();
  }
  function setStatus(subId, status){
    const r = App.subs.setStatus(subId, status);
    if (r.ok) App.ui.toast('Langganan → ' + status, status === 'batal' ? 'warn' : 'ok');
    else App.ui.toast(r.msg, 'err');
    App.router.render();
  }

  /* ---------- hapus paket & hapus catatan langganan ---------- */
  async function delPaket(id){
    const s = App.db.state;
    const pk = s.packages.find(p => p.id === id);
    if (!pk) return;
    const activeSubs = s.subscriptions.filter(x => x.packageId === id && x.status !== 'batal');
    if (activeSubs.length)
      return App.ui.toast(`Masih ada ${activeSubs.length} pelanggan aktif/jeda pada paket ini — batalkan langganan mereka terlebih dahulu.`, 'err');
    const ok = await App.ui.confirm({ title: 'Hapus paket?', danger: true,
      message: `Hapus paket <b>${U.esc(pk.name)}</b> (${U.rp(pk.price)})?${s.subscriptions.some(x => x.packageId === id) ? '<br><br>Catatan langganan berstatus batal tetap tersimpan sebagai arsip.' : ''}`,
      okLabel: 'Ya, hapus' });
    if (!ok) return;
    s.packages = s.packages.filter(p => p.id !== id);
    App.auth.audit('package_delete', `Paket dihapus: ${pk.name}`);
    App.db.save();
    App.ui.toast('Paket dihapus.', 'warn');
    App.router.render();
  }
  async function delSub(id){
    const s = App.db.state;
    const x = s.subscriptions.find(z => z.id === id);
    if (!x) return;
    const pk = s.packages.find(p => p.id === x.packageId);
    const ok = await App.ui.confirm({ title: 'Hapus catatan langganan?', danger: true,
      message: `Hapus langganan <b>${pk ? U.esc(pk.name) : 'paket'}</b> milik <b>${U.esc(x.customerName)}</b>?${x.status === 'aktif' ? '<br><br>⚠️ Langganan masih aktif — pengiriman berikutnya tidak akan dibuat lagi.' : ''}${x.ordersCreated ? `<br><br>Riwayat ${x.ordersCreated} pesanan dari paket ini tetap tersimpan.` : ''}`,
      okLabel: 'Ya, hapus' });
    if (!ok) return;
    s.subscriptions = s.subscriptions.filter(z => z.id !== id);
    App.auth.audit('subscription_delete', `Catatan langganan dihapus: ${x.customerName} (${pk ? pk.name : 'paket'})`);
    App.db.save();
    App.ui.toast('Catatan langganan dihapus.', 'warn');
    App.router.render();
  }

  function content(){
    return `
    <h1 style="font-size:20px;margin-bottom:14px">Langganan Belanja</h1>
    <div class="set-tabs">
      <button class="chip ${tab === 'paket' ? 'active' : ''}" onclick="App.adminLangganan.setTab('paket')">🧺 Paket</button>
      <button class="chip ${tab === 'pelanggan' ? 'active' : ''}" onclick="App.adminLangganan.setTab('pelanggan')">📅 Pelanggan Berlangganan</button>
    </div>
    ${tab === 'paket' ? paketTab() : pelangganTab()}`;
  }
  return {
    render(){ return App.admin.layout.shell(content(), 'Langganan Belanja'); },
    after(){},
    setTab(t2){ tab = t2; App.router.render(); },
    newForm(){ editId = null; openForm(); },
    editForm(id){ editId = id; openForm(); },
    save, toggle, setStatus, delPaket, delSub
  };
})();
App.adminLangganan = App.views.adminLangganan;
