/* admin/products.js — CRUD produk (tambah/edit/hapus/lihat + upload gambar)
   + ubah cepat stok/harga + kelola kategori
   (harga modal tidak pernah tampil ke pelanggan) */
App.views.adminProducts = (function(){
  const U = App.util;
  let q = '', cat = 'all', page = 0;
  const PER = 10;
  let catMode = 'list', catEditId = null;
  let pendingImage = null;   /* data URL gambar produk pada form aktif */
  let pendingCatImage = null; /* data URL gambar kategori pada form kategori aktif */

  function content(){
    const s = App.db.state;
    const me = App.auth.user();
    let list = [...s.products];
    if (me && me.role === 'vendor') list = list.filter(p => p.vendorId === me.vendorId);
    if (cat !== 'all') list = list.filter(p => p.categoryId === cat);
    if (q) list = list.filter(p => (p.name + ' ' + p.sku).toLowerCase().includes(q.toLowerCase()));
    const pageCount = Math.max(1, Math.ceil(list.length / PER));
    page = Math.min(page, pageCount - 1);
    const slice = list.slice(page * PER, page * PER + PER);
    return `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap">
      <h1 style="font-size:20px">Produk <span class="muted" style="font-size:13px">(${s.products.length} • ${s.categories.length} kategori)</span></h1>
      <div style="display:flex;gap:8px">
        ${(!me || me.role !== 'vendor') ? `<button class="btn btn-ghost btn-sm" onclick="App.adminProducts.catModal()">📂 Kelola Kategori</button>` : ''}
        <button class="btn btn-primary btn-sm" onclick="App.adminProducts.form()">${U.icon('plus')} Produk Baru</button>
      </div>
    </div>
    <div class="tbl-tools">
      <input class="input" id="prod-q" placeholder="Cari nama / SKU…" value="${U.esc(q)}">
      <select class="input" id="prod-cat">
        <option value="all">Semua kategori</option>
        ${s.categories.map(c => `<option value="${c.id}" ${cat === c.id ? 'selected' : ''}>${c.emoji} ${U.esc(c.name)}${c.active === false ? ' (disembunyikan)' : ''}</option>`).join('')}
      </select>
      <span class="spacer"></span>
      <button class="btn btn-ghost btn-sm" onclick="App.adminProducts.exportCsv()">${U.icon('dl')} CSV</button>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Produk</th><th>SKU</th><th>Kategori</th><th class="num">Modal</th><th class="num">Harga</th><th class="num">Promo</th><th class="num">Stok</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>
      ${slice.map(p => { const c = s.categories.find(x => x.id === p.categoryId);
        return `<tr style="${p.active ? '' : 'opacity:.5'}">
        <td>${U.thumb(p)} <b>${U.esc(p.name)}</b><br><span class="tiny muted">per ${U.esc(p.unit)} • ${p.vendor ? U.esc(p.vendor) : ''}</span></td>
        <td class="tiny">${U.esc(p.sku)}</td>
        <td class="small">${c ? `<span class="pthumb cat-th">${U.catArt(c)}</span> ` + U.esc(c.name) + (c.active === false ? ' <span class="badge b-gray">disembunyikan</span>' : '') : '—'}</td>
        <td class="num small">${U.rp(p.costPrice)}</td>
        <td class="num"><b>${U.rp(p.price)}</b></td>
        <td class="num">${p.promoPrice ? '<b style="color:var(--ok)">' + U.rp(p.promoPrice) + '</b>' : '—'}</td>
        <td class="num">${p.stock <= 0
          ? '<span class="badge b-red">SOLD OUT</span><br><span class="tiny muted">stok 0</span>'
          : `<b class="${p.stock <= p.minStock ? 'b-amber' : ''}" style="padding:2px 6px;border-radius:6px">${p.stock}</b><br><span class="tiny muted">min ${p.minStock}</span>`}</td>
        <td>${p.active ? '<span class="badge b-green">Aktif</span>' : '<span class="badge b-gray">Nonaktif</span>'}</td>
        <td><div style="display:flex;gap:5px">
          <button class="btn btn-ghost btn-sm" title="Detail produk" onclick="App.adminProducts.detail('${p.id}')">${U.icon('search')}</button>
          <button class="btn btn-ghost btn-sm" title="Ubah cepat stok & harga" onclick="App.adminProducts.quickEdit('${p.id}')">⚡</button>
          <button class="btn btn-ghost btn-sm" title="Edit lengkap" onclick="App.adminProducts.form('${p.id}')">${U.icon('edit')}</button>
          <button class="btn btn-ghost btn-sm" title="${p.active ? 'Nonaktifkan' : 'Aktifkan'}" onclick="App.adminProducts.toggle('${p.id}')">${p.active ? '⏸' : '▶'}</button>
          <button class="btn btn-ghost btn-sm" title="Hapus produk" onclick="App.adminProducts.del('${p.id}')">${U.icon('trash')}</button>
        </div></td></tr>`; }).join('') || '<tr><td colspan="9" class="center muted" style="padding:30px">Tidak ada produk cocok.</td></tr>'}
      </tbody></table></div>
    <div class="pager">
      <button ${page === 0 ? 'disabled' : ''} onclick="App.adminProducts.page(-1)">‹ Sebelumnya</button>
      <span>Halaman ${page + 1} / ${pageCount}</span>
      <button ${page >= pageCount - 1 ? 'disabled' : ''} onclick="App.adminProducts.page(1)">Berikutnya ›</button>
    </div>`;
  }

  /* ---------- form lengkap ---------- */
  function imgPreviewHtml(){
    return pendingImage
      ? `<img src="${pendingImage}" alt="pratinjau gambar produk">`
      : `<span class="tiny muted">Belum ada gambar —<br>fallback emoji ikon</span>`;
  }
  function form(id){
    const s = App.db.state;
    const p = id ? s.products.find(x => x.id === id) : null;
    pendingImage = p ? (p.imageUrl || null) : null;
    const f = p || { name: '', categoryId: s.categories[0].id, unit: 'kg', price: '', promoPrice: '', costPrice: '', stock: 0, minStock: 5, step: 1, emoji: '🥕', description: '', barcode: '', grade: 'A', harvestDate: '', expiryDate: '', isNew: false, isBest: false, isFlash: false };
    App.ui.open(p ? 'Edit Produk — ' + U.esc(p.name) : 'Produk Baru', `
      <form id="pform">
        <div class="frow">
          <div class="field"><label>Nama produk <span class="req">*</span></label><input class="input" id="pf-name" value="${U.esc(f.name)}" required></div>
          <div class="field"><label>Emoji ikon produk</label>
            <div class="emoji-pick-row">
              <input class="input" id="pf-emoji" value="${U.esc(f.emoji)}" maxlength="4" placeholder="🥬">
              <button type="button" class="btn btn-outline" onclick="App.ui.emojiPicker('pf-emoji')">😊 Pilih</button>
            </div></div>
        </div>
        <div class="field">
          <label>Gambar produk (tampil di katalog pelanggan &amp; kasir POS)</label>
          <div class="img-up">
            <div class="img-prev" id="pf-img-prev">${imgPreviewHtml()}</div>
            <div>
              <label class="btn btn-outline btn-sm" style="cursor:pointer">${U.icon('up')} Unggah Gambar
                <input type="file" id="pf-img" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" class="hidden" onchange="App.adminProducts.pickImage(this)"></label>
              <div class="mt8" id="pf-img-clearwrap" style="${pendingImage ? '' : 'display:none'}">
                <button type="button" class="btn btn-ghost btn-sm" onclick="App.adminProducts.clearImage()">Hapus Gambar</button></div>
              <div class="hint">PNG/JPG/WebP/GIF/SVG, maks 5 MB — otomatis diperkecil. Bila tanpa gambar, produk tampil dengan emoji ikon.</div>
            </div>
          </div>
        </div>
        ${(!App.auth.user() || App.auth.user().role !== 'vendor') ? `
        <div class="frow">
          <div class="field"><label>Vendor / pemilik produk</label>
            <select class="input" id="pf-vendor">
              <option value="">— Toko sendiri (${U.esc(s.settings.storeName)}) —</option>
              ${s.vendors.map(v => `<option value="${v.id}" ${f.vendorId === v.id ? 'selected' : ''}>${U.esc(v.name)}${v.status === 'active' ? '' : ' (' + App.cfg.VENDOR_STATUS[v.status].label + ')'}</option>`).join('')}
            </select></div>
          <div class="field"><label>&nbsp;</label><span class="tiny muted" style="display:block;padding-top:10px">Produk vendor aktif otomatis tampil "dijual oleh" vendor.</span></div>
        </div>` : `<input type="hidden" id="pf-vendor" value="${(f.vendorId || '')}">`}
        <div class="frow3">
          <div class="field"><label>Kategori</label><select class="input" id="pf-cat">
            ${s.categories.map(c => `<option value="${c.id}" ${f.categoryId === c.id ? 'selected' : ''}>${c.emoji} ${U.esc(c.name)}${c.active === false ? ' (disembunyikan)' : ''}</option>`).join('')}</select></div>
          <div class="field"><label>Satuan</label><select class="input" id="pf-unit">
            ${App.cfg.UNITS.map(u => `<option ${f.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
          <div class="field"><label>Grade</label><select class="input" id="pf-grade">
            ${['A','B','C'].map(g => `<option ${f.grade === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
        </div>
        <div class="frow3">
          <div class="field"><label>Harga modal (Rp) <span class="req">*</span></label><input class="input" type="number" id="pf-cost" min="0" value="${f.costPrice}" required></div>
          <div class="field"><label>Harga jual (Rp) <span class="req">*</span></label><input class="input" type="number" id="pf-price" min="0" value="${f.price}" required></div>
          <div class="field"><label>Harga promo (Rp)</label><input class="input" type="number" id="pf-promo" min="0" value="${f.promoPrice || ''}" placeholder="kosong = tanpa promo"></div>
        </div>
        <div class="frow3">
          <div class="field"><label>Stok saat ini</label><input class="input" type="number" id="pf-stock" min="0" value="${f.stock}"></div>
          <div class="field"><label>Stok minimum</label><input class="input" type="number" id="pf-min" min="0" value="${f.minStock}"></div>
          <div class="field"><label>Kelipatan pesan</label><input class="input" type="number" id="pf-step" min="1" value="${f.step}"></div>
        </div>
        <div class="frow">
          <div class="field"><label>Tanggal panen (produk segar)</label><input class="input" type="date" id="pf-harvest" value="${f.harvestDate ? f.harvestDate.slice(0, 10) : ''}"></div>
          <div class="field"><label>Kedaluwarsa (jika relevan)</label><input class="input" type="date" id="pf-expiry" value="${f.expiryDate ? f.expiryDate.slice(0, 10) : ''}"></div>
        </div>
        <div class="field"><label>Deskripsi</label><textarea class="input" id="pf-desc" placeholder="Deskripsi produk untuk pelanggan">${U.esc(f.description)}</textarea></div>
        <div class="frow">
          <label class="check"><input type="checkbox" id="pf-new" ${f.isNew ? 'checked' : ''}> Tandai BARU</label>
          <label class="check"><input type="checkbox" id="pf-best" ${f.isBest ? 'checked' : ''}> Tandai TERLARIS</label>
        </div>
        <div class="frow">
          <label class="check"><input type="checkbox" id="pf-flash" ${f.isFlash ? 'checked' : ''}> Ikut FLASH SALE</label>
          <span class="small muted">Vendor: ${U.esc(s.settings.storeName)} (single-vendor mode)</span>
        </div>
        ${p ? `<p class="tiny muted">SKU ${U.esc(p.sku)} • barcode ${U.esc(p.barcode || '—')} — perubahan stok besar gunakan menu Inventori agar tercatat di mutasi.</p>` : ''}
      </form>`,
      `${p ? `<button class="btn btn-soft-danger" onclick="App.adminProducts.toggle('${p.id}');App.ui.close()">${p.active ? '⏸ Nonaktifkan' : '▶ Aktifkan'}</button>` : ''}
       <button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminProducts.save('${id || ''}')">${p ? 'Simpan' : 'Tambah Produk'}</button>`, true);
  }
  function save(id){
    const s = App.db.state;
    const g = x => document.getElementById(x);
    const vendorSel = g('pf-vendor') ? g('pf-vendor').value : '';
    const me = App.auth.user();
    const vendorId = (me && me.role === 'vendor') ? me.vendorId : (vendorSel || null);
    const name = g('pf-name').value.trim();
    const price = parseInt(g('pf-price').value, 10);
    const cost = parseInt(g('pf-cost').value, 10);
    const promo = g('pf-promo').value ? parseInt(g('pf-promo').value, 10) : null;
    if (name.length < 3) return App.ui.toast('Nama produk minimal 3 karakter.', 'err');
    if (!price || price < 100) return App.ui.toast('Harga jual tidak valid.', 'err');
    if (!cost || cost < 0) return App.ui.toast('Harga modal tidak valid.', 'err');
    if (promo && promo >= price) return App.ui.toast('Harga promo harus di bawah harga jual.', 'err');
    const vendorObj = vendorId ? s.vendors.find(v => v.id === vendorId) : null;
    const common = {
      name, emoji: g('pf-emoji').value.trim() || '🥕',
      imageUrl: pendingImage,
      vendorId, vendor: vendorId ? (vendorObj ? vendorObj.name : s.settings.storeName) : s.settings.storeName,
      categoryId: g('pf-cat').value, unit: g('pf-unit').value, grade: g('pf-grade').value,
      price, costPrice: cost, promoPrice: promo,
      minStock: parseInt(g('pf-min').value, 10) || 5, step: parseInt(g('pf-step').value, 10) || 1,
      description: g('pf-desc').value.trim(),
      isNew: g('pf-new').checked, isBest: g('pf-best').checked, isFlash: g('pf-flash').checked,
      harvestDate: g('pf-harvest').value ? new Date(g('pf-harvest').value).toISOString() : null,
      expiryDate: g('pf-expiry').value ? new Date(g('pf-expiry').value).toISOString() : null
    };
    if (id){
      const p = s.products.find(x => x.id === id);
      const newStock = parseInt(g('pf-stock').value, 10) || 0;
      const delta = newStock - p.stock;
      Object.assign(p, common);
      if (delta !== 0){
        p.stock = newStock;
        s.movements.unshift({ id: U.uid(), productId: p.id, delta, type: 'adjust', ref: 'EDIT', note: 'Penyesuaian via form produk', by: App.auth.user().name, at: new Date().toISOString() });
      }
      App.auth.audit('product_update', `Produk diperbarui: ${name}`);
    } else {
      const stock = parseInt(g('pf-stock').value, 10) || 0;
      const p = { id: U.uid(), sku: `WSK-PRD-${String(s.products.length + 1).padStart(3, '0')}`,
        barcode: '899' + String(Math.floor(Math.random() * 1e7)).padStart(7, '0'),
        ...common, stock, active: true,
        flashEndsAt: common.isFlash ? U.daysAhead(1) : null, createdAt: new Date().toISOString(), sold: 0 };
      s.products.push(p);
      s.movements.unshift({ id: U.uid(), productId: p.id, delta: stock, type: 'in', ref: 'BARU', note: 'Stok awal produk baru', by: App.auth.user().name, at: new Date().toISOString() });
      App.auth.audit('product_create', `Produk baru: ${name}`);
    }
    App.db.save();
    App.ui.close();
    App.ui.toast('Produk disimpan ✅');
    App.router.render();
  }
  async function toggle(id){
    const p = App.db.state.products.find(x => x.id === id);
    if (!p) return;
    const ok = await App.ui.confirm({ title: p.active ? 'Nonaktifkan produk?' : 'Aktifkan produk?',
      message: p.active ? `Produk <b>${U.esc(p.name)}</b> akan disembunyikan dari katalog pelanggan.` : `Produk <b>${U.esc(p.name)}</b> akan tampil kembali di katalog.`,
      okLabel: p.active ? 'Ya, nonaktifkan' : 'Ya, aktifkan', danger: p.active });
    if (!ok) return;
    p.active = !p.active;
    App.auth.audit(p.active ? 'product_activate' : 'product_deactivate', `${p.name} → ${p.active ? 'aktif' : 'nonaktif'}`);
    App.db.save();
    App.ui.toast(p.active ? 'Produk diaktifkan.' : 'Produk disembunyikan.', 'warn');
    App.router.render();
  }

  /* ---------- upload gambar produk ---------- */
  async function pickImage(input){
    const file = input.files && input.files[0];
    if (!file) return;
    const res = await U.readImageFile(file, { maxDim: 900, quality: .82 });
    if (!res.ok){ input.value = ''; return App.ui.toast(res.msg, 'err'); }
    pendingImage = res.dataUrl;
    const prev = document.getElementById('pf-img-prev');
    if (prev) prev.innerHTML = imgPreviewHtml();
    const clr = document.getElementById('pf-img-clearwrap');
    if (clr) clr.style.display = '';
    App.ui.toast('Gambar siap disimpan bersama produk 🖼️');
  }
  function clearImage(){
    pendingImage = null;
    const prev = document.getElementById('pf-img-prev');
    if (prev) prev.innerHTML = imgPreviewHtml();
    const clr = document.getElementById('pf-img-clearwrap');
    if (clr) clr.style.display = 'none';
    const f = document.getElementById('pf-img');
    if (f) f.value = '';
    App.ui.toast('Gambar dihapus — produk akan memakai emoji ikon.', 'warn');
  }

  /* ---------- detail / lihat produk ---------- */
  function detail(id){
    const s = App.db.state;
    const p = s.products.find(x => x.id === id);
    if (!p) return;
    const c = s.categories.find(x => x.id === p.categoryId);
    const catIdx = parseInt((p.categoryId || 'c0').slice(1), 10) || 0;
    const movs = s.movements.filter(m => m.productId === p.id).slice(0, 5);
    const off = p.promoPrice ? Math.round((1 - p.promoPrice / p.price) * 100) : 0;
    App.ui.open('Detail Produk — ' + U.esc(p.name), `
      <div class="frow" style="align-items:flex-start;gap:16px">
        <div class="pdet-art cgrad-${catIdx}">${p.imageUrl ? `<img src="${p.imageUrl}" alt="${U.esc(p.name)}">` : `<span>${p.emoji}</span>`}</div>
        <div style="flex:1;min-width:0">
          <div class="pd-meta">
            ${p.isNew ? '<span class="badge b-brand">BARU</span>' : ''}
            ${p.isBest ? '<span class="badge b-accent">Terlaris</span>' : ''}
            ${p.isFlash ? '<span class="badge b-red">⚡ Flash Sale</span>' : ''}
            ${p.active ? '<span class="badge b-green">Aktif</span>' : '<span class="badge b-gray">Nonaktif</span>'}
          </div>
          <h3 style="font-size:18px;margin:6px 0 4px">${U.esc(p.name)}</h3>
          <div class="small muted">SKU ${U.esc(p.sku)} • barcode ${U.esc(p.barcode || '—')} • Grade ${U.esc(p.grade || 'A')}</div>
          <div style="font-size:19px;font-weight:800;margin:8px 0 2px">${U.rp(p.promoPrice || p.price)} <span class="muted" style="font-size:12px;font-weight:600">/ ${U.esc(p.unit)}</span>
            ${p.promoPrice ? `<span class="old" style="font-size:13px;margin-left:6px">${U.rp(p.price)}</span> <span class="badge b-red">-${off}%</span>` : ''}</div>
        </div>
      </div>
      <div class="pd-specs" style="margin-top:4px">
        <div class="sp"><div class="l">Kategori</div><div class="v">${c ? `<span class="pthumb cat-th">${U.catArt(c)}</span> ` + U.esc(c.name) : '—'}</div></div>
        <div class="sp"><div class="l">Vendor</div><div class="v">${p.vendor ? U.esc(p.vendor) : '—'}</div></div>
        <div class="sp"><div class="l">Stok</div><div class="v">${p.stock} ${U.esc(p.unit)} (min ${p.minStock})</div></div>
        <div class="sp"><div class="l">Kelipatan pesan</div><div class="v">${p.step} ${U.esc(p.unit)}</div></div>
        <div class="sp"><div class="l">Harga modal</div><div class="v">${U.rp(p.costPrice)}</div></div>
        <div class="sp"><div class="l">Terjual</div><div class="v">${p.sold || 0} ${U.esc(p.unit)}</div></div>
        ${p.harvestDate ? `<div class="sp"><div class="l">Panen</div><div class="v">${U.dtDate(p.harvestDate)}</div></div>` : ''}
        ${p.expiryDate ? `<div class="sp"><div class="l">Baik digunakan s.d.</div><div class="v">${U.dtShort(p.expiryDate)}</div></div>` : ''}
      </div>
      ${p.description ? `<p class="small muted mt8" style="margin-top:10px">${U.esc(p.description)}</p>` : ''}
      ${movs.length ? `<h4 style="font-size:13px;margin:14px 0 6px">Mutasi terakhir</h4>
        ${movs.map(m => `<div class="stat-line"><span class="small">${U.dt(m.at)} • ${U.esc(m.note || m.type)} (${U.esc(m.by)})</span>
        <b style="color:${m.delta >= 0 ? 'var(--ok)' : 'var(--danger)'}">${m.delta >= 0 ? '+' : ''}${m.delta}</b></div>`).join('')}` : ''}`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Tutup</button>
       <button class="btn btn-primary" onclick="App.ui.close();App.adminProducts.form('${p.id}')">${U.icon('edit')} Edit Produk</button>`, true);
  }

  /* ---------- hapus produk ---------- */
  async function del(id){
    const s = App.db.state;
    const p = s.products.find(x => x.id === id);
    if (!p) return;
    const usedInOrders = s.orders.some(o => o.items.some(i => i.productId === p.id));
    if (usedInOrders)
      return App.ui.toast('Produk sudah memiliki riwayat pesanan — nonaktifkan saja (⏸) agar riwayat transaksi tetap utuh.', 'err');
    const affectedPkgs = s.packages.filter(pk => (pk.items || []).some(it => it.productId === p.id));
    const affectedBundles = (s.settings.priceBundles || []).filter(b => (b.productIds || []).includes(p.id));
    const ok = await App.ui.confirm({ title: 'Hapus produk?', danger: true,
      message: `Produk <b>${U.esc(p.name)}</b> akan dihapus permanen beserta gambarnya.${affectedPkgs.length ? `<br><br>⚠️ Produk ini dipakai ${affectedPkgs.length} paket langganan (${affectedPkgs.map(x => U.esc(x.name)).join(', ')}) — produk akan dikeluarkan dari paket tersebut.` : ''}${affectedBundles.length ? `<br><br>⚠️ Produk ini adalah isi ${affectedBundles.length} paket serba harga (${affectedBundles.map(x => U.esc(x.label)).join(', ')}) — produk akan dikeluarkan dari paket tersebut.` : ''}`,
      okLabel: 'Ya, hapus' });
    if (!ok) return;
    s.products = s.products.filter(x => x.id !== p.id);
    for (const pk of s.packages){
      if (pk.items) pk.items = pk.items.filter(it => it.productId !== p.id);
    }
    for (const b of (s.settings.priceBundles || [])){
      if (Array.isArray(b.productIds)) b.productIds = b.productIds.filter(x => x !== p.id);
    }
    for (const k of Object.keys(s.wishlist)) s.wishlist[k] = (s.wishlist[k] || []).filter(x => x !== p.id);
    for (const k of Object.keys(s.carts)){
      if (Array.isArray(s.carts[k])) s.carts[k] = s.carts[k].filter(i => i.productId !== p.id);
    }
    s.movements = s.movements.filter(m => m.productId !== p.id);
    App.auth.audit('product_delete', `Produk dihapus: ${p.name} (SKU ${p.sku})`);
    App.db.save();
    App.ui.toast('Produk dihapus.', 'warn');
    App.router.render();
  }

  /* ---------- ubah cepat stok & harga ---------- */
  function quickEdit(id){
    const p = App.db.state.products.find(x => x.id === id);
    App.ui.open('⚡ Ubah Cepat — ' + U.esc(p.name), `
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
        ${U.thumb(p, 44)}
        <span class="small muted">SKU ${U.esc(p.sku)} • per ${U.esc(p.unit)}</span>
      </div>
      <div class="frow3">
        <div class="field"><label>Stok (${U.esc(p.unit)})</label><input class="input" type="number" id="qe-stock" min="0" value="${p.stock}"></div>
        <div class="field"><label>Harga jual (Rp)</label><input class="input" type="number" id="qe-price" min="0" value="${p.price}"></div>
        <div class="field"><label>Promo (Rp, kosong = hapus)</label><input class="input" type="number" id="qe-promo" min="0" value="${p.promoPrice || ''}"></div>
      </div>
      <p class="tiny muted">Perubahan stok otomatis tercatat sebagai mutasi penyesuaian (stock adjustment).</p>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminProducts.doQuickEdit('${p.id}')">Simpan</button>`);
  }
  function doQuickEdit(id){
    const s = App.db.state;
    const p = s.products.find(x => x.id === id);
    const stock = parseInt(document.getElementById('qe-stock').value, 10);
    const price = parseInt(document.getElementById('qe-price').value, 10);
    const promoRaw = document.getElementById('qe-promo').value;
    const promo = promoRaw ? parseInt(promoRaw, 10) : null;
    if (isNaN(stock) || stock < 0) return App.ui.toast('Stok tidak valid.', 'err');
    if (!price || price < 100) return App.ui.toast('Harga jual tidak valid.', 'err');
    if (promo && promo >= price) return App.ui.toast('Harga promo harus di bawah harga jual.', 'err');
    const delta = stock - p.stock;
    if (delta !== 0){
      p.stock = stock;
      s.movements.unshift({ id: U.uid(), productId: p.id, delta, type: 'adjust', ref: 'QUICK', note: 'Ubah cepat stok/harga', by: App.auth.user().name, at: new Date().toISOString() });
    }
    p.price = price; p.promoPrice = promo;
    App.auth.audit('product_quickedit', `${p.name}: stok ${delta >= 0 ? '+' : ''}${delta}, harga ${U.rp(price)}${promo ? ' promo ' + U.rp(promo) : ''}`);
    App.db.save();
    App.ui.close();
    App.ui.toast('Produk diperbarui ⚡');
    App.router.render();
  }

  /* ---------- kelola kategori (CRUD + gambar kategori v0.9.2) ---------- */
  function catModal(){ catMode = 'list'; catEditId = null; renderCatModal(); }
  function catImgPreviewHtml(){
    return pendingCatImage
      ? `<img src="${pendingCatImage}" alt="pratinjau gambar kategori">`
      : `<span class="tiny muted">Belum ada gambar —<br>fallback emoji ikon</span>`;
  }
  function renderCatModal(){
    const s = App.db.state;
    if (catMode === 'form'){
      const c = catEditId ? s.categories.find(x => x.id === catEditId) : null;
      pendingCatImage = c ? (c.imageUrl || null) : null;
      return App.ui.open(catEditId ? 'Edit Kategori' : 'Kategori Baru', `
        <div class="frow">
          <div class="field"><label>Nama kategori <span class="req">*</span></label><input class="input" id="ct-name" value="${c ? U.esc(c.name) : ''}" placeholder="mis. Produk Beku"></div>
          <div class="field"><label>Emoji (fallback bila tanpa gambar)</label>
            <div class="emoji-pick-row">
              <input class="input" id="ct-emoji" value="${c ? U.esc(c.emoji) : '🛒'}" maxlength="4">
              <button type="button" class="btn btn-outline" onclick="App.ui.emojiPicker('ct-emoji')">😊 Pilih</button>
            </div></div>
        </div>
        <div class="field">
          <label>Gambar kategori (v0.9.2) — tampil di beranda &amp; chip katalog pengganti emoji</label>
          <div class="img-up">
            <div class="img-prev" id="ct-img-prev">${catImgPreviewHtml()}</div>
            <div>
              <label class="btn btn-outline btn-sm" style="cursor:pointer">${U.icon('up')} Unggah Gambar
                <input type="file" id="ct-img" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" class="hidden" onchange="App.adminProducts.pickCatImage(this)"></label>
              <div class="mt8" id="ct-img-clearwrap" style="${pendingCatImage ? '' : 'display:none'}">
                <button type="button" class="btn btn-ghost btn-sm" onclick="App.adminProducts.clearCatImage()">Hapus Gambar</button></div>
              <div class="hint">PNG/JPG/WebP/GIF/SVG, maks 5 MB — otomatis diperkecil. Bila tanpa gambar, kategori tampil dengan emoji.</div>
            </div>
          </div>
        </div>
        <label class="check mt8"><input type="checkbox" id="ct-active" ${!c || c.active !== false ? 'checked' : ''}> <b>Kategori aktif</b> — tampil di website bersama produk-produknya</label>
        <p class="tiny muted mt8">Jika <b>tidak dicentang</b> (nonaktif): kategori <b>tidak muncul di website</b> — kartu kategori di beranda, chip katalog, dan seluruh produk dalam kategori ini disembunyikan dari pelanggan (tidak bisa dicari/dilihat/dipesan). Produk tetap tersimpan &amp; tetap kelola di admin — aktifkan kembali kapan pun dengan mencentang.</p>
        <p class="tiny muted">Slug dibuat otomatis dari nama. Produk dapat dipindahkan kategorinya lewat form edit produk.</p>`,
        `<button class="btn btn-ghost" onclick="App.adminProducts.catModal()">← Kembali</button>
         <button class="btn btn-primary" onclick="App.adminProducts.catSave()">Simpan</button>`);
    }
    App.ui.open('Kelola Kategori Produk', `
      <div class="tbl-wrap" style="margin-bottom:12px"><table class="tbl">
        <thead><tr><th>Kategori</th><th class="num">Produk</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>${s.categories.map(c => {
          const n = s.products.filter(p => p.categoryId === c.id).length;
          const off = c.active === false;
          return `<tr style="${off ? 'opacity:.55' : ''}"><td><span class="pthumb cat-th">${U.catArt(c)}</span> ${U.esc(c.name)}${c.imageUrl ? ' <span class="badge b-brand">🖼️</span>' : ''}</td><td class="num">${n}</td>
          <td>${off ? '<span class="badge b-gray">Nonaktif</span>' : '<span class="badge b-green">Aktif</span>'}</td>
          <td><div style="display:flex;gap:5px">
            <button class="btn btn-ghost btn-sm" title="Edit" onclick="App.adminProducts.catForm('${c.id}')">${U.icon('edit')}</button>
            <button class="btn btn-ghost btn-sm" title="${off ? 'Aktifkan — tampil di website' : 'Nonaktifkan — sembunyikan dari website'}" onclick="App.adminProducts.catToggle('${c.id}')">${off ? '▶' : '⏸'}</button>
            <button class="btn btn-ghost btn-sm" ${n ? 'disabled title="Pindahkan produk dari kategori ini dulu"' : 'title="Hapus"'} onclick="App.adminProducts.catDelete('${c.id}')">${U.icon('trash')}</button>
          </div></td></tr>`; }).join('')}
        </tbody></table></div>
      <button class="btn btn-outline btn-sm" onclick="App.adminProducts.catForm()">+ Tambah Kategori</button>
      <p class="tiny muted mt8">Ceklis <b>aktif</b> per kategori (v0.9.6): nonaktif = kategori + produknya <b>tidak muncul di website</b> (tombol ⏸/▶ di kolom Aksi). Kategori yang masih memiliki produk tidak dapat dihapus — nonaktifkan saja, atau pindahkan produknya. Unggah gambar kategori lewat tombol Edit (pengganti emoji).</p>`,
      `<button class="btn btn-primary" onclick="App.ui.close()">Selesai</button>`);
  }
  /* upload gambar kategori (v0.9.2) — alur sama seperti gambar produk */
  async function pickCatImage(input){
    const file = input.files && input.files[0];
    if (!file) return;
    const res = await U.readImageFile(file, { maxDim: 600, quality: .82 });
    if (!res.ok){ input.value = ''; return App.ui.toast(res.msg, 'err'); }
    pendingCatImage = res.dataUrl;
    const prev = document.getElementById('ct-img-prev');
    if (prev) prev.innerHTML = catImgPreviewHtml();
    const clr = document.getElementById('ct-img-clearwrap');
    if (clr) clr.style.display = '';
    App.ui.toast('Gambar kategori siap disimpan 🖼️');
  }
  function clearCatImage(){
    pendingCatImage = null;
    const prev = document.getElementById('ct-img-prev');
    if (prev) prev.innerHTML = catImgPreviewHtml();
    const clr = document.getElementById('ct-img-clearwrap');
    if (clr) clr.style.display = 'none';
    const f = document.getElementById('ct-img');
    if (f) f.value = '';
    App.ui.toast('Gambar dihapus — kategori akan memakai emoji.', 'warn');
  }
  function catForm(id){ catMode = 'form'; catEditId = id || null; renderCatModal(); }
  function catSave(){
    const s = App.db.state;
    const name = document.getElementById('ct-name').value.trim();
    const emoji = document.getElementById('ct-emoji').value.trim() || '🛒';
    const active = document.getElementById('ct-active').checked;   /* ceklis aktif (v0.9.6) */
    if (name.length < 3) return App.ui.toast('Nama kategori minimal 3 karakter.', 'err');
    const slug = name.toLowerCase().replace(/\s+/g, '-');
    if (catEditId){
      const c = s.categories.find(x => x.id === catEditId);
      if (s.categories.some(x => x.id !== c.id && x.name.toLowerCase() === name.toLowerCase())) return App.ui.toast('Nama kategori sudah ada.', 'err');
      c.name = name; c.emoji = emoji; c.slug = slug; c.imageUrl = pendingCatImage; c.active = active;
      App.auth.audit('category_update', `Kategori diperbarui: ${name} (${active ? 'aktif' : 'NONAKTIF — disembunyikan dari website'})${pendingCatImage ? ' + gambar' : ''}`);
    } else {
      if (s.categories.some(x => x.name.toLowerCase() === name.toLowerCase())) return App.ui.toast('Nama kategori sudah ada.', 'err');
      s.categories.push({ id: U.uid(), name, emoji, slug, imageUrl: pendingCatImage, active });
      App.auth.audit('category_create', `Kategori baru: ${name} (${active ? 'aktif' : 'nonaktif'})${pendingCatImage ? ' + gambar' : ''}`);
    }
    App.db.save();
    App.ui.toast(active ? 'Kategori disimpan ✅ — tampil di website.' : 'Kategori disimpan — NONAKTIF, disembunyikan dari website.', active ? 'ok' : 'warn');
    catModal();
    App.router.render();
  }
  /* toggle cepat aktif/nonaktif dari tabel kelola kategori (v0.9.6) */
  function catToggle(id){
    const s = App.db.state;
    const c = s.categories.find(x => x.id === id);
    if (!c) return;
    c.active = c.active === false ? true : false;
    App.auth.audit('category_toggle', `Kategori "${c.name}" → ${c.active ? 'AKTIF (tampil di website)' : 'NONAKTIF (disembunyikan dari website)'}`);
    App.db.save();
    App.ui.toast(c.active ? `Kategori "${c.name}" aktif — tampil kembali di website.` : `Kategori "${c.name}" nonaktif — disembunyikan dari website.`, c.active ? 'ok' : 'warn');
    catModal();
    App.router.render();
  }
  async function catDelete(id){
    const s = App.db.state;
    const n = s.products.filter(p => p.categoryId === id).length;
    if (n) return App.ui.toast(`Masih ada ${n} produk pada kategori ini.`, 'err');
    const c = s.categories.find(x => x.id === id);
    const ok = await App.ui.confirm({ title: 'Hapus kategori?', message: `Hapus kategori <b>${U.esc(c.name)}</b>?`, danger: true, okLabel: 'Ya, hapus' });
    if (!ok) return;
    s.categories = s.categories.filter(x => x.id !== id);
    App.auth.audit('category_delete', 'Kategori dihapus: ' + c.name);
    App.db.save();
    App.ui.toast('Kategori dihapus.', 'warn');
    catModal();
    App.router.render();
  }

  function exportCsv(){
    const s = App.db.state;
    const rows = [['SKU', 'Nama', 'Kategori', 'Satuan', 'Harga Modal', 'Harga Jual', 'Promo', 'Stok', 'Min Stok', 'Terjual', 'Status']];
    for (const p of s.products){
      const c = s.categories.find(x => x.id === p.categoryId);
      rows.push([p.sku, p.name, c ? c.name : '', p.unit, p.costPrice, p.price, p.promoPrice || '', p.stock, p.minStock, p.sold || 0, p.active ? 'aktif' : 'nonaktif']);
    }
    U.downloadFile('produk-and-mkt-001.csv', U.toCsv(rows), 'text/csv;charset=utf-8');
    App.ui.toast('CSV produk diunduh.');
    App.auth.audit('export', 'Ekspor CSV produk');
  }

  return {
    render(){ return App.admin.layout.shell(content(), 'Produk'); },
    after(){
      const qEl = document.getElementById('prod-q');
      qEl.addEventListener('input', U.debounce(() => { q = qEl.value; page = 0; App.router.render(); document.getElementById('prod-q').focus(); }, 350));
      document.getElementById('prod-cat').addEventListener('change', e => { cat = e.target.value; page = 0; App.router.render(); });
    },
    page(d){ page += d; App.router.render(); },
    form, save, toggle, quickEdit, doQuickEdit,
    pickImage, clearImage, detail, del,
    catModal, catForm, catSave, catToggle, catDelete,
    pickCatImage, clearCatImage,
    exportCsv
  };
})();
App.adminProducts = App.views.adminProducts;
