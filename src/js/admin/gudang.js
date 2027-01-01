/* admin/gudang.js — 🏬 Gudang Multi-Lokasi Ringan (v0.15.0, roadmap Phase 3 ✅)
   Keputusan D-6: stok master TETAP terpusat (satu angka per produk — semua
   modul POS/pesanan/keuangan membacanya); "lokasi" = titik penyimpanan yang
   dipakai untuk mencatat:
   - 🔀 TRANSFER antar lokasi (audit trail perpindahan; stok master tidak
     berubah — barang tetap milik toko, hanya pindah titik),
   - 🧮 STOK OPNAME per lokasi (hitung fisik; opsional sesuaikan stok master
     bila hasil hitung = seluruh stok toko),
   - ⏰ FEFO "Ambil Duluan": produk ber-kedaluwarsa diurutkan yang paling
     dekat expirynya — panduan pengambilan/penataan etalase.
   Stok terpisah per lokasi (angka stok per gudang) = fase lanjutan bila
   operasional menuntut (lihat docs/13-roadmap). */
App.views.adminGudang = (function(){
  const U = App.util;
  let tab = 'transfer';      /* 'transfer' | 'opname' | 'fefo' | 'lokasi' */

  const locs = () => App.db.state.locations || [];
  const locById = id => locs().find(x => x.id === id);
  const locName = id => (locById(id) || {}).name || '—';
  const transfers = () => App.db.state.movements.filter(m => m.type === 'transfer');
  const opnames = () => App.db.state.opnames || [];

  function content(){
    return `
    <h1 style="font-size:20px;margin-bottom:6px">Gudang 🏬</h1>
    <p class="small muted" style="margin-bottom:14px">Multi-lokasi ringan: catat <b>transfer barang antar titik</b>, <b>stok opname per lokasi</b>, dan panduan <b>FEFO ambil-duluan</b> untuk produk ber-kedaluwarsa. Stok utama produk tetap satu angka terpusat.</p>
    <div class="cat-scroll" style="margin-bottom:10px">
      <button class="chip ${tab === 'transfer' ? 'active' : ''}" onclick="App.adminGudang.setTab('transfer')">🔀 Transfer (${transfers().length})</button>
      <button class="chip ${tab === 'opname' ? 'active' : ''}" onclick="App.adminGudang.setTab('opname')">🧮 Stok Opname (${opnames().length})</button>
      <button class="chip ${tab === 'fefo' ? 'active' : ''}" onclick="App.adminGudang.setTab('fefo')">⏰ FEFO / Ambil Duluan</button>
      <button class="chip ${tab === 'lokasi' ? 'active' : ''}" onclick="App.adminGudang.setTab('lokasi')">📍 Lokasi (${locs().length})</button>
    </div>
    ${tab === 'transfer' ? transferTab() : tab === 'opname' ? opnameTab() : tab === 'fefo' ? fefoTab() : lokasiTab()}
    `;
  }

  /* ---------- tab transfer ---------- */
  function transferTab(){
    const s = App.db.state;
    return `
    <div class="panel" style="padding:16px;margin-bottom:14px">
      <h3 style="font-size:15px;margin-bottom:10px">🔀 Catat Transfer Barang</h3>
      <div class="coupon-row">
        <select class="input" id="tr-prod" style="flex:2">${s.products.map(p => `<option value="${p.id}">${U.esc(p.emoji)} ${U.esc(p.name)} — stok ${p.stock} ${U.esc(p.unit)}</option>`).join('')}</select>
        <input class="input" type="number" id="tr-qty" min="1" value="1" style="width:86px" title="Qty">
        <select class="input" id="tr-from" style="flex:1">${locs().map(l => `<option value="${l.id}">dari: ${U.esc(l.name)}</option>`).join('')}</select>
        <select class="input" id="tr-to" style="flex:1">${locs().map((l, i) => `<option value="${l.id}" ${i === 1 ? 'selected' : ''}>ke: ${U.esc(l.name)}</option>`).join('')}</select>
        <button class="btn btn-primary" onclick="App.adminGudang.doTransfer()">➡ Catat</button>
      </div>
      <input class="input" id="tr-note" maxlength="80" placeholder="catatan opsional (mis. isi ulang etalase pagi)">
      <p class="tiny muted mt8" style="margin-top:6px">Transfer tidak mengubah stok utama — barang tetap milik toko, hanya pindah titik simpan. Riwayatnya jadi catatan kapan-kapan barang dipindah.</p>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Waktu</th><th>Produk</th><th class="num">Qty</th><th>Rute</th><th>Catatan</th><th>Oleh</th></tr></thead>
      <tbody>
      ${transfers().slice(0, 25).map(m => { const p = s.products.find(x => x.id === m.productId);
        return `<tr><td class="small">${U.dtShort(m.at)} ${U.dtTime(m.at)}</td>
          <td class="small">${p ? p.emoji + ' ' + U.esc(p.name) : '❓'}</td>
          <td class="num"><b>${m.qty}</b> <span class="tiny muted">${p ? U.esc(p.unit) : ''}</span></td>
          <td class="small">${U.esc(m.locFrom ? locName(m.locFrom) : '')} ➜ ${U.esc(m.locTo ? locName(m.locTo) : '')}</td>
          <td class="small muted">${U.esc(m.note || '—')}</td>
          <td class="small muted">${U.esc(m.by || '')}</td></tr>`;
      }).join('') || '<tr><td colspan="6" class="center muted" style="padding:24px">Belum ada transfer tercatat.</td></tr>'}
      </tbody></table></div>`;
  }
  function doTransfer(){
    const s = App.db.state;
    const pid = document.getElementById('tr-prod').value;
    const qty = Math.max(1, parseInt(document.getElementById('tr-qty').value, 10) || 1);
    const from = document.getElementById('tr-from').value;
    const to = document.getElementById('tr-to').value;
    const note = document.getElementById('tr-note').value.trim();
    const p = s.products.find(x => x.id === pid);
    if (!p) return App.ui.toast('Pilih produk dulu.', 'err');
    if (!from || !to) return App.ui.toast('Pilih lokasi asal & tujuan.', 'err');
    if (from === to) return App.ui.toast('Lokasi asal dan tujuan tidak boleh sama.', 'err');
    if (p.stock < qty) return App.ui.toast('Qty melebihi stok utama produk.', 'err');
    const me = App.auth.user();
    s.movements.unshift({ id: U.uid(), productId: pid, delta: 0, type: 'transfer', ref: 'TRF',
      qty, locFrom: from, locTo: to, note: note || null, by: me ? me.name : 'admin', at: new Date().toISOString() });
    App.auth.audit('stock_transfer', `${p.name} ×${qty}: ${locName(from)} → ${locName(to)}`);
    App.db.save();
    App.ui.toast('🔀 Transfer tercatat: ' + p.name + ' ×' + qty);
    App.router.render();
  }

  /* ---------- tab opname ---------- */
  function opnameTab(){
    const s = App.db.state;
    return `
    <div class="panel" style="padding:16px;margin-bottom:14px">
      <h3 style="font-size:15px;margin-bottom:10px">🧮 Stok Opname (Hitung Fisik)</h3>
      <div class="coupon-row">
        <select class="input" id="op-prod" style="flex:2">${s.products.map(p => `<option value="${p.id}">${U.esc(p.emoji)} ${U.esc(p.name)} — sistem ${p.stock} ${U.esc(p.unit)}</option>`).join('')}</select>
        <select class="input" id="op-loc" style="flex:1">${locs().map(l => `<option value="${l.id}">@ ${U.esc(l.name)}</option>`).join('')}</select>
        <input class="input" type="number" id="op-qty" min="0" step="0.001" placeholder="hasil hitung" style="width:130px">
        <button class="btn btn-primary" onclick="App.adminGudang.doOpname()">✅ Catat Opname</button>
      </div>
      <input class="input" id="op-note" maxlength="80" placeholder="catatan opsional (mis. opname rutin akhir bulan)">
      <label class="check" style="margin-top:8px"><input type="checkbox" id="op-adj"> <b>Sesuaikan stok utama</b> ke hasil hitungan ini (selisih otomatis dicatat sebagai penyesuaian — centang bila hitungan ini mencakup seluruh stok toko)</label>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Waktu</th><th>Produk</th><th>Lokasi</th><th class="num">Fisik</th><th class="num">Sistem</th><th class="num">Selisih</th><th>Stok disesuaikan?</th></tr></thead>
      <tbody>
      ${[...opnames()].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 25).map(o => { const p = s.products.find(x => x.id === o.productId);
        const d = Math.round((o.physicalQty - o.masterBefore) * 1000) / 1000;
        return `<tr><td class="small">${U.dtShort(o.at)} ${U.dtTime(o.at)}</td>
          <td class="small">${p ? p.emoji + ' ' + U.esc(p.name) : '❓'}</td>
          <td class="small">${U.esc(locName(o.locId))}</td>
          <td class="num"><b>${o.physicalQty}</b></td>
          <td class="num">${o.masterBefore}</td>
          <td class="num" style="color:${d === 0 ? 'var(--muted)' : d > 0 ? 'var(--ok)' : 'var(--danger)'}">${d > 0 ? '+' : ''}${d}</td>
          <td>${o.adjusted ? '<span class="badge b-amber">✓ disesuaikan</span>' : '<span class="badge b-gray">pencatatan saja</span>'}</td></tr>`;
      }).join('') || '<tr><td colspan="7" class="center muted" style="padding:24px">Belum ada riwayat opname.</td></tr>'}
      </tbody></table></div>
    <p class="tiny muted mt8">Tanpa centang "sesuaikan", opname murni pencatatan hasil hitung per lokasi (stok utama tidak diubah). Centang bila hitungan mewakili seluruh stok produk — selisih jadi mutasi penyesuaian + stok diperbarui.</p>`;
  }
  function doOpname(){
    const s = App.db.state;
    const pid = document.getElementById('op-prod').value;
    const locId = document.getElementById('op-loc').value;
    const physical = Math.round(parseFloat(document.getElementById('op-qty').value) * 1000) / 1000;
    const note = document.getElementById('op-note').value.trim();
    const adj = document.getElementById('op-adj').checked;
    const p = s.products.find(x => x.id === pid);
    if (!p) return App.ui.toast('Pilih produk dulu.', 'err');
    if (!locId) return App.ui.toast('Pilih lokasi opname.', 'err');
    if (!isFinite(physical) || physical < 0) return App.ui.toast('Masukkan hasil hitungan (angka ≥ 0).', 'err');
    const me = App.auth.user();
    const now = new Date().toISOString();
    const masterBefore = p.stock;
    const rec = { id: U.uid(), at: now, productId: pid, locId, physicalQty: physical, masterBefore,
      adjusted: adj, note: note || null, by: me ? me.name : 'admin' };
    if (adj && physical !== masterBefore){
      const delta = Math.round((physical - masterBefore) * 1000) / 1000;
      p.stock = physical;
      s.movements.unshift({ id: U.uid(), productId: pid, delta, type: 'adjust', ref: 'OPNAME',
        note: `Opname @ ${locName(locId)}: ${masterBefore} → ${physical}`, by: rec.by, at: now });
    }
    if (!Array.isArray(s.opnames)) s.opnames = [];
    s.opnames.unshift(rec);
    App.auth.audit('stock_opname', `${p.name} @ ${locName(locId)}: fisik ${physical} vs sistem ${masterBefore}${adj ? ' — stok disesuaikan' : ''}`);
    App.db.save();
    App.ui.toast('🧮 Opname tercatat' + (adj ? ' — stok disesuaikan' : ''));
    App.router.render();
  }

  /* ---------- tab FEFO ---------- */
  function fefoTab(){
    const s = App.db.state;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const rows = s.products.filter(p => p.expiryDate && p.active !== false)
      .map(p => { const exp = new Date(p.expiryDate); const days = Math.round((exp - today) / 864e5); return { p, days }; })
      .sort((a, b) => a.days - b.days);
    const badge = d => d < 0 ? '<span class="badge b-red">⚠ LEWAT</span>'
      : d === 0 ? '<span class="badge b-red">HARI INI</span>'
      : d <= 2 ? '<span class="badge b-amber">≤ ' + d + ' hari</span>'
      : d <= 7 ? '<span class="badge b-gray">' + d + ' hari</span>'
      : `<span class="tiny muted">${d} hari</span>`;
    return `
    <div class="panel" style="padding:16px;margin-bottom:14px;background:var(--brand-softer)">
      <b class="small">⏰ FEFO — First Expired, First Out</b>
      <div class="tiny muted mt8" style="margin-top:4px">Susun &amp; olah yang paling dekat kedaluwarsanya paling depan: etalase paling depan = paling cepat habis, stok baru di belakang. Urutan berikut dihitung dari tanggal kedaluwarsa produk.</div>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Prioritas</th><th>Produk</th><th>Kedaluwarsa</th><th>Sisa</th><th class="num">Stok</th></tr></thead>
      <tbody>
      ${rows.map((r, i) => `<tr ${r.days <= 2 ? 'style="background:var(--warn-soft)"' : ''}>
        <td><b>#${i + 1}</b></td>
        <td class="small">${U.esc(r.p.emoji)} ${U.esc(r.p.name)}</td>
        <td class="small">${U.dtDate(r.p.expiryDate)}</td>
        <td>${badge(r.days)}</td>
        <td class="num">${r.p.stock} ${U.esc(r.p.unit)}</td></tr>`).join('') || '<tr><td colspan="5" class="center muted" style="padding:24px">Tidak ada produk ber-kedaluwarsa — atur tanggal kedaluwarsa di form produk.</td></tr>'}
      </tbody></table></div>`;
  }

  /* ---------- tab lokasi ---------- */
  function lokasiTab(){
    const s = App.db.state;
    return `
    <div class="tbl-tools">
      <span class="small muted">Titik penyimpanan toko — dipakai di catatan transfer &amp; opname</span>
      <span class="spacer"></span>
      <button class="btn btn-primary" onclick="App.adminGudang.locForm()">+ Tambah Lokasi</button>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Lokasi</th><th>Catatan</th><th class="num">Transfer tercatat</th><th class="num">Opname</th><th>Aksi</th></tr></thead>
      <tbody>
      ${locs().map(l => `<tr>
        <td><b>${U.esc(l.name)}</b></td>
        <td class="small muted">${U.esc(l.note || '—')}</td>
        <td class="num">${transfers().filter(m => m.locFrom === l.id || m.locTo === l.id).length}</td>
        <td class="num">${opnames().filter(o => o.locId === l.id).length}</td>
        <td><div style="display:flex;gap:4px">
          <button class="btn btn-ghost btn-sm" title="Edit" onclick="App.adminGudang.locForm('${l.id}')">${U.icon('edit')}</button>
          <button class="btn btn-ghost btn-sm" title="Hapus" onclick="App.adminGudang.locDel('${l.id}')">${U.icon('trash')}</button></div></td>
      </tr>`).join('')}
      </tbody></table></div>
    <p class="tiny muted mt8">Contoh: Gudang Utama, Rak Toko, Kios Depan, Cold Storage. Stok utama tetap satu angka per produk — lihat keputusan desain di docs/13-roadmap (D-6).</p>`;
  }
  function locForm(id){
    const l = id ? locById(id) : null;
    App.ui.open(l ? 'Edit Lokasi' : 'Lokasi Baru', `
      <div class="field"><label>Nama lokasi <span class="req">*</span></label>
        <input class="input" id="lc-name" value="${U.esc(l ? l.name : '')}" placeholder="mis. Cold Storage"></div>
      <div class="field"><label>Catatan</label>
        <input class="input" id="lc-note" maxlength="80" value="${U.esc(l ? l.note || '' : '')}" placeholder="opsional"></div>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminGudang.locSave('${id || ''}')">💾 Simpan</button>`);
  }
  function locSave(id){
    const s = App.db.state;
    const name = document.getElementById('lc-name').value.trim();
    const note = document.getElementById('lc-note').value.trim();
    if (name.length < 3) return App.ui.toast('Nama lokasi minimal 3 karakter.', 'err');
    if (locs().some(l => l.name.toLowerCase() === name.toLowerCase() && l.id !== id)) return App.ui.toast('Nama lokasi sudah dipakai.', 'err');
    if (id) Object.assign(locById(id), { name, note });
    else s.locations.push({ id: U.uid(), name, note: note || null });
    App.db.save();
    App.ui.close();
    App.ui.toast('Lokasi tersimpan 📍');
    App.router.render();
  }
  async function locDel(id){
    const used = transfers().some(m => m.locFrom === id || m.locTo === id) || opnames().some(o => o.locId === id);
    if (used) return App.ui.toast('Lokasi masih dipakai riwayat transfer/opname — tidak bisa dihapus.', 'err');
    const l = locById(id);
    const ok = await App.ui.confirm({ title: 'Hapus lokasi?', danger: true,
      message: `Lokasi <b>${U.esc(l.name)}</b> akan dihapus.`, okLabel: 'Ya, hapus' });
    if (!ok) return;
    App.db.state.locations = locs().filter(x => x.id !== id);
    App.db.save();
    App.ui.toast('Lokasi dihapus.', 'warn');
    App.router.render();
  }

  return {
    render(){ return App.admin.layout.shell(content(), 'Gudang'); },
    after(){},
    setTab(t){ tab = t; App.router.render(); },
    doTransfer, doOpname, locForm, locSave, locDel
  };
})();
App.adminGudang = App.views.adminGudang;
