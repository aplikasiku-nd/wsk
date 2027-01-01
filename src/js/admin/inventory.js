/* admin/inventory.js — stok, penyesuaian, mutasi, peringatan */
App.views.adminInventory = (function(){
  const U = App.util;
  let tab = 'stok', q = '';
  function content(){
    const s = App.db.state;
    const prods = s.products.filter(p => (p.name + p.sku).toLowerCase().includes(q.toLowerCase()));
    const low = prods.filter(p => p.active && p.stock <= p.minStock && p.stock > 0);
    const out = prods.filter(p => p.active && p.stock <= 0);
    if (tab === 'mutasi'){
      const movs = s.movements.slice(0, 40);
      return `
      <h1 style="font-size:20px;margin-bottom:14px">Inventori — Mutasi Stok</h1>
      <div class="tbl-tools"><input class="input" id="inv-q" placeholder="Cari produk…" value="${U.esc(q)}"></div>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>Waktu</th><th>Produk</th><th class="num">Δ</th><th>Tipe</th><th>Ref</th><th>Petugas</th><th>Catatan</th></tr></thead>
        <tbody>${movs.map(m => { const p = s.products.find(x => x.id === m.productId);
          const typeLabel = { in: 'stok masuk', out: 'stok keluar', adjust: 'penyesuaian', order: 'penjualan', return: 'retur', purchase: 'pembelian', transfer: 'transfer lokasi' }[m.type] || m.type;
          return `<tr><td class="small">${U.dt(m.at)}</td><td>${p ? p.emoji + ' ' + U.esc(p.name) : m.productId}</td>
          <td class="num"><b style="color:${m.delta >= 0 ? 'var(--ok)' : 'var(--danger)'}">${m.delta >= 0 ? '+' : ''}${m.delta}</b></td>
          <td><span class="badge ${m.type === 'out' || m.type === 'order' ? 'b-red' : m.type === 'transfer' ? 'b-gray' : 'b-green'}">${typeLabel}</span></td>
          <td class="small">${U.esc(m.ref || '')}</td><td class="small">${U.esc(m.by)}</td><td class="small muted">${U.esc(m.note)}</td></tr>`; }).join('')}
        </tbody></table></div>
      <p class="tiny muted mt8">Menampilkan 40 mutasi terbaru. FIFO/FEFO otomatis pada saat gudang multi-lokasi terintegrasi (pengembangan berikutnya).</p>`;
    }
    return `
    <div style="display:flex;justify-content:space-between;gap:10px;margin-bottom:14px;flex-wrap:wrap;align-items:center">
      <h1 style="font-size:20px">Inventori</h1>
      <div style="display:flex;gap:8px">
        <button class="btn btn-ghost btn-sm" onclick="App.adminInventory.exportCsv()">${U.icon('dl')} CSV</button>
      </div>
    </div>
    <div class="kpi-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:16px">
      <div class="kpi"><span class="k-label">Nilai persediaan (modal)</span><span class="k-value">${U.rp(s.products.reduce((t, p) => t + p.costPrice * p.stock, 0))}</span></div>
      <div class="kpi"><span class="k-label">Total unit stok</span><span class="k-value">${s.products.reduce((t, p) => t + p.stock, 0)}</span></div>
      <div class="kpi"><span class="k-label">⚠️ Stok menipis</span><span class="k-value" style="color:${low.length ? 'var(--warn)' : 'var(--ok)'}">${low.length}</span></div>
      <div class="kpi"><span class="k-label">❌ Stok habis</span><span class="k-value" style="color:${out.length ? 'var(--danger)' : 'var(--ok)'}">${out.length}</span></div>
    </div>
    <div class="set-tabs">
      <button class="chip ${tab === 'stok' ? 'active' : ''}" onclick="App.adminInventory.setTab('stok')">📦 Stok Produk</button>
      <button class="chip ${tab === 'mutasi' ? 'active' : ''}" onclick="App.adminInventory.setTab('mutasi')">🔄 Mutasi Stok</button>
    </div>
    <div class="tbl-tools"><input class="input" id="inv-q" placeholder="Cari produk…" value="${U.esc(q)}"></div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Produk</th><th class="num">Stok</th><th class="num">Min</th><th>Status</th><th>Kedaluwarsa</th><th>Aksi</th></tr></thead>
      <tbody>
      ${prods.map(p => { const st = p.stock <= 0 ? 'habis' : p.stock <= p.minStock ? 'menipis' : 'aman';
        return `<tr style="${p.active ? '' : 'opacity:.5'}">
        <td><span style="font-size:20px">${p.emoji}</span> <b>${U.esc(p.name)}</b> <span class="tiny muted">${U.esc(p.unit)}</span></td>
        <td class="num"><b>${p.stock}</b></td><td class="num">${p.minStock}</td>
        <td><span class="badge ${st === 'habis' ? 'b-red' : st === 'menipis' ? 'b-amber' : 'b-green'}">${st}</span></td>
        <td class="small">${p.expiryDate ? U.dtShort(p.expiryDate) : '—'}</td>
        <td><div style="display:flex;gap:5px">
          <button class="btn btn-outline btn-sm" onclick="App.adminInventory.adjust('${p.id}',1)">+ Stok Masuk</button>
          <button class="btn btn-ghost btn-sm" onclick="App.adminInventory.adjust('${p.id}',-1)">− Stok Keluar</button>
        </div></td></tr>`; }).join('')}
      </tbody></table></div>`;
  }
  function adjust(id, dir){
    const p = App.db.state.products.find(x => x.id === id);
    App.ui.open(`${dir > 0 ? '➕' : '➖'} ${U.esc(p.name)}`, `
      <div class="field"><label>Jumlah (${U.esc(p.unit)}) <span class="req">*</span></label>
        <input class="input" type="number" id="adj-qty" min="1" value="1"></div>
      <div class="field"><label>Alasan / catatan</label>
        <select class="input" id="adj-reason">
          ${(dir > 0 ? ['Pembelian dari supplier', 'Retur pelanggan', 'Koreksi stock opname', 'Lainnya']
                    : ['Penjualan manual', 'Barang rusak/busuk', 'Susut berat', 'Koreksi stock opname', 'Lainnya'])
            .map(r => `<option>${r}</option>`).join('')}</select></div>
      <div class="field"><label>Catatan tambahan</label><input class="input" id="adj-note" placeholder="opsional"></div>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn ${dir > 0 ? 'btn-primary' : 'btn-danger'}" onclick="App.adminInventory.doAdjust('${p.id}',${dir})">${dir > 0 ? 'Catat Stok Masuk' : 'Catat Stok Keluar'}</button>`);
  }
  function doAdjust(id, dir){
    const s = App.db.state;
    const p = s.products.find(x => x.id === id);
    const qty = parseInt(document.getElementById('adj-qty').value, 10);
    const reason = document.getElementById('adj-reason').value;
    const note = document.getElementById('adj-note').value.trim();
    if (!qty || qty < 1) return App.ui.toast('Jumlah tidak valid.', 'err');
    const delta = qty * dir;
    if (p.stock + delta < 0) return App.ui.toast('Stok tidak boleh negatif.', 'err');
    p.stock += delta;
    s.movements.unshift({ id: U.uid(), productId: p.id, delta, type: dir > 0 ? 'in' : 'adjust', ref: 'ADJ',
      note: reason + (note ? ' — ' + note : ''), by: App.auth.user().name, at: new Date().toISOString() });
    App.auth.audit('stock_adjust', `${p.name} ${delta >= 0 ? '+' : ''}${delta} (${reason})`);
    App.db.save();
    App.ui.close();
    App.ui.toast(`Stok ${p.name} → ${p.stock} ${p.unit}`);
    App.router.render();
  }
  function exportCsv(){
    const s = App.db.state;
    const rows = [['SKU','Produk','Satuan','Stok','Min','Status','Nilai Modal','Kedaluwarsa']];
    for (const p of s.products) rows.push([p.sku, p.name, p.unit, p.stock, p.minStock,
      p.stock <= 0 ? 'habis' : p.stock <= p.minStock ? 'menipis' : 'aman', p.costPrice * p.stock, p.expiryDate || '']);
    U.downloadFile('inventori-and-mkt-001.csv', U.toCsv(rows), 'text/csv;charset=utf-8');
    App.auth.audit('export', 'Ekspor CSV inventori');
  }
  return {
    render(){ return App.admin.layout.shell(content(), 'Inventori'); },
    after(){
      const el = document.getElementById('inv-q');
      el.addEventListener('input', U.debounce(() => { q = el.value; App.router.render(); }, 350));
    },
    setTab(t){ tab = t; App.router.render(); }, adjust, doAdjust, exportCsv
  };
})();
App.adminInventory = App.views.adminInventory;
