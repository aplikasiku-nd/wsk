/* pcard.js — komponen kartu produk dipakai beranda/katalog/detail-terkait */
App.pcard = (function(){
  const U = App.util;
  function card(p){
    const s = App.db.state.settings;
    const cat = App.db.state.categories.find(c => c.id === p.categoryId);
    const catIdx = parseInt((p.categoryId || 'c0').slice(1), 10) || 0;
    const soldOut = p.stock <= 0;
    const off = p.promoPrice ? Math.round((1 - p.promoPrice / p.price) * 100) : 0;
    const fav = App.storefront.wishlist.has(p.id);
    const out = soldOut || !p.active;
    return `<article class="pcard" data-pid="${p.id}" onclick="App.router.go('/produk/${p.id}')" aria-label="${U.esc(p.name)}">
      <div class="p-art cgrad-${catIdx}">
        ${out ? '' : ''}
        ${p.imageUrl ? `<img class="p-img" src="${p.imageUrl}" alt="${U.esc(p.name)}" loading="lazy">` : `<span class="pe">${p.emoji}</span>`}
        <div class="p-badges">
          ${p.isFlash && s.features.flashSale ? '<span class="badge-flash">⚡ FLASH</span>' : ''}
          ${off ? `<span class="badge-off">-${off}%</span>` : ''}
          ${p.isNew && !off ? '<span class="badge-new">BARU</span>' : ''}
        </div>
        ${s.features.wishlist ? `<button class="p-fav ${fav ? 'on' : ''}" aria-label="Wishlist" onclick="App.storefront.wishlist.toggle('${p.id}');event.stopPropagation()">${fav ? '❤️' : '🤍'}</button>` : ''}
        ${out ? '<div style="position:absolute;inset:0;background:rgba(255,255,255,.55);display:flex;align-items:center;justify-content:center;font-weight:800;color:#4B5563;font-size:13px">Stok Habis</div>' : ''}
      </div>
      <div class="p-body">
        <div class="p-name">${U.esc(p.name)}</div>
        <div class="p-price">${p.promoPrice ? `<span class="old">${U.rp(p.price)}</span>` : ''}${U.rp(p.promoPrice || p.price)}</div>
        <div class="p-unit">per ${U.esc(p.unit)}${cat ? ` • ${U.esc(cat.name)}` : ''}${(App.db.state.settings.features.multiVendor && p.vendorId) ? ` • <b style="color:var(--brand)">🤝 ${U.esc(p.vendor)}</b>` : ''}</div>
        <div class="p-stock ${out ? 'out' : p.stock <= p.minStock ? 'low' : 'in'}">${out ? 'Habis' : p.stock <= p.minStock ? `Sisa ${p.stock} ${p.unit}` : 'Stok tersedia'}</div>
        <div class="p-add"><button class="btn btn-primary" ${out ? 'disabled' : ''}
          onclick="App.storefront.quickAdd('${p.id}');event.stopPropagation()">${U.icon('cart')}+ Keranjang</button></div>
      </div>
    </article>`;
  }
  function grid(list){ return list.length ? `<div class="pgrid">${list.map(card).join('')}</div>`
    : `<div class="empty"><div class="e-ico">🧺</div><h3>Produk tidak ditemukan</h3><p>Contoh: cari "sayur", "beras", atau pilih kategori lain.</p></div>`; }
  function strip(list){ return `<div class="flash-strip">${list.map(card).join('')}</div>`; }
  return { card, grid, strip };
})();
