/* admin/pos.js — Kasir POS: penjualan tunai langsung di toko (§16 master prompt).
   Stok terintegrasi dengan toko online (satu sumber stok — anti overselling). */
App.views.adminPos = (function(){
  const U = App.util;
  let cart = [];          /* [{productId, qty}] */
  let query = '';
  let payMethod = 'tunai';

  function products(){
    return App.db.state.products.filter(p => p.active && (p.name + ' ' + p.sku).toLowerCase().includes(query.toLowerCase()));
  }
  function totals(){
    let sub = 0, n = 0;
    for (const c of cart){
      const p = App.db.state.products.find(x => x.id === c.productId);
      if (!p) continue;
      sub += (p.promoPrice || p.price) * c.qty; n += c.qty;
    }
    return { sub, n };
  }
  function shiftStats(){
    const s = App.db.state;
    const today = U.dkey(new Date());
    const posOrders = s.orders.filter(o => o.source === 'pos' && U.dkey(o.createdAt) === today);
    return { count: posOrders.length, total: posOrders.reduce((t, o) => t + o.total, 0) };
  }

  function content(){
    const s = App.db.state;
    const t = totals();
    const sh = shiftStats();
    const cash = document.getElementById('pos-cash') ? parseInt(document.getElementById('pos-cash').value, 10) || 0 : 0;
    const kembali = payMethod === 'tunai' ? cash - t.sub : 0;
    return `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap">
      <h1 style="font-size:20px">Kasir POS</h1>
      <div class="small muted">Shift hari ini: <b>${sh.count}</b> transaksi • <b>${U.rp(sh.total)}</b></div>
    </div>
    <div class="pos-layout">
      <div>
        <div class="field"><input class="input" id="pos-q" placeholder="Cari / scan nama produk atau SKU…" value="${U.esc(query)}"></div>
        <div class="pos-grid" id="pos-grid">
          ${products().slice(0, 24).map(p => `
            <button class="pos-card" onclick="App.adminPos.add('${p.id}')" ${p.stock <= 0 ? 'disabled style="opacity:.4"' : ''}>
              ${p.imageUrl
                ? `<img src="${p.imageUrl}" alt="${U.esc(p.name)}" style="width:100%;height:88px;object-fit:cover;border-radius:8px;display:block">`
                : `<div style="font-size:30px">${p.emoji}</div>`}
              <div class="small" style="font-weight:600;margin-top:4px;line-height:1.25">${U.esc(p.name)}</div>
              <div class="pc-qty">${U.rp(p.promoPrice || p.price)} / ${U.esc(p.unit)}</div>
              <div class="pc-qty">${p.stock <= 0 ? '<b style="color:var(--danger)">SOLD OUT</b>' : 'stok ' + p.stock}</div>
            </button>`).join('') || '<p class="muted small">Tidak ada produk cocok.</p>'}
        </div>
      </div>
      <div class="panel" style="position:sticky;top:74px">
        <h3 style="font-size:15px;margin-bottom:10px">🧾 Transaksi</h3>
        ${cart.length ? cart.map(c => {
          const p = s.products.find(x => x.id === c.productId);
          const up = p.promoPrice || p.price;
          return `<div class="pos-cart-item">
            <div style="flex:1;min-width:0">
              <div class="small" style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${p.emoji} ${U.esc(p.name)}</div>
              <div class="tiny muted">${U.rp(up)} × ${c.qty} = <b>${U.rp(up * c.qty)}</b></div>
            </div>
            ${App.ui.stepper('pos-' + p.id, c.qty, { min: 0 })}
            <button class="btn btn-ghost btn-sm" onclick="App.adminPos.remove('${p.id}')" title="Hapus">${U.icon('trash')}</button>
          </div>`; }).join('') : '<p class="muted small center" style="padding:14px 0">Klik produk untuk menambah.</p>'}
        <div class="sum-row tot" style="margin-top:10px"><span>Total (${t.n} item)</span><span>${U.rp(t.sub)}</span></div>
        <div class="field mt16"><label>Metode pembayaran</label>
          <select class="input" id="pos-method" onchange="App.adminPos.setMethod(this.value)">
            <option value="tunai" ${payMethod === 'tunai' ? 'selected' : ''}>💵 Tunai</option>
            <option value="transfer" ${payMethod === 'transfer' ? 'selected' : ''}>🏦 Transfer / QRIS</option>
          </select></div>
        ${payMethod === 'tunai' ? `
        <div class="field"><label>Uang diterima (Rp)</label>
          <input class="input" type="number" id="pos-cash" min="0" value="${cash || ''}" placeholder="0" oninput="App.adminPos.cashInput(this.value)"></div>
        <div class="sum-row"><span>Kembalian</span><b id="pos-change" style="color:${kembali < 0 ? 'var(--danger)' : 'var(--ok)'}">${U.rp(Math.max(kembali, 0))}${kembali < 0 ? ' (kurang ' + U.rp(-kembali) + ')' : ''}</b></div>` : ''}
        <button class="btn btn-primary btn-block mt16" id="pos-done" onclick="App.adminPos.complete()">✅ Bayar &amp; Selesaikan</button>
        <button class="btn btn-ghost btn-block mt8" onclick="App.adminPos.clearAll()">Kosongkan Transaksi</button>
        <p class="tiny muted mt8">Stok langsung terpotong & tercatat di mutasi — terintegrasi dengan toko online (anti-overselling).</p>
      </div>
    </div>`;
  }

  function add(productId){
    const p = App.db.state.products.find(x => x.id === productId);
    if (!p || !p.active) return;
    const cur = cart.find(c => c.productId === productId);
    const qty = (cur ? cur.qty : 0) + 1;
    if (p.stock < qty){ App.ui.toast(`Stok ${p.name} tersisa ${p.stock}.`, 'warn'); return; }
    if (cur) cur.qty = qty; else cart.push({ productId, qty });
    App.router.render();
  }
  function setQty(productId, qty){
    const p = App.db.state.products.find(x => x.id === productId);
    const c = cart.find(x => x.productId === productId);
    if (!c || !p) return;
    if (qty <= 0) return remove(productId);
    if (qty > p.stock){ App.ui.toast(`Maksimal stok ${p.stock}.`, 'warn'); qty = p.stock; }
    c.qty = qty;
    App.router.render();
  }
  function remove(productId){ cart = cart.filter(c => c.productId !== productId); App.router.render(); }
  function clearAll(){ cart = []; App.router.render(); }
  function setMethod(m){ payMethod = m; App.router.render(); }
  function cashInput(v){
    const t = totals();
    const k = (parseInt(v, 10) || 0) - t.sub;
    const el = document.getElementById('pos-change');
    if (el){ el.textContent = U.rp(Math.max(k, 0)) + (k < 0 ? ' (kurang ' + U.rp(-k) + ')' : ''); el.style.color = k < 0 ? 'var(--danger)' : 'var(--ok)'; }
  }

  function complete(){
    const t = totals();
    if (!cart.length) return App.ui.toast('Belum ada produk di transaksi.', 'err');
    const cash = payMethod === 'tunai' ? (parseInt((document.getElementById('pos-cash') || {}).value, 10) || 0) : null;
    if (payMethod === 'tunai' && cash < t.sub) return App.ui.toast('Uang diterima kurang dari total.', 'err');
    const res = App.orders.createPosSale(cart.map(c => ({ productId: c.productId, qty: c.qty })), payMethod);
    if (!res.ok) return App.ui.toast(res.msg, 'err');
    const change = payMethod === 'tunai' ? cash - t.sub : 0;
    cart = [];
    App.ui.open('Penjualan Selesai 💰', `
      <div class="success-ico">🧾</div>
      <h3 class="center mt16" style="font-size:17px">${res.orderNo}</h3>
      <p class="center muted small">Total <b style="color:var(--text)">${U.rp(res.total)}</b> • ${payMethod === 'tunai' ? 'Tunai' : 'Transfer/QRIS'}</p>
      ${payMethod === 'tunai' ? `<p class="center small">Kembalian: <b>${U.rp(change)}</b></p>` : ''}
      <p class="tiny muted center mt8">Stok terpotong & tercatat di mutasi. Struk dapat dicetak.</p>`,
      `<button class="btn btn-ghost" onclick="App.ui.close();App.router.render()">Tutup</button>
       <button class="btn btn-primary" onclick="App.adminOrders.printInvoice('${res.orderNo}')">${U.icon('print')} Cetak Struk</button>`);
    App.router.render();
  }

  return {
    render(){ return App.admin.layout.shell(content(), 'Kasir POS'); },
    after(r){
      const el = document.getElementById('pos-q');
      el.addEventListener('input', U.debounce(() => {
        query = el.value;
        App.router.render();
        const q2 = document.getElementById('pos-q');
        if (q2){ q2.focus(); q2.setSelectionRange(q2.value.length, q2.value.length); }
      }, 300));
      window.App._qtyHandlers = window.App._qtyHandlers || {};
      cart.forEach(c => {
        App._qtyHandlers['pos-' + c.productId] = dir => setQty(c.productId, c.qty + dir);
      });
    },
    add, setQty, remove, clearAll, setMethod, cashInput, complete
  };
})();
App.adminPos = App.views.adminPos;
