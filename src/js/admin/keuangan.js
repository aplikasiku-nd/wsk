/* admin/keuangan.js — 💰 Kas & Laba-Rugi (v0.13.0, roadmap Phase 3 ✅)
   Dua tab:
   - BUKU KAS: semua uang masuk/keluar toko. Baris OTOMATIS (penjualan
     selesai — order/POS, terkunci) + baris MANUAL (CRUD): modal, penjualan
     tunai di luar aplikasi, pembelian dagangan, beban operasional/gaji/lain.
     Saldo berjalan + filter periode + ekspor CSV.
   - LABA-RUGI: P&L periode — Pendapatan penjualan (pesanan selesai, nilai
     efektif v0.12.0) − HPP = Laba Kotor, + Pendapatan lain − Beban (dari
     kategori kas manual ber-flag pnl) = Laba Bersih; ringkasan arus kas.
     Modal & pembelian dagangan TIDAK masuk P&L (setoran pemilik; pembelian
     sudah terhitung lewat HPP — lihat F-16 docs/05-formula-registry.md). */
App.views.adminKeuangan = (function(){
  const U = App.util;
  let tab = 'kas';           /* 'kas' | 'pnl' */
  let period = 30;           /* hari; 'all' untuk seluruh waktu (tab kas) */

  const cats = () => App.cfg.CASH_CATS;
  const catOf = id => cats().find(c => c.id === id);
  /* label kategori untuk baris otomatis (kategori virtual 'penjualan') */
  function catLabel(e){
    if (e.auto) return '🧾 Penjualan (otomatis)';
    const c = catOf(e.category);
    return c ? c.emoji + ' ' + c.label : e.category;
  }
  function entries(){
    const s = App.db.state;
    if (!Array.isArray(s.cashflow)) s.cashflow = [];
    return s.cashflow;
  }
  function inPeriod(at, from){
    return period === 'all' ? true : new Date(at) >= from;
  }
  function periodFrom(){ return period === 'all' ? new Date(0) : new Date(Date.now() - period * 864e5); }

  /* ---------- RINGKASAN ANGKA (dipakai kedua tab) ---------- */
  function summary(from){
    const s = App.db.state;
    const es = entries();
    /* penjualan: pesanan SELESAI dengan waktu capai-selesai dalam periode */
    const settled = s.orders.filter(o => o.status === 'selesai' && App.orders.settledAt(o) && new Date(App.orders.settledAt(o)) >= from);
    const salesRevenue = settled.reduce((t, o) => t + o.total, 0);
    const cogs = settled.reduce((t, o) => t + o.items.reduce((x, i) => { const ch = App.orders.itemCharge(i); return x + ch.cost * ch.qty; }, 0), 0);
    /* kas manual dalam periode */
    const manual = es.filter(e => !e.auto && inPeriod(e.at, from));
    const otherIncome = manual.filter(e => e.type === 'in'  && (catOf(e.category) || {}).pnl).reduce((t, e) => t + e.amount, 0);
    const expenses   = manual.filter(e => e.type === 'out' && (catOf(e.category) || {}).pnl).reduce((t, e) => t + e.amount, 0);
    /* arus kas: SEMUA baris (otomatis + manual, termasuk modal & belanja) */
    const flow = es.filter(e => inPeriod(e.at, from));
    const cashIn  = flow.filter(e => e.type === 'in').reduce((t, e) => t + e.amount, 0);
    const cashOut = flow.filter(e => e.type === 'out').reduce((t, e) => t + e.amount, 0);
    return {
      nSettled: settled.length, salesRevenue, cogs,
      gross: salesRevenue - cogs, otherIncome, expenses,
      net: salesRevenue - cogs + otherIncome - expenses,
      cashIn, cashOut, netCash: cashIn - cashOut
    };
  }

  function content(){
    const from = periodFrom();
    const m = summary(from);
    const kpi = (label, val, sub, cls) => `<div class="kpi"><span class="k-label">${label}</span><span class="k-value ${cls || ''}">${val}</span><span class="k-sub">${sub || ''}</span></div>`;
    return `
    <h1 style="font-size:20px;margin-bottom:6px">Keuangan 💰</h1>
    <p class="small muted" style="margin-bottom:14px">Buku kas &amp; laba-rugi toko. Penjualan yang <b>selesai</b> otomatis tercatat sebagai kas masuk (total final setelah penyesuaian pengemasan) — tambahkan manual untuk modal, pembelian dagangan, beban, dan penjualan tunai di luar aplikasi.</p>
    <div class="cat-scroll" style="margin-bottom:10px">
      <button class="chip ${tab === 'kas' ? 'active' : ''}" onclick="App.adminKeuangan.setTab('kas')">📒 Buku Kas</button>
      <button class="chip ${tab === 'pnl' ? 'active' : ''}" onclick="App.adminKeuangan.setTab('pnl')">📊 Laba-Rugi</button>
      <span class="spacer" style="flex:1"></span>
      ${[7, 30, 90, 365].map(p => `<button class="chip ${period === p ? 'active' : ''}" onclick="App.adminKeuangan.setPeriod(${p})">${p} hari</button>`).join('')}
      <button class="chip ${period === 'all' ? 'active' : ''}" onclick="App.adminKeuangan.setPeriod('all')">Semua</button>
    </div>
    <div class="kpi-grid" style="margin-bottom:16px">
      ${tab === 'kas'
        ? kpi('Kas Masuk', U.rp(m.cashIn), 'semua sumber, ' + periodLabel()) +
          kpi('Kas Keluar', U.rp(m.cashOut), 'otomatis + manual') +
          kpi('Saldo Kas Bersih', U.rp(m.netCash), m.netCash >= 0 ? 'surplus' : 'defisit', m.netCash >= 0 ? '' : 'neg') +
          kpi('Penjualan Selesai', U.rp(m.salesRevenue), m.nSettled + ' pesanan — otomatis tercatat')
        : kpi('Pendapatan Penjualan', U.rp(m.salesRevenue), m.nSettled + ' pesanan selesai') +
          kpi('Laba Kotor', U.rp(m.gross), 'margin ' + (m.salesRevenue ? (m.gross / m.salesRevenue * 100).toFixed(1) : 0) + '%') +
          kpi('Laba Bersih', U.rp(m.net), m.net >= 0 ? 'setelah beban & pendapatan lain' : 'borong periode ini', m.net >= 0 ? '' : 'neg') +
          kpi('Arus Kas Bersih', U.rp(m.netCash), 'termasuk modal & pembelian dagang')}
    </div>
    ${tab === 'kas' ? kasTable(from) : pnlTable(from, m)}
    ${tab === 'kas' ? `<p class="tiny muted mt8">Baris 🧾 <b>otomatis</b> berasal dari pesanan selesai (order/POS/langganan) dan tidak bisa diubah. Baris manual bisa diedit/dihapus. Saldo berjalan dihitung dari seluruh entri (termasuk di luar periode tampilan).</p>` : ''}
    `;
  }
  function periodLabel(){ return period === 'all' ? 'seluruh waktu' : period + ' hari terakhir'; }

  /* ---------- TAB BUKU KAS ---------- */
  function kasTable(from){
    const es = entries();
    /* saldo berjalan dihitung kronologis dari SEMUA entri; tampil hanya periode */
    const chrono = [...es].sort((a, b) => a.at.localeCompare(b.at));
    let run = 0;
    const bal = {};
    for (const e of chrono){ run += (e.type === 'in' ? e.amount : -e.amount); bal[e.id] = run; }
    const shown = es.filter(e => inPeriod(e.at, from)).sort((a, b) => b.at.localeCompare(a.at));
    const selOpt = (dir) => cats().filter(c => c.dir === dir)
      .map(c => `<option value="${c.id}">${c.emoji} ${U.esc(c.label)}${c.pnl ? '' : ' — tidak masuk laba-rugi'}</option>`).join('');
    return `
    <div class="tbl-tools">
      <span class="small muted">${shown.length} entri • ${periodLabel()}</span>
      <span class="spacer"></span>
      <button class="btn btn-ghost btn-sm" onclick="App.adminKeuangan.exportKas()">${U.icon('dl')} Ekspor CSV</button>
      <button class="btn btn-primary" onclick="App.adminKeuangan.form()">+ Catat Kas</button>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Waktu</th><th>Keterangan</th><th>Kategori</th><th class="num">Masuk</th><th class="num">Keluar</th><th class="num">Saldo</th><th></th></tr></thead>
      <tbody>
      ${shown.map(e => `<tr>
        <td class="small">${U.dtShort(e.at)} ${U.dtTime(e.at)}</td>
        <td class="small">${U.esc(e.note || '—')}${e.ref ? `<br><span class="tiny muted">ref ${U.esc(e.ref)}</span>` : ''}<br>
          <span class="tiny muted">${U.esc(e.by || '')}${e.auto ? ' • <span class="badge b-gray" style="font-size:10px">otomatis</span>' : ''}</span></td>
        <td class="small">${catLabel(e)}</td>
        <td class="num" style="color:var(--ok)">${e.type === 'in' ? '<b>+' + U.rp(e.amount) + '</b>' : '—'}</td>
        <td class="num" style="color:var(--danger)">${e.type === 'out' ? '<b>−' + U.rp(e.amount) + '</b>' : '—'}</td>
        <td class="num"><b>${U.rp(bal[e.id] || 0)}</b></td>
        <td>${e.auto ? '' : `<div style="display:flex;gap:4px">
          <button class="btn btn-ghost btn-sm" title="Edit" onclick="App.adminKeuangan.form('${e.id}')">${U.icon('edit')}</button>
          <button class="btn btn-ghost btn-sm" title="Hapus" onclick="App.adminKeuangan.del('${e.id}')">${U.icon('trash')}</button></div>`}</td>
      </tr>`).join('') || '<tr><td colspan="7" class="center muted" style="padding:24px">Belum ada entri kas pada periode ini.</td></tr>'}
      </tbody></table></div>
    ${period === 'all' ? '' : `<p class="tiny muted mt8">Menampilkan ${periodLabel()} — total saldo akhir <b>${U.rp(run)}</b> dari seluruh ${es.length} entri.</p>`}`;
  }

  /* ---------- TAB LABA-RUGI ---------- */
  function pnlTable(from, m){
    const es = entries().filter(e => !e.auto && inPeriod(e.at, from));
    const byCat = {};
    for (const e of es){
      const c = catOf(e.category);
      if (!c) continue;
      byCat[e.category] = (byCat[e.category] || 0) + (e.type === 'in' ? e.amount : -e.amount);
    }
    const row = (label, val, opts = {}) => `<div class="sum-row ${opts.cls || ''}">
      <span>${opts.indent ? '<span class="tiny muted">↳ </span>' : ''}${label}${opts.sub ? `<span class="tiny muted"> ${opts.sub}</span>` : ''}</span>
      <b style="${opts.color ? 'color:' + opts.color : ''}">${opts.sign === '-' ? '−' + U.rp(Math.abs(val)) : opts.signed ? (val >= 0 ? '+' : '−') + U.rp(Math.abs(val)) : U.rp(val)}</b></div>`;
    const pnlCatsIn  = cats().filter(c => c.dir === 'in'  && c.pnl && byCat[c.id]);
    const pnlCatsOut = cats().filter(c => c.dir === 'out' && c.pnl && byCat[c.id]);
    const nonPnl     = cats().filter(c => !c.pnl && byCat[c.id]);
    return `
    <div class="cart-layout">
      <div class="panel" style="padding:18px">
        <h3 style="font-size:15px;margin-bottom:12px">📊 Laporan Laba-Rugi — ${periodLabel()}</h3>
        ${row('Pendapatan Penjualan', m.salesRevenue, { sub: `(${m.nSettled} pesanan selesai)` })}
        ${row('Harga Pokok Penjualan (HPP)', m.cogs, { indent: true, color: 'var(--danger)', sign: '-', cls: 'disc' })}
        ${row('LABA KOTOR', m.gross, { cls: 'tot', sub: 'margin ' + (m.salesRevenue ? (m.gross / m.salesRevenue * 100).toFixed(1) : 0) + '%' })}
        ${pnlCatsIn.map(c => row(c.emoji + ' ' + c.label, byCat[c.id], { indent: true })).join('')}
        ${m.otherIncome ? row('Total Pendapatan Lain', m.otherIncome, { indent: true }) : ''}
        ${pnlCatsOut.map(c => row(c.emoji + ' ' + c.label, byCat[c.id], { indent: true, color: 'var(--danger)', sign: '-' })).join('')}
        ${m.expenses ? row('Total Beban Operasional', m.expenses, { indent: true, color: 'var(--danger)', sign: '-' }) : ''}
        ${row('LABA BERSIH', m.net, { cls: 'tot' })}
        <p class="tiny muted mt8" style="margin-top:10px">Laba bersih = laba kotor + pendapatan lain − beban. HPP dihitung dari biaya produk per item terjual (berat aktual ikut terhitung, item refund tidak).</p>
      </div>
      <div>
        <div class="panel" style="padding:18px">
          <h3 style="font-size:15px;margin-bottom:12px">Di luar Laba-Rugi</h3>
          <p class="tiny muted">Kategori berikut tercatat di buku kas (arus kas) tapi <b>tidak</b> dihitung di laba-rugi:</p>
          ${nonPnl.length ? nonPnl.map(c => row(c.emoji + ' ' + c.label, byCat[c.id], { indent: true, signed: true, color: byCat[c.id] >= 0 ? 'var(--ok)' : 'var(--danger)' })).join('')
            : '<p class="tiny muted mt8">Belum ada entri modal / pembelian dagang pada periode ini.</p>'}
          <p class="tiny muted mt8" style="margin-top:10px">💰 <b>Modal</b> = setoran pemilik (bukan pendapatan). 🛒 <b>Pembelian dagangan</b> sudah terhitung lewat HPP saat barang terjual — mencatatnya lagi sebagai beban akan dobel hitung.</p>
          <button class="btn btn-ghost btn-sm mt8" onclick="App.adminKeuangan.exportPnl()">${U.icon('dl')} Ekspor Laba-Rugi CSV</button>
        </div>
        <div class="panel mt16" style="padding:18px">
          <h3 style="font-size:15px;margin-bottom:12px">Arus Kas — ${periodLabel()}</h3>
          ${row('Kas Masuk (semua)', m.cashIn)}
          ${row('Kas Keluar (semua)', m.cashOut, { color: 'var(--danger)', sign: '-' })}
          ${row('Arus Kas Bersih', m.netCash, { cls: 'tot' })}
        </div>
      </div>
    </div>`;
  }

  /* ---------- CRUD entri manual ---------- */
  function form(id){
    const e = id ? entries().find(x => x.id === id) : null;
    if (e && e.auto) return App.ui.toast('Entri otomatis (penjualan) tidak bisa diubah.', 'err');
    const cats = App.cfg.CASH_CATS;
    const dir = e ? catOf(e.category).dir : 'in';
    App.ui.open(e ? 'Edit Catatan Kas' : 'Catat Kas Manual', `
      <div class="field"><label>Jenis <span class="req">*</span></label>
        <select class="input" id="ks-dir" onchange="App.adminKeuangan.renderCats()">
          <option value="in" ${dir === 'in' ? 'selected' : ''}>➕ Kas Masuk</option>
          <option value="out" ${dir === 'out' ? 'selected' : ''}>➖ Kas Keluar</option>
        </select></div>
      <div class="field"><label>Kategori <span class="req">*</span></label>
        <select class="input" id="ks-cat"></select>
        <div class="hint" id="ks-cat-hint"></div></div>
      <div class="frow">
        <div class="field"><label>Jumlah (Rp) <span class="req">*</span></label>
          <input class="input" type="number" id="ks-amount" min="500" step="500" value="${e ? e.amount : ''}" placeholder="50000"></div>
        <div class="field"><label>Tanggal</label>
          <input class="input" type="date" id="ks-date" value="${e ? e.at.slice(0, 10) : new Date().toISOString().slice(0, 10)}"></div>
      </div>
      <div class="field"><label>Keterangan <span class="req">*</span></label>
        <input class="input" id="ks-note" maxlength="120" value="${e ? U.esc(e.note || '') : ''}" placeholder="mis. bayar listrik bulan Desember"></div>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminKeuangan.save('${id || ''}')">💾 Simpan</button>`);
    renderCats(e ? e.category : null);
  }
  function renderCats(sel){
    const dir = document.getElementById('ks-dir').value;
    const el = document.getElementById('ks-cat');
    const hint = document.getElementById('ks-cat-hint');
    const list = cats().filter(c => c.dir === dir);
    el.innerHTML = list.map(c => `<option value="${c.id}" ${sel === c.id ? 'selected' : ''}>${c.emoji} ${U.esc(c.label)}</option>`).join('');
    const c = catOf(el.value);
    hint.textContent = c && !c.pnl
      ? (c.id === 'modal' ? 'Setoran pemilik — masuk buku kas, TIDAK dihitung sebagai pendapatan di laba-rugi.' : 'Pembelian stok — masuk buku kas; biaya sudah terhitung di laba-rugi lewat HPP saat barang terjual.')
      : 'Kategori ini ikut dihitung di laba-rugi (' + (dir === 'in' ? 'pendapatan lain' : 'beban') + ').';
  }
  function save(id){
    const s = App.db.state;
    const dir = document.getElementById('ks-dir').value;
    const cat = document.getElementById('ks-cat').value;
    const amount = Math.round(parseInt(document.getElementById('ks-amount').value, 10) || 0);
    const dateVal = document.getElementById('ks-date').value;
    const note = document.getElementById('ks-note').value.trim();
    const c = catOf(cat);
    if (!c || c.dir !== dir) return App.ui.toast('Kategori tidak sesuai jenis kas.', 'err');
    if (!amount || amount < 500) return App.ui.toast('Jumlah minimal Rp500.', 'err');
    if (note.length < 3) return App.ui.toast('Tulis keterangan (min. 3 karakter).', 'err');
    const at = dateVal ? new Date(dateVal + 'T' + new Date().toTimeString().slice(0, 8)).toISOString() : new Date().toISOString();
    const me = App.auth.user();
    if (id){
      const e = entries().find(x => x.id === id);
      if (!e || e.auto) return App.ui.toast('Entri tidak ditemukan / otomatis.', 'err');
      Object.assign(e, { type: dir, category: cat, amount, note, at, by: me ? me.name : 'admin' });
      App.auth.audit('cash_update', `Kas manual diperbarui: ${dir === 'in' ? 'masuk' : 'keluar'} ${U.rp(amount)} — ${note}`);
    } else {
      entries().unshift({ id: U.uid(), at, type: dir, category: cat, amount, note, by: me ? me.name : 'admin' });
      App.auth.audit('cash_create', `Kas manual dicatat: ${dir === 'in' ? 'masuk' : 'keluar'} ${U.rp(amount)} (${c.label}) — ${note}`);
    }
    App.db.save();
    App.ui.close();
    App.ui.toast('Catatan kas tersimpan 💰');
    App.router.render();
  }
  async function del(id){
    const e = entries().find(x => x.id === id);
    if (!e) return;
    if (e.auto) return App.ui.toast('Entri otomatis (penjualan) tidak bisa dihapus — hapus/batalkan pesanannya bila salah.', 'err');
    const ok = await App.ui.confirm({ title: 'Hapus catatan kas?', danger: true,
      message: `Entri <b>${e.type === 'in' ? 'masuk' : 'keluar'} ${U.rp(e.amount)}</b> — ${U.esc(e.note)} akan dihapus permanen.`, okLabel: 'Ya, hapus' });
    if (!ok) return;
    App.db.state.cashflow = entries().filter(x => x.id !== id);
    App.auth.audit('cash_delete', `Kas manual dihapus: ${U.rp(e.amount)} — ${e.note}`);
    App.db.save();
    App.ui.toast('Catatan kas dihapus.', 'warn');
    App.router.render();
  }

  /* ---------- ekspor CSV ---------- */
  function exportKas(){
    const from = periodFrom();
    const rows = [['Tanggal','Jenis','Kategori','Keterangan','Referensi','Masuk','Keluar','Oleh','Sumber']];
    for (const e of entries().filter(x => inPeriod(x.at, from)).sort((a, b) => b.at.localeCompare(a.at)))
      rows.push([e.at, e.type === 'in' ? 'masuk' : 'keluar', catLabel(e), e.note || '', e.ref || '', e.type === 'in' ? e.amount : 0, e.type === 'out' ? e.amount : 0, e.by || '', e.auto ? 'otomatis' : 'manual']);
    U.downloadFile(`buku-kas-${period === 'all' ? 'semua' : period + 'h'}.csv`, U.toCsv(rows), 'text/csv;charset=utf-8');
    App.auth.audit('export', `Ekspor buku kas (${periodLabel()})`);
  }
  function exportPnl(){
    const from = periodFrom();
    const m = summary(from);
    const rows = [['Laporan Laba-Rugi', periodLabel()],
      ['Pendapatan Penjualan', m.salesRevenue], ['HPP', -m.cogs], ['Laba Kotor', m.gross],
      ['Pendapatan Lain', m.otherIncome], ['Total Beban', -m.expenses], ['LABA BERSIH', m.net], [],
      ['Arus Kas Masuk', m.cashIn], ['Arus Kas Keluar', -m.cashOut], ['Arus Kas Bersih', m.netCash]];
    U.downloadFile(`laba-rugi-${period === 'all' ? 'semua' : period + 'h'}.csv`, U.toCsv(rows), 'text/csv;charset=utf-8');
    App.auth.audit('export', `Ekspor laba-rugi (${periodLabel()})`);
  }

  return {
    render(){ return App.admin.layout.shell(content(), 'Keuangan'); },
    after(){},
    setTab(t){ tab = t; App.router.render(); },
    setPeriod(p){ period = p; App.router.render(); },
    form, renderCats, save, del, exportKas, exportPnl
  };
})();
App.adminKeuangan = App.views.adminKeuangan;
