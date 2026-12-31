/* catalog.js — katalog dengan filter kategori, pencarian, pengurutan */
App.views.catalog = (function(){
  const U = App.util;
  function render(r){
    const s = App.db.state;
    const { cat = '', q = '', bundle = '' } = r.params;
    const allBundles = s.settings.priceBundles || [];
    const bundles = allBundles.filter(b => b.active);
    const curBundle = bundle ? allBundles.find(b => b.id === bundle && b.active) : null;
    let list = s.products.filter(p => p.active);
    /* paket: mode 'custom' = isi pilihan manual (v0.9.2); mode 'auto' = rentang harga.
       lalu kategori DIGABUNG (bukan saling meniadakan) */
    if (curBundle){
      if (curBundle.mode === 'custom'){
        const ids = curBundle.productIds || [];
        list = list.filter(p => ids.includes(p.id));
      } else {
        const min = curBundle.minPrice || 0;
        list = list.filter(p => { const pr = p.promoPrice || p.price; return pr >= min && pr <= curBundle.maxPrice; });
      }
    }
    if (cat) list = list.filter(p => p.categoryId === cat);
    if (q){ const needle = q.toLowerCase();
      list = list.filter(p => (p.name + ' ' + (p.description || '')).toLowerCase().includes(needle)); }
    const sales = Object.fromEntries(s.products.map(p => [p.id, p.sold || 0]));
    const sorters = {
      baru: (a, b) => b.createdAt.localeCompare(a.createdAt),
      terlaris: (a, b) => sales[b.id] - sales[a.id],
      murah: (a, b) => (a.promoPrice || a.price) - (b.promoPrice || b.price),
      mahal: (a, b) => (b.promoPrice || b.price) - (a.promoPrice || b.price),
      nama: (a, b) => a.name.localeCompare(b.name),
      promo: (a, b) => (b.promoPrice ? 1 : 0) - (a.promoPrice ? 1 : 0)
    };
    const useSort = r.params.sort || (curBundle ? 'murah' : 'baru');
    list.sort(sorters[useSort] || sorters.baru);
    const activeCat = s.categories.find(c => c.id === cat);
    const bp = curBundle ? 'bundle=' + curBundle.id + '&' : '';   /* pertahankan paket saat pilih kategori */
    const priceDesc = curBundle
      ? (curBundle.mode === 'custom'
          ? `Isi paket <b>pilihan toko</b> — produk kurasi khusus, harga boleh macam-macam \u{1F381}`
          : (curBundle.minPrice && curBundle.minPrice > 0
              ? (curBundle.minPrice === curBundle.maxPrice
                  ? `Produk berharga <b>tepat ${U.rp(curBundle.maxPrice)}</b> (serba ${U.rp(curBundle.maxPrice)}) \u{1F381}`
                  : `Produk berharga <b>${U.rp(curBundle.minPrice)} – ${U.rp(curBundle.maxPrice)}</b> \u{1F381}`)
              : `Semua produk berharga <b>hingga ${U.rp(curBundle.maxPrice)}</b> — boleh campur \u{1F381}`))
      : null;
    return `
    <div class="wrap">
      <div class="breadcrumb"><a href="#/">Beranda</a><span class="sep">›</span>
        ${curBundle ? `<a href="#/katalog?bundle=${curBundle.id}">${U.esc(curBundle.label)}</a>` : ''}
        ${activeCat ? `${curBundle ? '<span class="sep">›</span>' : ''}<span>${U.esc(activeCat.name)}</span>` : ''}
        ${!curBundle && !activeCat ? '<span>Semua Produk</span>' : ''}
        ${q ? `<span class="sep">›</span><span>"${U.esc(q)}"</span>` : ''}</div>
      <h1 style="font-size:22px;margin-bottom:4px">${curBundle ? curBundle.emoji + ' ' + U.esc(curBundle.label) : activeCat ? U.esc(activeCat.name) : 'Katalog Produk'}${curBundle && activeCat ? ` <span class="muted" style="font-size:15px">· ${U.esc(activeCat.name)}</span>` : ''}</h1>
      <p class="muted small mb8">${priceDesc || `Belanja tanpa wajib login — ${U.esc(s.settings.delivery.cutoffNote)}`}</p>
      ${bundles.length ? `<div class="cat-scroll" style="margin-bottom:6px">
        ${bundles.map(b => `<button class="chip ${curBundle && bundle === b.id ? 'active' : ''}" onclick="App.router.go('/katalog?bundle=${b.id}')">
          <span class="cico">${b.emoji}</span>${U.esc(b.label.replace(/^Paket\s*/, ''))}</button>`).join('')}
        ${curBundle ? `<button class="chip" onclick="App.router.go('/katalog')">\u2716 Keluar paket</button>` : ''}
      </div>` : ''}
      <div class="cat-scroll">
        <button class="chip ${!cat ? 'active' : ''}" onclick="App.router.go('/katalog${curBundle ? '?bundle=' + curBundle.id : ''}')">\u{1F6D2} Semua${curBundle ? ' (paket)' : ''}</button>
        ${s.categories.map((c, i) => `<button class="chip ${cat === c.id ? 'active' : ''}" onclick="App.router.go('/katalog?${bp}cat=${c.id}')">
          <span class="cico">${U.catArt(c)}</span>${U.esc(c.name)}</button>`).join('')}
      </div>
      <div class="cat-toolbar">
        <span class="result-info" style="flex:1">${list.length} produk ditemukan</span>
        <select class="input" id="sort-sel" aria-label="Urutkan">
          ${[['baru','Terbaru'],['terlaris','Terlaris'],['promo','Promo'],['murah','Harga terendah'],['mahal','Harga tertinggi'],['nama','Nama A-Z']]
            .map(o => `<option value="${o[0]}" ${useSort === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}
        </select>
      </div>
      ${App.pcard.grid(list)}
    </div>`;
  }
  function after(r){
    document.getElementById('sort-sel').addEventListener('change', e => {
      const p = new URLSearchParams(location.hash.split('?')[1] || '');
      p.set('sort', e.target.value);
      App.router.go('/katalog?' + p.toString());
    });
  }
  return { render, after };
})();

/* product.js — detail produk */
App.views.product = (function(){
  const U = App.util;
  let qty = 1;
  function render(r){
    const s = App.db.state;
    const id = r.segs[1];
    const p = s.products.find(x => x.id === id);
    if (!p) return App.views.notFound.render();
    qty = 1;
    const catIdx = parseInt((p.categoryId || 'c0').slice(1), 10) || 0;
    const cat = s.categories.find(c => c.id === p.categoryId);
    const fav = App.storefront.wishlist.has(p.id);
    const out = p.stock <= 0;
    const off = p.promoPrice ? Math.round((1 - p.promoPrice / p.price) * 100) : 0;
    const related = s.products.filter(x => x.categoryId === p.categoryId && x.id !== p.id && x.active).slice(0, 4);
    return `
    <div class="wrap">
      <div class="breadcrumb"><a href="#/">Beranda</a><span class="sep">›</span>
        <a href="#/katalog?cat=${p.categoryId}">${cat ? U.esc(cat.name) : 'Katalog'}</a><span class="sep">›</span><span>${U.esc(p.name)}</span></div>
      <div class="pdetail">
        <div class="pd-art cgrad-${catIdx}" style="${out ? 'position:relative' : ''}">
          ${p.imageUrl ? `<img class="p-img" src="${p.imageUrl}" alt="${U.esc(p.name)}">` : `<span class="pe">${p.emoji}</span>`}
          ${p.isFlash && s.settings.features.flashSale ? '<span class="badge-flash" style="position:absolute;top:12px;left:12px">⚡ FLASH SALE</span>' : ''}
          ${off ? `<span class="badge-off" style="position:absolute;top:44px;left:12px">-${off}%</span>` : ''}
          ${out ? '<div class="soldout-ov"><span>SOLD OUT</span></div>' : ''}
        </div>
        <div class="pd-info">
          <div class="pd-meta">
            ${p.isNew ? '<span class="badge b-brand">BARU</span>' : ''}
            ${p.isBest ? '<span class="badge b-accent">Terlaris</span>' : ''}
            <span class="badge b-green">Grade ${U.esc(p.grade || 'A')}</span>
            <span class="badge b-gray">SKU ${U.esc(p.sku)}</span>
            ${out ? '<span class="badge b-red">SOLD OUT</span>' : ''}
          </div>
          <h1>${U.esc(p.name)}</h1>
          <div class="pd-price">${p.promoPrice ? `<span class="old">${U.rp(p.price)}</span>` : ''}${U.rp(p.promoPrice || p.price)} <span class="muted" style="font-size:14px;font-weight:600">/ ${U.esc(p.unit)}</span></div>
          <div class="p-stock ${out ? 'out' : p.stock <= p.minStock ? 'low' : 'in'}" style="font-size:13.5px">
            ${out ? '❌ SOLD OUT — stok habis, pesanan tidak dapat dibuat' : p.stock <= p.minStock ? `⚠️ Hampir habis — sisa ${p.stock} ${p.unit}` : `✅ Stok tersedia: ${p.stock} ${p.unit}`}</div>
          <p class="pd-desc">${U.esc(p.description)}</p>
          <div class="pd-specs">
            <div class="sp"><div class="l">Dijual oleh</div><div class="v">${p.vendorId && s.settings.features.multiVendor ? '🤝 ' + U.esc(p.vendor) : U.esc(s.settings.storeName)}</div></div>
            <div class="sp"><div class="l">Minimal pesan</div><div class="v">${p.step} ${U.esc(p.unit)}</div></div>
            <div class="sp"><div class="l">Kelipatan</div><div class="v">${p.step} ${U.esc(p.unit)}</div></div>
            ${p.harvestDate ? `<div class="sp"><div class="l">Panen</div><div class="v">${U.dtDate(p.harvestDate)}</div></div>` : ''}
            ${p.expiryDate ? `<div class="sp"><div class="l">Baik digunakan s.d.</div><div class="v">${U.dtShort(p.expiryDate)}</div></div>` : ''}
          </div>
          <div class="qty-row">
            ${out ? '<span class="badge b-red" style="font-size:12.5px">Produk tidak dapat dipesan</span>' : App.ui.stepper('pd', qty, { min: 0, step: p.step })}
            ${out ? '' : `<span class="qty-unit" id="pd-estim">≈ ${U.rp((p.promoPrice || p.price) * qty)}</span>`}
          </div>
          <div class="pd-actions">
            <button class="btn btn-primary" id="pd-add" ${out ? 'disabled aria-disabled="true"' : ''} style="flex:1;min-width:170px">${out ? '🚫 SOLD OUT — tidak bisa dipesan' : U.icon('cart') + ' Masukkan Keranjang'}</button>
            ${s.settings.features.wishlist ? `<button class="btn btn-outline" onclick="App.storefront.wishlist.toggle('${p.id}');App.router.render()">${fav ? '❤️ Wishlist' : '🤍 Wishlist'}</button>` : ''}
            <a class="btn btn-ghost" href="${U.waLink(s.settings.whatsapp, 'Halo, saya mau tanya produk ' + p.name)}" target="_blank" rel="noopener">${U.waIcon()} Tanya</a>
          </div>
          <p class="small muted mt8">🚚 ${U.esc(s.settings.delivery.cutoffNote)} Gratis ongkir belanja ${U.rp(s.settings.delivery.freeOngkirMin)}.</p>
        </div>
      </div>
      ${related.length ? `<section class="section"><div class="sec-head"><h2>Produk Serupa</h2></div>${App.pcard.grid(related)}</section>` : ''}
    </div>`;
  }
  function after(r){
    const p = App.db.state.products.find(x => x.id === r.segs[1]);
    if (!p) return;
    window.App._qtyHandlers = window.App._qtyHandlers || {};
    App._qtyHandlers['pd'] = dir => {
      const nv = qty + dir * p.step;
      if (nv < 1 || nv > p.stock) return;
      qty = nv;
      document.querySelector('.qty-row .qv').textContent = qty;
      document.getElementById('pd-estim').textContent = '≈ ' + U.rp((p.promoPrice || p.price) * qty);
    };
    document.getElementById('pd-add').addEventListener('click', () => {
      const res = App.cart.add(p.id, qty);
      if (res.ok){ App.ui.toast(`${p.name} (${qty} ${p.unit}) masuk keranjang 🛒`); App.chrome.updateBadges(); }
      else App.ui.toast(res.msg, 'err');
    });
  }
  return { render, after };
})();
