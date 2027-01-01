/* admin/reports.js — laporan penjualan per periode + produk terlaris + ekspor */
App.views.adminReports = (function(){
  const U = App.util;
  let period = 7; /* hari */
  function content(){
    const s = App.db.state;
    const from = new Date(Date.now() - period * 864e5);
    const orders = s.orders.filter(o => o.status !== 'dibatalkan' && new Date(o.createdAt) >= from);
    const canceled = s.orders.filter(o => o.status === 'dibatalkan' && new Date(o.createdAt) >= from);
    const revenue = orders.reduce((t, o) => t + o.total, 0);
    /* COGS memakai konsumsi FISIK (berat aktual) via itemCharge — v0.12.0 */
    const cogs = orders.reduce((t, o) => t + o.items.reduce((x, i) => x + App.orders.itemCharge(i).cost * App.orders.itemCharge(i).qty, 0), 0);
    const gross = revenue - cogs;
    /* produk terlaris pada periode */
    const agg = {};
    for (const o of orders) for (const i of o.items){
      const ch = App.orders.itemCharge(i);
      agg[i.productId] = agg[i.productId] || { name: i.name, emoji: i.emoji, imageUrl: i.imageUrl || null, unit: i.unit, qty: 0, rev: 0 };
      agg[i.productId].qty += ch.qty; agg[i.productId].rev += ch.subtotal;
    }
    const top = Object.values(agg).sort((a, b) => b.qty - a.qty).slice(0, 10);
    /* per hari */
    const days = {};
    for (const o of orders){ const k = U.dkey(o.createdAt); days[k] = days[k] || { n: 0, v: 0 }; days[k].n++; days[k].v += o.total; }
    const dayRows = Object.entries(days).sort((a, b) => a[0].localeCompare(b[0]));
    return `
    <h1 style="font-size:20px;margin-bottom:14px">Laporan Penjualan</h1>
    <div class="tbl-tools">
      <select class="input" id="rep-sel">
        ${[[7,'7 hari terakhir'],[30,'30 hari terakhir'],[90,'90 hari terakhir'],[365,'Semua (1 tahun)']].map(o =>
          `<option value="${o[0]}" ${period === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}
      </select>
      <span class="spacer"></span>
      <button class="btn btn-primary btn-sm" onclick="App.adminReports.exportCsv()">${U.icon('dl')} Ekspor CSV</button>
      <button class="btn btn-ghost btn-sm" onclick="window.print()">${U.icon('print')} Cetak</button>
    </div>
    <div class="kpi-grid" style="margin-bottom:16px">
      <div class="kpi"><span class="k-label">Pendapatan (periode)</span><span class="k-value">${U.rp(revenue)}</span><span class="k-sub">${orders.length} pesanan • ${canceled.length} batal</span></div>
      <div class="kpi"><span class="k-label">AOV</span><span class="k-value">${U.rp(orders.length ? Math.round(revenue / orders.length) : 0)}</span></div>
      <div class="kpi"><span class="k-label">Laba kotor (est.)</span><span class="k-value">${U.rp(gross)}</span><span class="k-sub">margin ${revenue ? (gross / revenue * 100).toFixed(1) : 0}%</span></div>
      <div class="kpi"><span class="k-label">Tingkat pembatalan</span><span class="k-value">${(orders.length + canceled.length) ? (canceled.length / (orders.length + canceled.length) * 100).toFixed(1) : 0}%</span></div>
    </div>
    <div class="dash-grid">
      <div class="card chart-panel">
        <div class="chart-head"><h3>Penjualan per Hari</h3><span>${dayRows.length} hari bertransaksi</span></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th class="num">Pesanan</th><th class="num">Pendapatan</th></tr></thead>
        <tbody>${dayRows.map(([k, d]) => `<tr><td>${U.dtDate(k + 'T00:00:00')}</td><td class="num">${d.n}</td><td class="num"><b>${U.rp(d.v)}</b></td></tr>`).join('') || '<tr><td colspan="3" class="center muted" style="padding:20px">Tidak ada transaksi pada periode ini.</td></tr>'}</tbody></table></div>
      </div>
      <div class="card chart-panel">
        <div class="chart-head"><h3>Produk Terlaris</h3></div>
        ${top.map((t, i) => `<div class="low-item"><span class="li-art cgrad-2">${t.imageUrl ? `<img src="${t.imageUrl}" alt="">` : t.emoji}</span>
          <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${i + 1}. ${U.esc(t.name)}</span>
          <span class="badge b-green">${t.qty} ${U.esc(t.unit)}</span>
          <b class="num" style="min-width:76px;text-align:right">${U.rp(t.rev)}</b></div>`).join('') || '<p class="muted small">Belum ada penjualan.</p>'}
      </div>
    </div>
    <p class="tiny muted mt8">Semua angka dihitung dari data transaksi tersimpan. Laporan pembelian/kas/laba-rugi lengkap: pengembangan berikutnya (lihat docs/13-roadmap).</p>`;
  }
  function exportCsv(){
    const s = App.db.state;
    const from = new Date(Date.now() - period * 864e5);
    const orders = s.orders.filter(o => o.status !== 'dibatalkan' && new Date(o.createdAt) >= from);
    const rows = [['No Pesanan','Tanggal','Pelanggan','Status','Metode','Subtotal','Diskon','Ongkir','Total','Laba Kotor']];
    for (const o of orders){
      const cogs = o.items.reduce((t, i) => { const ch = App.orders.itemCharge(i); return t + ch.cost * ch.qty; }, 0);
      rows.push([o.orderNo, o.createdAt, o.customerName, App.cfg.statusView(o.deliveryMethod, o.status).label, o.paymentMethod,
        o.subtotal, o.discountTotal, o.deliveryFee, o.total, o.subtotal - cogs]);
    }
    U.downloadFile(`laporan-penjualan-${period}h.csv`, U.toCsv(rows), 'text/csv;charset=utf-8');
    App.auth.audit('export', `Ekspor laporan penjualan (${period} hari)`);
    App.ui.toast('Laporan diunduh ✅');
  }
  return {
    render(){ return App.admin.layout.shell(content(), 'Laporan'); },
    after(){
      document.getElementById('rep-sel').addEventListener('change', e => { period = parseInt(e.target.value, 10); App.router.render(); });
    },
    exportCsv
  };
})();
App.adminReports = App.views.adminReports;
