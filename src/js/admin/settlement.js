/* admin/settlement.js — Settlement & Komisi vendor (§14):
   hitung gross → komisi → net payout per vendor per periode, tandai dibayar.
   Role vendor: melihat settlement miliknya saja (read-only).
   Formula: komisi = round(gross × rate/100); net = gross − komisi − refund. */
App.views.adminSettlement = (function(){
  const U = App.util;
  let period = 7;

  function vendorOf(id){ return App.db.state.vendors.find(x => x.id === id); }
  function isVendor(){ const me = App.auth.user(); return me && me.role === 'vendor'; }

  /* hitung agregat vendor pada N hari terakhir */
  function compute(days){
    const s = App.db.state;
    const from = new Date(Date.now() - days * 864e5);
    return s.vendors.filter(v => v.status === 'active').map(v => {
      let gross = 0, refund = 0, orders = 0;
      for (const o of s.orders){
        const at = new Date(o.createdAt);
        if (at < from) continue;
        const mine = o.items.filter(i => i.vendorId === v.id);
        if (!mine.length) continue;
        if (o.status === 'dibatalkan'){ refund += mine.reduce((t, i) => t + i.subtotal, 0); continue; }
        gross += mine.reduce((t, i) => t + i.subtotal, 0); orders++;
      }
      const commission = Math.round(gross * v.commissionRate / 100);
      return { vendorId: v.id, name: v.name, rate: v.commissionRate, gross, refund, orders,
        commission, net: gross - commission - refund };
    }).filter(r => r.gross > 0 || r.refund > 0);
  }

  function content(){
    const s = App.db.state;
    const vendorView = isVendor();
    let list = [...s.settlements].sort((a, b) => (b.paidAt || b.createdAt).localeCompare(a.paidAt || a.createdAt));
    if (vendorView){
      const me = App.auth.user();
      list = list.filter(x => x.vendorId === me.vendorId);
    }
    const preview = compute(period);
    const totGross = preview.reduce((t, r) => t + r.gross, 0);
    const totComm = preview.reduce((t, r) => t + r.commission, 0);
    return `
    <h1 style="font-size:20px;margin-bottom:6px">Settlement &amp; Komisi Vendor</h1>
    <p class="muted small mb8">${vendorView ? 'Riwayat settlement toko kamu — dibayar admin marketplace.' : 'Hitung dan bayarkan komisi marketplace + payout vendor per periode.'}</p>
    ${!vendorView ? `
    <div class="tbl-tools">
      <select class="input" id="st-sel">
        ${[[7, '7 hari terakhir'], [30, '30 hari terakhir'], [90, '90 hari terakhir']].map(o =>
          `<option value="${o[0]}" ${period === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}
      </select>
      <span class="spacer"></span>
      <button class="btn btn-primary btn-sm" onclick="App.adminSettlement.generate()">${U.icon('money')} Hitung &amp; Buat Settlement (${period}h)</button>
      <button class="btn btn-ghost btn-sm" onclick="App.adminSettlement.exportCsv()">${U.icon('dl')} CSV</button>
    </div>
    <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:14px">
      <div class="kpi"><span class="k-label">Gross vendor (${period}h)</span><span class="k-value">${U.rp(totGross)}</span><span class="k-sub">${preview.length} vendor bertransaksi</span></div>
      <div class="kpi"><span class="k-label">Komisi marketplace</span><span class="k-value">${U.rp(totComm)}</span><span class="k-sub">pendapatan toko dari vendor</span></div>
      <div class="kpi"><span class="k-label">Net payout vendor</span><span class="k-value">${U.rp(preview.reduce((t, r) => t + r.net, 0))}</span><span class="k-sub">${U.rp(preview.reduce((t, r) => t + r.refund, 0))} retur</span></div>
    </div>
    ${preview.length ? `
    <div class="panel mb8" style="margin-bottom:14px">
      <h3 style="font-size:14px;margin-bottom:8px">Pratinjau Perhitungan (${period} hari)</h3>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>Vendor</th><th class="num">Pesanan</th><th class="num">Gross</th><th class="num">Retur</th><th class="num">Komisi (${period}h)</th><th class="num">Net Payout</th></tr></thead>
        <tbody>${preview.map(r => `<tr>
          <td><b>${U.esc(r.name)}</b><br><span class="tiny muted">komisi ${r.rate}%</span></td>
          <td class="num">${r.orders}</td><td class="num">${U.rp(r.gross)}</td>
          <td class="num">${r.refund ? U.rp(r.refund) : '—'}</td>
          <td class="num"><b style="color:var(--ok)">${U.rp(r.commission)}</b></td>
          <td class="num"><b>${U.rp(r.net)}</b></td></tr>`).join('')}
        </tbody></table></div>
      <p class="tiny muted mt8">Formula: komisi = round(gross × tarif%) • net = gross − komisi − retur. Pesanan dibatalkan dihitung sebagai retur. Tarif per vendor diatur di Manajemen Vendor.</p>
    </div>` : `<div class="panel mb8" style="margin-bottom:14px"><p class="muted small center" style="padding:10px">Belum ada transaksi vendor pada ${period} hari terakhir.</p></div>`}` : ''}
    <h3 style="font-size:15px;margin-bottom:10px">Riwayat Settlement</h3>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Periode</th><th>Vendor</th><th class="num">Gross</th><th class="num">Retur</th><th class="num">Komisi</th><th class="num">Net Dibayar</th><th>Status</th>${vendorView ? '' : '<th>Aksi</th>'}</tr></thead>
      <tbody>
      ${list.map(x => { const v = vendorOf(x.vendorId);
        return `<tr>
        <td class="small">${x.periodDays} hari<br><span class="tiny muted">${U.dtShort(x.from)} – ${U.dtShort(x.to)}</span></td>
        <td><b>${v ? U.esc(v.name) : x.vendorId}</b></td>
        <td class="num">${U.rp(x.gross)}</td>
        <td class="num">${x.refund ? U.rp(x.refund) : '—'}</td>
        <td class="num">${U.rp(x.commission)}</td>
        <td class="num"><b>${U.rp(x.net)}</b></td>
        <td><span class="badge ${x.status === 'paid' ? 'b-green' : 'b-amber'}">${x.status === 'paid' ? '✅ Dibayar ' + U.dtShort(x.paidAt) : '📝 Draft'}</span></td>
        ${vendorView ? '' : `<td>${x.status === 'draft' ? `<div style="display:flex;gap:5px">
          <button class="btn btn-primary btn-sm" onclick="App.adminSettlement.markPaid('${x.id}')">💸 Tandai Dibayar</button>
          <button class="btn btn-ghost btn-sm" title="Hapus draft" onclick="App.adminSettlement.delDraft('${x.id}')">${U.icon('trash')}</button></div>` : ''}</td>`}
        </tr>`;
      }).join('') || '<tr><td colspan="8" class="center muted" style="padding:30px">Belum ada settlement.</td></tr>'}
      </tbody></table></div>
    <p class="tiny muted mt8">Transfer payout nyata (VA/Xendit otomatis) tersedia pada fase integrasi pembayaran — saat ini penandai "Dibayar" + audit trail.</p>`;
  }

  function generate(){
    const s = App.db.state;
    const rows = compute(period);
    if (!rows.length) return App.ui.toast(`Tidak ada transaksi vendor pada ${period} hari terakhir.`, 'warn');
    let created = 0, replaced = 0;
    for (const r of rows){
      /* ganti draft periode sama utk vendor yg sama (hindari duplikat); paid dipertahankan */
      const dup = s.settlements.findIndex(x => x.vendorId === r.vendorId && x.periodDays === period && x.status === 'draft');
      if (dup >= 0){ s.settlements.splice(dup, 1); replaced++; }
      s.settlements.push({ id: U.uid(), vendorId: r.vendorId, periodDays: period,
        from: new Date(Date.now() - period * 864e5).toISOString(), to: new Date().toISOString(),
        gross: r.gross, refund: r.refund, commission: r.commission, net: r.net, orders: r.orders,
        status: 'draft', createdAt: new Date().toISOString(), paidAt: null });
      created++;
    }
    App.auth.audit('settlement_generate', `${created} settlement ${period}h dibuat (${replaced} draft lama diganti)`);
    App.db.save();
    App.ui.toast(`${created} settlement draft dibuat — tinjau lalu tandai dibayar.`);
    App.router.render();
  }

  async function markPaid(id){
    const s = App.db.state;
    const x = s.settlements.find(z => z.id === id);
    const v = vendorOf(x.vendorId);
    const ok = await App.ui.confirm({ title: 'Tandai settlement dibayar?',
      message: `Payout <b>${U.rp(x.net)}</b> ke vendor <b>${v ? U.esc(v.name) : ''}</b> (komisi marketplace ${U.rp(x.commission)} sudah dipotong). Pastikan transfer payout telah dilakukan.`,
      okLabel: '💸 Ya, sudah dibayar' });
    if (!ok) return;
    x.status = 'paid';
    x.paidAt = new Date().toISOString();
    if (v && v.userId) App.auth.notify(v.userId, 'Settlement dibayar 💸', `Payout ${U.rp(x.net)} untuk periode ${x.periodDays} hari telah dibayarkan.`, '💰');
    App.auth.audit('settlement_paid', `${v ? v.name : x.vendorId}: ${U.rp(x.net)} (komisi ${U.rp(x.commission)})`);
    App.db.save();
    App.ui.toast('Settlement ditandai dibayar ✅');
    App.router.render();
  }

  /* hapus settlement yang masih draft (yang sudah dibayar tersimpan sebagai riwayat) */
  async function delDraft(id){
    const s = App.db.state;
    const x = s.settlements.find(z => z.id === id);
    if (!x) return;
    if (x.status !== 'draft') return App.ui.toast('Settlement yang sudah dibayar tidak dapat dihapus.', 'err');
    const v = vendorOf(x.vendorId);
    const ok = await App.ui.confirm({ title: 'Hapus draft settlement?', danger: true,
      message: `Draft settlement <b>${v ? U.esc(v.name) : x.vendorId}</b> — net <b>${U.rp(x.net)}</b> (periode ${x.periodDays} hari) akan dihapus?`,
      okLabel: 'Ya, hapus' });
    if (!ok) return;
    s.settlements = s.settlements.filter(z => z.id !== id);
    App.auth.audit('settlement_delete', `Draft settlement dihapus: ${v ? v.name : x.vendorId} (${U.rp(x.net)})`);
    App.db.save();
    App.ui.toast('Draft settlement dihapus.', 'warn');
    App.router.render();
  }

  function exportCsv(){
    const s = App.db.state;
    const rows = [['Periode (hari)', 'Vendor', 'Dari', 'Sampai', 'Gross', 'Retur', 'Komisi', 'Net', 'Status', 'Dibayar Pada']];
    for (const x of s.settlements){
      const v = vendorOf(x.vendorId);
      rows.push([x.periodDays, v ? v.name : x.vendorId, x.from, x.to, x.gross, x.refund, x.commission, x.net, x.status, x.paidAt || '']);
    }
    U.downloadFile('settlement-and-mkt-001.csv', U.toCsv(rows), 'text/csv;charset=utf-8');
    App.auth.audit('export', 'Ekspor CSV settlement');
    App.ui.toast('CSV settlement diunduh.');
  }

  return {
    render(){ return App.admin.layout.shell(content(), isVendor() ? 'Settlement Saya' : 'Settlement & Komisi'); },
    after(){
      const el = document.getElementById('st-sel');
      if (el) el.addEventListener('change', e => { period = parseInt(e.target.value, 10); App.router.render(); });
    },
    generate, markPaid, delDraft, exportCsv, compute
  };
})();
App.adminSettlement = App.views.adminSettlement;
