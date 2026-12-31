/* pcard.js — komponen kartu produk dipakai beranda/katalog/detail-terkait.
   ctx.pwyw (v0.9.3): produk dalam "Paket Bayar Seikhlasnya" — harga tertera
   hanya referensi; pelanggan mengetik harga sendiri lewat modal. */
App.pcard = (function(){
  const U = App.util;
  function card(p, ctx={}){
    const s = App.db.state.settings;
    const cat = App.db.state.categories.find(c => c.id === p.categoryId);
    const catIdx = parseInt((p.categoryId || 'c0').slice(1), 10) || 0;
    const soldOut = p.stock <= 0;
    const off = p.promoPrice ? Math.round((1 - p.promoPrice / p.price) * 100) : 0;
    const fav = App.storefront.wishlist.has(p.id);
    const out = soldOut || !p.active;
    const pwyw = !!ctx.pwyw;
    const listed = p.promoPrice || p.price;
    const href = pwyw && ctx.bundleId ? `/produk/${p.id}?bundle=${ctx.bundleId}` : `/produk/${p.id}`;
    return `<article class="pcard" data-pid="${p.id}" onclick="App.router.go('${href}')" aria-label="${U.esc(p.name)}">
      <div class="p-art cgrad-${catIdx}">
        ${p.imageUrl ? `<img class="p-img" src="${p.imageUrl}" alt="${U.esc(p.name)}" loading="lazy">` : `<span class="pe">${p.emoji}</span>`}
        <div class="p-badges">
          ${pwyw ? '<span class="badge-pwyw">💝 SEIKHLASNYA</span>' : ''}
          ${p.isFlash && s.features.flashSale && !pwyw ? '<span class="badge-flash">⚡ FLASH</span>' : ''}
          ${off && !pwyw ? `<span class="badge-off">-${off}%</span>` : ''}
          ${p.isNew && !off && !pwyw ? '<span class="badge-new">BARU</span>' : ''}
        </div>
        ${s.features.wishlist ? `<button class="p-fav ${fav ? 'on' : ''}" aria-label="Wishlist" onclick="App.storefront.wishlist.toggle('${p.id}');event.stopPropagation()">${fav ? '❤️' : '🤍'}</button>` : ''}
        ${out ? '<div class="soldout-ov"><span>SOLD OUT</span></div>' : ''}
      </div>
      <div class="p-body">
        <div class="p-name">${U.esc(p.name)}</div>
        ${pwyw
          ? `<div class="p-price pw">Seikhlasnya <span class="muted" style="font-size:12px;font-weight:600">· tertera ${U.rp(listed)}</span></div>
             <div class="p-unit pw-hint">Ketik harga sendiri saat memesan 💝</div>`
          : `<div class="p-price">${p.promoPrice ? `<span class="old">${U.rp(p.price)}</span>` : ''}${U.rp(listed)}</div>`}
        <div class="p-unit">per ${U.esc(p.unit)}${cat ? ` • ${U.esc(cat.name)}` : ''}${(s.features.multiVendor && p.vendorId) ? ` • <b style="color:var(--brand)">🤝 ${U.esc(p.vendor)}</b>` : ''}</div>
        <div class="p-stock ${out ? 'out' : p.stock <= p.minStock ? 'low' : 'in'}">${out ? '❌ SOLD OUT — stok habis' : p.stock <= p.minStock ? `Sisa ${p.stock} ${p.unit}` : 'Stok tersedia'}</div>
        <div class="p-add"><button class="btn btn-primary" ${out ? 'disabled aria-disabled="true"' : ''}
          onclick="${pwyw ? `App.pcard.pwywModal('${p.id}')` : `App.storefront.quickAdd('${p.id}')`};event.stopPropagation()">${out ? 'SOLD OUT' : pwyw ? '💝 Seikhlasnya' : U.icon('cart') + '+ Keranjang'}</button></div>
      </div>
    </article>`;
  }
  function grid(list, ctx={}){ return list.length ? `<div class="pgrid">${list.map(p => card(p, ctx)).join('')}</div>`
    : `<div class="empty"><div class="e-ico">🧺</div><h3>Produk tidak ditemukan</h3><p>Contoh: cari "sayur", "beras", atau pilih kategori lain.</p></div>`; }
  function strip(list){ return `<div class="flash-strip">${list.map(p => card(p)).join('')}</div>` }

  /* ---------- modal "Bayar Seikhlasnya" (v0.9.3) — pelanggan ketik harga sendiri ---------- */
  function pwywModal(productId){
    const p = App.db.state.products.find(x => x.id === productId);
    if (!p) return;
    if (p.stock <= 0 || !p.active) return App.ui.toast('Stok habis — produk tidak bisa dipesan.', 'err');
    const listed = p.promoPrice || p.price;
    let q = 1;
    App.ui.open('💝 Bayar Seikhlasnya — ' + U.esc(p.name), `
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
        ${U.thumb(p, 44)}
        <div><b class="small">${U.esc(p.name)}</b>
          <div class="tiny muted">harga tertera ${U.rp(listed)} / ${U.esc(p.unit)} — hanya referensi</div></div>
      </div>
      <div class="field"><label>Harga yang kamu bayar per ${U.esc(p.unit)} (Rp) <span class="req">*</span></label>
        <input class="input" type="number" id="pw-price" min="0" step="500" value="${listed}" inputmode="numeric" style="font-size:18px;font-weight:800;max-width:240px">
        <div class="hint">Ketik harga sesuai keikhlasanmu — boleh lebih atau kurang dari harga tertera; <b>0 = gratis</b>.</div></div>
      <div class="qty-row mt8">
        ${App.ui.stepper('pw', q, { min: 0, step: p.step })}
        <span class="qty-unit" id="pw-estim">≈ ${U.rp(listed * q)}</span>
      </div>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.pcard.pwywConfirm('${p.id}')">🛒 Masukkan Keranjang</button>`);
    window.App._qtyHandlers = window.App._qtyHandlers || {};
    App._qtyHandlers['pw'] = dir => {
      const nv = q + dir * p.step;
      if (nv < 1 || nv > p.stock) return;
      q = nv;
      document.querySelector('#modal-root .qty-row .qv').textContent = q;
      pwywEstimate(p, q);
    };
    const inp = document.getElementById('pw-price');
    inp.addEventListener('input', () => pwywEstimate(p, q));
    inp.focus();
  }
  function pwywEstimate(p, q){
    const el = document.getElementById('pw-estim');
    const v = parseInt(document.getElementById('pw-price').value, 10);
    if (el) el.textContent = '≈ ' + U.rp((isNaN(v) ? 0 : Math.max(0, v)) * q);
  }
  function pwywConfirm(productId){
    const p = App.db.state.products.find(x => x.id === productId);
    if (!p) return;
    const raw = document.getElementById('pw-price').value;
    if (raw === '') return App.ui.toast('Ketik dulu harga yang kamu bayar (0 = gratis).', 'err');
    const price = parseInt(raw, 10);
    if (isNaN(price) || price < 0) return App.ui.toast('Harga tidak valid — masukkan angka ≥ 0.', 'err');
    const q = parseInt(document.querySelector('#modal-root .qty-row .qv').textContent, 10) || 1;
    const res = App.cart.add(p.id, q, { price });
    if (!res.ok) return App.ui.toast(res.msg, 'err');
    App.ui.close();
    App.ui.toast(`${p.name} (${q} ${p.unit}) seikhlasnya ${price === 0 ? 'GRATIS 🎁' : U.rp(price)} — masuk keranjang 💝`);
    App.chrome.updateBadges();
  }
  return { card, grid, strip, pwywModal, pwywConfirm };
})();
