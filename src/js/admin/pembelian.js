/* admin/pembelian.js — 🚚 Pembelian & Supplier (v0.15.0, roadmap Phase 3 ✅)
   Sisi PEMBELIAN toko (beda dari Vendor = sisi penjualan/mitra):
   - 📋 PEMBELIAN (Purchase Order): buat PO ke supplier (produk + qty +
     harga beli satuan) → ⚡ Terima barang (stok masuk + mutasi 'purchase',
     opsional perbarui harga pokok produk) → 💳 Tandai Lunas (kas keluar
     otomatis ke Buku Kas, kategori Pembelian Dagang — non-P&L, F-16).
   - 🏭 SUPPLIER: CRUD + tautan WhatsApp untuk pesan ke supplier.
   - 💳 UTANG: PO diterima belum dibayar → daftar hutang + Tandai Lunas.
   Histori harga belanja: form PO menampilkan "terakhir dibeli Rp X dari
   <supplier>" per produk. */
App.views.adminPembelian = (function(){
  const U = App.util;
  let tab = 'po';            /* 'po' | 'supplier' | 'utang' */
  let poItems = [];          /* item pada form PO aktif: [{productId, qty, unitCost}] */

  const sups = () => (App.db.state.suppliers || []).filter(x => x.active !== false);
  const supById = id => (App.db.state.suppliers || []).find(x => x.id === id);
  const POs = () => App.db.state.purchases || [];
  function nextPoNo(){
    const dstr = new Date().toISOString().slice(0, 10).replace(/-/g, '').slice(2);
    const today = POs().filter(x => x.poNo.startsWith('PO-' + dstr)).length + 1;
    return `PO-${dstr}-${String(today).padStart(3, '0')}`;
  }
  /* histori harga belanja per produk (dari PO diterima) */
  function lastCost(productId){
    let best = null;
    for (const po of POs()){
      if (po.status !== 'diterima') continue;
      for (const it of po.items){
        if (it.productId === productId && (!best || po.receivedAt > best.receivedAt))
          best = { unitCost: it.unitCost, supplierId: po.supplierId, receivedAt: po.receivedAt, poNo: po.poNo };
      }
    }
    return best;
  }

  function content(){
    const s = App.db.state;
    const pos = [...POs()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const debts = pos.filter(p => p.status === 'diterima' && !p.paid);
    const debtTotal = debts.reduce((t, p) => t + p.total, 0);
    const kpi = (l, v, sub) => `<div class="kpi"><span class="k-label">${l}</span><span class="k-value">${v}</span><span class="k-sub">${sub || ''}</span></div>`;
    return `
    <h1 style="font-size:20px;margin-bottom:6px">Pembelian &amp; Supplier 🚚</h1>
    <p class="small muted" style="margin-bottom:14px">Belanja stok ke supplier: buat pesanan pembelian (PO) → terima barang (stok masuk otomatis) → tandai lunas (tercatat kas keluar di Buku Kas). Utang = PO diterima belum dibayar.</p>
    <div class="cat-scroll" style="margin-bottom:10px">
      <button class="chip ${tab === 'po' ? 'active' : ''}" onclick="App.adminPembelian.setTab('po')">📋 Pembelian (${pos.length})</button>
      <button class="chip ${tab === 'supplier' ? 'active' : ''}" onclick="App.adminPembelian.setTab('supplier')">🏭 Supplier (${sups().length})</button>
      <button class="chip ${tab === 'utang' ? 'active' : ''}" onclick="App.adminPembelian.setTab('utang')">💳 Utang${debts.length ? ` (${debts.length} — ${U.rp(debtTotal)})` : ''}</button>
    </div>
    <div class="kpi-grid" style="margin-bottom:16px">
      ${kpi('Total Pembelian Diterima', U.rp(pos.filter(p => p.status === 'diterima').reduce((t, p) => t + p.total, 0)), pos.filter(p => p.status === 'diterima').length + ' PO diterima')}
      ${kpi('Utang Supplier', U.rp(debtTotal), debts.length + ' PO belum dibayar')}
      ${kpi('PO Draft', pos.filter(p => p.status === 'draft').length, 'menunggu diterima')}
      ${kpi('Supplier Aktif', sups().length, (s.suppliers || []).length + ' terdaftar')}
    </div>
    ${tab === 'po' ? poTable(pos) : tab === 'supplier' ? supTable() : utangTable(debts, debtTotal)}
    `;
  }

  /* ---------- tab pembelian ---------- */
  function poTable(pos){
    return `
    <div class="tbl-tools">
      <span class="small muted">Purchase Order — histori harga belanja tersimpan per produk</span>
      <span class="spacer"></span>
      <button class="btn btn-ghost btn-sm" onclick="App.adminPembelian.exportPo()">${U.icon('dl')} Ekspor CSV</button>
      <button class="btn btn-primary" onclick="App.adminPembelian.poForm()">+ Buat PO</button>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>No. PO</th><th>Supplier</th><th>Item</th><th class="num">Total</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>
      ${pos.map(p => { const sp = supById(p.supplierId);
        return `<tr ${p.status === 'draft' ? 'style="opacity:.85"' : ''}>
          <td><b>${p.poNo}</b><br><span class="tiny muted">${U.dtShort(p.createdAt)}</span></td>
          <td class="small">${sp ? U.esc(sp.name) : '❓'}</td>
          <td class="small">${p.items.map(i => `${i.emoji} ${U.esc(i.name)} ×${i.qty}`).slice(0, 2).join('<br>')}${p.items.length > 2 ? `<br><span class="tiny muted">+${p.items.length - 2} lainnya</span>` : ''}</td>
          <td class="num"><b>${U.rp(p.total)}</b></td>
          <td>${p.status === 'draft'
            ? '<span class="badge b-amber">📝 Draft</span>'
            : `<span class="badge b-green">✅ Diterima</span> ${p.paid ? '<span class="badge b-gray">lunas</span>' : '<span class="badge b-red">💳 hutang</span>'}`}
          </td>
          <td><div style="display:flex;gap:4px;flex-wrap:wrap">
            ${p.status === 'draft' ? `<button class="btn btn-outline btn-sm" onclick="App.adminPembelian.receiveModal('${p.id}')">⚡ Terima</button>
              <button class="btn btn-ghost btn-sm" title="Hapus draft" onclick="App.adminPembelian.poDel('${p.id}')">${U.icon('trash')}</button>` : ''}
            ${p.status === 'diterima' && !p.paid ? `<button class="btn btn-outline btn-sm" onclick="App.adminPembelian.doPay('${p.id}')">💳 Tandai Lunas</button>` : ''}
            ${p.status === 'draft' ? `<button class="btn btn-ghost btn-sm" title="Edit draft" onclick="App.adminPembelian.poForm('${p.id}')">${U.icon('edit')}</button>` : ''}
          </div></td>
        </tr>`;
      }).join('') || '<tr><td colspan="6" class="center muted" style="padding:24px">Belum ada pembelian — buat PO pertama Anda.</td></tr>'}
      </tbody></table></div>
    <p class="tiny muted mt8">⚡ Terima → stok masuk + mutasi "pembelian". 💳 Tandai Lunas → kas keluar otomatis di <a href="#/admin/keuangan">Buku Kas</a> (kategori Pembelian Dagang). Harga pokok produk bisa diperbarui otomatis dari harga beli terbaru.</p>`;
  }

  /* ---------- tab supplier ---------- */
  function supTable(){
    const s = App.db.state;
    return `
    <div class="tbl-tools">
      <span class="small muted">Sumber belanja stok toko — beda dari mitra penjualan (Vendor)</span>
      <span class="spacer"></span>
      <button class="btn btn-primary" onclick="App.adminPembelian.supForm()">+ Tambah Supplier</button>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Supplier</th><th>Kontak</th><th>PO</th><th>Catatan</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>
      ${(s.suppliers || []).map(sp => {
        const n = POs().filter(p => p.supplierId === sp.id).length;
        return `<tr ${sp.active === false ? 'style="opacity:.55"' : ''}>
          <td><b>${U.esc(sp.name)}</b><br><span class="tiny muted">${U.esc(sp.address || '—')}</span></td>
          <td class="small">${sp.phone ? `<a href="${U.waLink(App.wa.canon(sp.phone), 'Halo ' + sp.name + ', kami ingin memesan barang ya 🙏')}" target="_blank" rel="noopener">${U.waIcon()} ${U.esc(sp.phone)}</a>` : '—'}</td>
          <td class="num">${n}</td>
          <td class="small muted">${U.esc(sp.note || '—')}</td>
          <td>${sp.active === false ? '<span class="badge b-gray">Nonaktif</span>' : '<span class="badge b-green">Aktif</span>'}</td>
          <td><div style="display:flex;gap:4px">
            <button class="btn btn-ghost btn-sm" title="Edit" onclick="App.adminPembelian.supForm('${sp.id}')">${U.icon('edit')}</button>
            <button class="btn btn-ghost btn-sm" title="${sp.active === false ? 'Aktifkan' : 'Nonaktifkan'}" onclick="App.adminPembelian.supToggle('${sp.id}')">${sp.active === false ? '▶' : '⏸'}</button>
            <button class="btn btn-ghost btn-sm" title="Hapus" onclick="App.adminPembelian.supDel('${sp.id}')">${U.icon('trash')}</button>
          </div></td>
        </tr>`;
      }).join('') || '<tr><td colspan="6" class="center muted" style="padding:24px">Belum ada supplier.</td></tr>'}
      </tbody></table></div>`;
  }

  /* ---------- tab utang ---------- */
  function utangTable(debts, total){
    return `
    <div class="panel" style="padding:16px;margin-bottom:14px">
      <b class="small">Total utang supplier: ${U.rp(total)}</b>
      <span class="tiny muted"> — PO berstatus "Diterima" yang belum ditandai lunas. Menandai lunas otomatis mencatat kas keluar di Buku Kas (kategori 🛒 Pembelian Dagang — tidak mempengaruhi laba-rugi; biaya sudah terhitung lewat HPP).</span>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>No. PO</th><th>Supplier</th><th>Diterima</th><th class="num">Nilai</th><th>Aksi</th></tr></thead>
      <tbody>
      ${debts.map(p => { const sp = supById(p.supplierId);
        return `<tr>
          <td><b>${p.poNo}</b></td>
          <td class="small">${sp ? U.esc(sp.name) : '❓'}</td>
          <td class="small">${p.receivedAt ? U.dtShort(p.receivedAt) : '—'}</td>
          <td class="num"><b>${U.rp(p.total)}</b></td>
          <td><button class="btn btn-outline btn-sm" onclick="App.adminPembelian.doPay('${p.id}')">💳 Tandai Lunas</button></td>
        </tr>`;
      }).join('') || '<tr><td colspan="5" class="center muted" style="padding:24px">Tidak ada utang — semua pembelian sudah lunas 🎉</td></tr>'}
      </tbody></table></div>`;
  }

  /* ---------- form PO ---------- */
  function poForm(id){
    const s = App.db.state;
    const po = id ? POs().find(x => x.id === id) : null;
    if (po && po.status !== 'draft') return App.ui.toast('PO yang sudah diterima tidak bisa diubah.', 'err');
    poItems = po ? po.items.map(it => ({ ...it })) : [];
    if (!sups().length) return App.ui.toast('Tambahkan supplier dulu di tab Supplier.', 'err');
    App.ui.open(po ? 'Edit PO — ' + po.poNo : 'Buat Purchase Order', `
      <div class="field"><label>Supplier <span class="req">*</span></label>
        <select class="input" id="po-sup">${sups().map(sp => `<option value="${sp.id}" ${po && po.supplierId === sp.id ? 'selected' : ''}>${U.esc(sp.name)}${sp.note ? ' — ' + U.esc(sp.note) : ''}</option>`).join('')}</select></div>
      <div class="field"><label>Item pembelian <span class="req">*</span> — harga beli per ${'satuan'}</label>
        <div class="coupon-row">
          <select class="input" id="po-prod" style="flex:2" onchange="App.adminPembelian.prodPick()">
            ${s.products.map(p => `<option value="${p.id}">${U.esc(p.emoji)} ${U.esc(p.name)} — pokok ${U.rp(p.costPrice)}/${U.esc(p.unit)}</option>`).join('')}
          </select>
          <input class="input" type="number" id="po-qty" min="1" value="10" style="width:80px" title="Qty" oninput="App.adminPembelian.prodPick()">
          <input class="input" type="number" id="po-cost" min="1" value="${s.products[0] ? s.products[0].costPrice : ''}" style="width:110px" title="Harga beli per satuan" oninput="App.adminPembelian.renderPoItems()">
          <button class="btn btn-outline" type="button" onclick="App.adminPembelian.addItem()">+ Item</button>
        </div>
        <div class="hint" id="po-prod-hint"></div>
        <div id="po-items" class="mt8" style="margin-top:8px"></div>
      </div>
      <div class="field"><label>Catatan (opsional)</label>
        <input class="input" id="po-note" maxlength="120" value="${po ? U.esc(po.note || '') : ''}" placeholder="mis. kirim pagi, tunai"></div>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminPembelian.poSave('${id || ''}')">💾 Simpan PO</button>`, true);
    renderPoItems();
    prodPick();
  }
  function prodPick(){
    const pid = document.getElementById('po-prod').value;
    const p = App.db.state.products.find(x => x.id === pid);
    if (!p) return;
    const lc = lastCost(pid);
    document.getElementById('po-cost').value = p.costPrice;
    document.getElementById('po-prod-hint').innerHTML = lc
      ? `Terakhir dibeli: <b>${U.rp(lc.unitCost)}</b> dari ${U.esc((supById(lc.supplierId) || {}).name || '—')} (${U.dtShort(lc.receivedAt)}, ${lc.poNo}) — histori harga belanja.`
      : 'Belum ada histori pembelian untuk produk ini (harga pokok saat ini dipakai).';
  }
  function addItem(){
    const pid = document.getElementById('po-prod').value;
    const qty = Math.max(1, parseInt(document.getElementById('po-qty').value, 10) || 1);
    const cost = Math.max(1, Math.round(parseInt(document.getElementById('po-cost').value, 10) || 0));
    const cur = poItems.find(x => x.productId === pid);
    if (cur) cur.qty += qty;
    else poItems.push({ productId: pid, qty, unitCost: cost });
    renderPoItems();
  }
  function itemQty(i, d){ poItems[i].qty = Math.max(1, poItems[i].qty + d); renderPoItems(); }
  function itemCost(i, v){ poItems[i].unitCost = Math.max(1, Math.round(parseInt(v, 10) || 1)); renderPoItems(); }
  function itemDel(i){ poItems.splice(i, 1); renderPoItems(); }
  function renderPoItems(){
    const el = document.getElementById('po-items');
    if (!el) return;
    el.innerHTML = poItems.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Produk</th><th class="num">Qty</th><th class="num">Harga beli</th><th class="num">Subtotal</th><th></th></tr></thead><tbody>
      ${poItems.map((it, i) => { const p = App.db.state.products.find(x => x.id === it.productId); if (!p) return '';
        return `<tr><td class="small">${p.emoji} ${U.esc(p.name)} <span class="tiny muted">${U.esc(p.unit)}</span></td>
          <td class="num"><div class="qty-step" style="display:inline-flex">
            <button onclick="App.adminPembelian.itemQty(${i},-1)">−</button><span class="qv">${it.qty}</span><button onclick="App.adminPembelian.itemQty(${i},1)">+</button></div></td>
          <td class="num"><input class="input" type="number" min="1" value="${it.unitCost}" style="width:110px;text-align:right" oninput="App.adminPembelian.itemCost(${i}, this.value)"></td>
          <td class="num"><b>${U.rp(it.unitCost * it.qty)}</b></td>
          <td><button class="btn btn-ghost btn-sm" onclick="App.adminPembelian.itemDel(${i})">${U.icon('trash')}</button></td></tr>`;
      }).join('')}</tbody></table></div>
      <div class="sum-row tot" style="max-width:280px;margin-left:auto"><span>Total PO</span><b>${U.rp(poItems.reduce((t, i2) => t + i2.unitCost * i2.qty, 0))}</b></div>`
      : '<div class="tiny muted">Belum ada item — pilih produk, qty, harga beli, lalu tekan "+ Item".</div>';
  }
  function poSave(id){
    const s = App.db.state;
    if (!poItems.length) return App.ui.toast('Tambahkan minimal 1 item.', 'err');
    if (poItems.some(it => !s.products.some(p => p.id === it.productId))) return App.ui.toast('Ada item yang produknya tidak ditemukan.', 'err');
    const supplierId = document.getElementById('po-sup').value;
    const note = document.getElementById('po-note').value.trim();
    const items = poItems.map(it => { const p = s.products.find(x => x.id === it.productId);
      return { productId: it.productId, name: p.name, emoji: p.emoji, unit: p.unit, qty: it.qty, unitCost: it.unitCost }; });
    const total = items.reduce((t, i) => t + i.unitCost * i.qty, 0);
    const me = App.auth.user();
    if (id){
      const po = POs().find(x => x.id === id);
      Object.assign(po, { supplierId, items, total, note });
      App.auth.audit('po_update', `${po.poNo} diperbarui (${items.length} item, ${U.rp(total)})`);
    } else {
      const po = { id: U.uid(), poNo: nextPoNo(), supplierId, items, total, status: 'draft', paid: false, paidAt: null,
        note, createdAt: new Date().toISOString(), receivedAt: null };
      s.purchases.push(po);
      App.auth.audit('po_create', `${po.poNo} — ${U.rp(total)} ke ${(supById(supplierId) || {}).name}`);
    }
    App.db.save();
    App.ui.close();
    App.ui.toast('PO tersimpan 📋');
    App.router.render();
  }
  async function poDel(id){
    const po = POs().find(x => x.id === id);
    if (!po || po.status !== 'draft') return App.ui.toast('Hanya PO draft yang bisa dihapus.', 'err');
    const ok = await App.ui.confirm({ title: 'Hapus draft PO?', danger: true,
      message: `Draft <b>${po.poNo}</b> (${U.rp(po.total)}) akan dihapus. Barang belum diterima — stok tidak terpengaruh.`, okLabel: 'Ya, hapus' });
    if (!ok) return;
    App.db.state.purchases = POs().filter(x => x.id !== id);
    App.auth.audit('po_delete', `${po.poNo} (draft) dihapus`);
    App.db.save();
    App.ui.toast('Draft PO dihapus.', 'warn');
    App.router.render();
  }

  /* ---------- terima barang ---------- */
  function receiveModal(id){
    const po = POs().find(x => x.id === id);
    if (!po || po.status !== 'draft') return;
    App.ui.open('⚡ Terima Barang — ' + po.poNo, `
      <p class="small muted">Stok akan <b>bertambah</b> sesuai item PO + mutasi "pembelian" tercatat.</p>
      <div class="tbl-wrap"><table class="tbl"><tbody>
        ${po.items.map(i => `<tr><td class="small">${i.emoji} ${U.esc(i.name)}</td><td class="num">×${i.qty} ${U.esc(i.unit)}</td><td class="num">${U.rp(i.unitCost * i.qty)}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="sum-row tot"><span>Total</span><b>${U.rp(po.total)}</b></div>
      <label class="check" style="margin-top:10px"><input type="checkbox" id="po-updcost" checked> Perbarui <b>harga pokok produk</b> dari harga beli terbaru (biaya di laporan ikut akurat)</label>
      <label class="check" style="margin-top:6px"><input type="checkbox" id="po-autolunas"> Langsung <b>tandai lunas</b> (bayar tunai saat barang datang — kas keluar otomatis)</label>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminPembelian.doReceive('${id}')">✅ Barang Diterima</button>`);
  }
  function doReceive(id){
    const s = App.db.state;
    const po = POs().find(x => x.id === id);
    if (!po || po.status !== 'draft') return App.ui.toast('PO tidak tersedia / sudah diterima.', 'err');
    const updCost = document.getElementById('po-updcost').checked;
    const autoLunas = document.getElementById('po-autolunas').checked;
    const me = App.auth.user();
    const now = new Date().toISOString();
    for (const it of po.items){
      const p = s.products.find(x => x.id === it.productId);
      if (!p) continue;
      p.stock += it.qty;
      if (updCost && it.unitCost > 0) p.costPrice = it.unitCost;
      s.movements.unshift({ id: U.uid(), productId: p.id, delta: it.qty, type: 'purchase', ref: po.poNo,
        note: 'Pembelian dari ' + ((supById(po.supplierId) || {}).name || 'supplier'), by: me ? me.name : 'admin', at: now });
    }
    po.status = 'diterima';
    po.receivedAt = now;
    App.auth.audit('po_receive', `${po.poNo} diterima — stok +${po.items.reduce((t, i) => t + i.qty, 0)} item${updCost ? ', harga pokok diperbarui' : ''}`);
    if (autoLunas) payInternal(po, now);
    App.db.save();
    App.ui.close();
    App.ui.toast('✅ Barang diterima — stok bertambah' + (autoLunas ? ' & dicatat lunas' : ' (utang: ' + U.rp(po.total) + ')'));
    App.router.render();
  }
  /* ---------- pelunasan (kas keluar otomatis) ---------- */
  function payInternal(po, at){
    const s = App.db.state;
    if (!Array.isArray(s.cashflow)) s.cashflow = [];
    s.cashflow.unshift({ id: U.uid(), at: at || new Date().toISOString(), type: 'out', amount: po.total,
      category: 'belanja', auto: true, source: 'purchase', ref: po.poNo,
      note: `${po.poNo} — ${(supById(po.supplierId) || {}).name || 'supplier'}`, by: 'sistem' });
    po.paid = true;
    po.paidAt = at || new Date().toISOString();
    App.auth.audit('po_pay', `${po.poNo} ditandai lunas — kas keluar ${U.rp(po.total)}`);
  }
  async function doPay(id){
    const po = POs().find(x => x.id === id);
    if (!po || po.status !== 'diterima' || po.paid) return App.ui.toast('PO ini tidak menunggu pembayaran.', 'err');
    const ok = await App.ui.confirm({ title: 'Tandai lunas?',
      message: `Utang <b>${po.poNo}</b> sebesar <b>${U.rp(po.total)}</b> dicatat LUNAS — kas keluar otomatis di Buku Kas (kategori 🛒 Pembelian Dagang).`,
      okLabel: '✓ Ya, sudah dibayar' });
    if (!ok) return;
    payInternal(po);
    App.db.save();
    App.ui.toast('💳 PO ditandai lunas — kas keluar tercatat.');
    App.router.render();
  }

  /* ---------- CRUD supplier ---------- */
  function supForm(id){
    const sp = id ? supById(id) : null;
    App.ui.open(sp ? 'Edit Supplier' : 'Supplier Baru', `
      <div class="field"><label>Nama supplier / pasar <span class="req">*</span></label>
        <input class="input" id="sp-name" value="${U.esc(sp ? sp.name : '')}" placeholder="mis. Pasar Induk Kramat Jati"></div>
      <div class="frow">
        <div class="field"><label>No. WhatsApp</label>
          <input class="input" id="sp-phone" value="${U.esc(sp ? sp.phone || '' : '')}" placeholder="08xxxxxxxxxx"></div>
        <div class="field"><label>Alamat</label>
          <input class="input" id="sp-addr" value="${U.esc(sp ? sp.address || '' : '')}" placeholder="lokasi belanja"></div>
      </div>
      <div class="field"><label>Catatan (tempo, jam belanja, dsb.)</label>
        <input class="input" id="sp-note" maxlength="120" value="${U.esc(sp ? sp.note || '' : '')}"></div>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminPembelian.supSave('${id || ''}')">💾 Simpan</button>`);
  }
  function supSave(id){
    const s = App.db.state;
    const name = document.getElementById('sp-name').value.trim();
    if (name.length < 3) return App.ui.toast('Nama supplier minimal 3 karakter.', 'err');
    const v = { name, phone: document.getElementById('sp-phone').value.trim(), address: document.getElementById('sp-addr').value.trim(), note: document.getElementById('sp-note').value.trim() };
    if (id){
      Object.assign(supById(id), v);
      App.auth.audit('supplier_update', `Supplier diperbarui: ${name}`);
    } else {
      s.suppliers.push({ id: U.uid(), ...v, active: true });
      App.auth.audit('supplier_create', `Supplier baru: ${name}`);
    }
    App.db.save();
    App.ui.close();
    App.ui.toast('Supplier tersimpan 🏭');
    App.router.render();
  }
  function supToggle(id){
    const sp = supById(id);
    sp.active = sp.active === false;
    App.db.save();
    App.ui.toast(sp.active ? 'Supplier aktif.' : 'Supplier nonaktif.', 'warn');
    App.router.render();
  }
  async function supDel(id){
    const sp = supById(id);
    if (!sp) return;
    const used = POs().some(p => p.supplierId === id);
    if (used) return App.ui.toast('Supplier punya riwayat PO — nonaktifkan saja (riwayat pembelian tetap terjaga).', 'warn');
    const ok = await App.ui.confirm({ title: 'Hapus supplier?', danger: true,
      message: `Supplier <b>${U.esc(sp.name)}</b> akan dihapus (belum ada PO tercatat).`, okLabel: 'Ya, hapus' });
    if (!ok) return;
    App.db.state.suppliers = App.db.state.suppliers.filter(x => x.id !== id);
    App.auth.audit('supplier_delete', `Supplier dihapus: ${sp.name}`);
    App.db.save();
    App.ui.toast('Supplier dihapus.', 'warn');
    App.router.render();
  }

  function exportPo(){
    const rows = [['No PO','Tanggal','Supplier','Status','Lunas','Item','Total','Catatan']];
    for (const p of [...POs()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
      rows.push([p.poNo, p.createdAt, (supById(p.supplierId) || {}).name || '', p.status, p.paid ? 'lunas' : (p.status === 'diterima' ? 'hutang' : '-'),
        p.items.map(i => `${i.name} x${i.qty} @${i.unitCost}`).join(' | '), p.total, p.note || '']);
    U.downloadFile('pembelian-and-mkt-001.csv', U.toCsv(rows), 'text/csv;charset=utf-8');
    App.auth.audit('export', 'Ekspor CSV pembelian (PO)');
  }

  return {
    render(){ return App.admin.layout.shell(content(), 'Pembelian & Supplier'); },
    after(){},
    setTab(t){ tab = t; App.router.render(); },
    poForm, poSave, poDel, receiveModal, doReceive, doPay,
    addItem, itemQty, itemCost, itemDel, prodPick, renderPoItems,
    supForm, supSave, supToggle, supDel, exportPo, lastCost
  };
})();
App.adminPembelian = App.views.adminPembelian;
