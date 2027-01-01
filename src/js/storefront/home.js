/* home.js — beranda storefront (konten hero/fitur dari Manajemen Website) */
App.views = App.views || {};
App.views.home = (function(){
  const U = App.util;
  function render(){
    const s = App.db.state;
    const st = s.settings;
    const w = st.website || {};
    const prods = App.storefront.visibleProducts();   /* kategori nonaktif → produk ikut disembunyikan (v0.9.6) */
    const flash = st.features.flashSale ? prods.filter(p => p.isFlash || p.promoPrice) : [];
    const news = [...prods].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10);
    const best = [...prods].sort((a, b) => (b.sold || 0) - (a.sold || 0)).slice(0, 10);
    const cats = App.storefront.activeCats();   /* hanya kategori aktif (v0.9.6) */
    const bundles = (s.settings.priceBundles || []).filter(b => b.active)
      .map(b => ({ ...b, n: (b.mode === 'custom' || b.mode === 'pwyw')
        ? prods.filter(p => (b.productIds || []).includes(p.id)).length
        : prods.filter(p => { const pr = p.promoPrice || p.price; return pr >= (b.minPrice || 0) && pr <= b.maxPrice; }).length }))
      .filter(b => b.n > 0);
    const heroBadge = w.heroBadge || ('Gratis ongkir belanja ' + U.rp(st.delivery.freeOngkirMin));
    /* Menu Hari Ini (v0.10.0) — resep unggulan bergilir harian */
    const rec = (App.recipes && App.recipes.list().length) ? App.recipes.ofTheDay() : null;
    const recHtml = rec ? (() => {
      const y = App.recipes.ytId(rec.videoUrl);
      const its = App.recipes.itemsOf(rec);
      const price = App.recipes.priceOf(rec);
      const nAvail = App.recipes.availOf(rec);
      const nBelum = its.filter(it => !it.productId || !it.p).length;
      return `
      <section class="section">
        <div class="sec-head"><h2>🍳 Menu Hari Ini</h2><a class="link-all" href="#/resep">Semua resep →</a></div>
        <div class="panel" style="display:flex;gap:16px;flex-wrap:wrap;padding:16px">
          <div onclick="App.router.go('/resep/${rec.id}')" style="width:168px;min-width:140px;cursor:pointer;position:relative;border-radius:12px;overflow:hidden;background:var(--brand-softer);aspect-ratio:1;display:flex;align-items:center;justify-content:center;font-size:56px">
            ${y ? `<img src="${App.recipes.ytThumb(y)}" alt="" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" onerror="this.remove()">
                   <span style="position:absolute;width:44px;height:44px;border-radius:50%;background:rgba(255,0,0,.92);display:flex;align-items:center;justify-content:center;color:#fff;font-size:18px;padding-left:3px">▶</span>`
                 : U.esc(rec.emoji || '🍳')}
          </div>
          <div style="flex:1;min-width:230px">
            <h3 style="font-size:17px;margin:0 0 2px">${U.esc(rec.title)} ${y ? '<span class="badge b-gray">🎬 video</span>' : ''}</h3>
            <div class="tiny muted">⏱ ${rec.timeMinutes || '—'} menit · 🍽 ${rec.servings || '—'} porsi · ${its.length} bahan (${nAvail} di toko)</div>
            ${rec.description ? `<p class="small muted mt8" style="margin-top:6px">${U.esc(rec.description)}</p>` : ''}
            <div class="small mt8" style="margin-top:8px;display:flex;flex-wrap:wrap;gap:5px">
              ${its.slice(0, 6).map(it => `<span class="chip" style="font-size:11.5px${it.p ? '' : ';opacity:.65'}">${it.p ? it.p.emoji + ' ' + U.esc(App.recipes.labelOf(it)) : '🧺 ' + U.esc(App.recipes.labelOf(it))}</span>`).join('')}${its.length > 6 ? '<span class="tiny muted" style="align-self:center">…</span>' : ''}
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px">
              <button class="btn btn-primary" onclick="App.recipes.buyAll('${rec.id}')">🛒 Beli Bahan yang Tersedia${price ? ' — ' + U.rp(price) : ''}</button>
              <a class="btn btn-outline" href="#/resep/${rec.id}">Lihat Resep →</a>
              ${nAvail < its.length - nBelum ? '<span class="tiny" style="color:var(--warn)">⚠ sebagian bahan di toko sedang habis</span>' : ''}
            </div>
          </div>
        </div>
      </section>`;
    })() : '';
    /* Video Masak Lainnya (v0.11.1) — pelanggan bisa menonton video resep
       lain selain menu pilihan harian */
    const vidsHtml = (App.recipes && App.recipes.otherVideos(rec && rec.id, 10)) ? `
      <section class="section">
        <div class="sec-head"><h2>🎬 Video Masak Lainnya</h2><a class="link-all" href="#/resep">Semua resep →</a></div>
        ${App.recipes.otherVideos(rec && rec.id, 10)}
      </section>` : '';
    return `
    <div class="wrap">
      <section class="hero" aria-label="Promo utama">
        <span class="deco">${U.esc(w.deco1 || '🥕')}</span><span class="deco2">${U.esc(w.deco2 || '🍅')}</span>
        <h1>${U.esc(w.heroTitle || st.tagline)}</h1>
        <p>${U.esc(w.heroSubtitle || st.tagline)} — ${U.esc(st.delivery.cutoffNote)}</p>
        <div class="hero-cta">
          <a class="btn btn-accent" href="${U.esc(w.heroCtaLink || '#/katalog')}">${U.esc(w.heroCta || 'Mulai Belanja')}</a>
          ${w.heroCta2 ? `<a class="btn" style="background:rgba(255,255,255,.14);color:#fff" href="${U.esc(w.heroCta2Link || '#/katalog')}">${U.esc(w.heroCta2)}</a>` : ''}
        </div>
        <div class="pill">🚚 ${U.esc(heroBadge)}</div>
      </section>

      ${recHtml}

      ${vidsHtml}

      <section class="section">
        <div class="sec-head"><h2>Kategori</h2><a class="link-all" href="#/katalog">Semua produk →</a></div>
        <div class="cat-scroll">
          ${cats.map((c, i) => `<div class="cat-card" onclick="App.router.go('/katalog?cat=${c.id}')">
            <div class="cc cgrad-${i + 1}">${U.catArt(c)}</div><div class="cn">${U.esc(c.name)}</div></div>`).join('')}
        </div>
      </section>

      ${bundles.length ? `<section class="section">
        <div class="sec-head"><h2>🎁 Paket Hemat</h2></div>
        <div class="cat-scroll">
          ${bundles.map(b => `<div class="cat-card" onclick="App.router.go('/katalog?bundle=${b.id}')">
            <div class="cc cgrad-2">${b.emoji}</div><div class="cn">${U.esc(b.label)}</div>
            <div class="tiny muted" style="text-align:center;margin-top:2px">${b.n} produk${b.mode === 'pwyw' ? ' · 💝 seikhlasnya' : ''}</div></div>`).join('')}
        </div>
      </section>` : ''}

      ${flash.length ? `<section class="section">
        <div class="sec-head"><h2>⚡ Flash &amp; Promo Hari Ini</h2><a class="link-all" href="#/katalog?sort=promo">Semua promo →</a></div>
        ${App.pcard.strip(flash.slice(0, 8))}
      </section>` : ''}

      <section class="section">
        <div class="sec-head"><h2>Produk Terlaris 🔥</h2></div>
        ${App.pcard.grid(best)}
      </section>

      <section class="section">
        <div class="sec-head"><h2>Baru Tiba ✨</h2></div>
        ${App.pcard.grid(news.slice(0, 5))}
      </section>

      ${(s.packages || []).filter(pk => pk.active).length ? `<section class="section">
        <div class="sec-head"><h2>📅 Paket Langganan Belanja</h2><a class="link-all" href="#/langganan">Kelola langganan →</a></div>
        <div class="pgrid">
          ${(s.packages || []).filter(pk => pk.active).map(pk => {
            const items = (pk.items || []).map(it => { const pr = s.products.find(x => x.id === it.productId); return pr ? `${pr.emoji} ${U.esc(pr.name)} ×${it.qty}` : ''; }).filter(Boolean);
            return `<article class="pcard" onclick="App.router.go('/langganan')">
              <div class="p-art cgrad-8" style="font-size:44px;display:flex;align-items:center;justify-content:center">${pk.emoji}</div>
              <div class="p-body">
                <div class="p-name" style="min-height:auto">${U.esc(pk.name)}</div>
                <div class="p-price">${U.rp(pk.price)}<span class="p-unit"> / ${pk.frequency}</span></div>
                <div class="p-unit" style="margin:4px 0">${items.slice(0, 3).join(' • ')}${items.length > 3 ? '…' : ''}</div>
                <div class="p-add"><button class="btn btn-primary" onclick="App.storefront.subsPage('${pk.id}');event.stopPropagation()">📅 Berlangganan</button></div>
              </div>
            </article>`; }).join('')}
        </div>
      </section>` : ''}

      <section class="section" id="tentang">
        <div class="panel" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;padding:20px">
          ${(w.features || []).map(f => `
            <div><div style="font-size:26px">${U.esc(f.emoji)}</div><b style="display:block;margin:4px 0 2px">${U.esc(f.title)}</b><span class="small muted">${U.esc(f.desc)}</span></div>`).join('')}
        </div>
        ${w.about ? `<div class="panel mt16" style="padding:20px">
          <h3 style="font-size:16px;margin-bottom:8px">Tentang ${U.esc(st.storeName)}</h3>
          <p class="small muted" style="max-width:70ch">${U.esc(w.about)}</p>
        </div>` : ''}
      </section>
    </div>`;
  }
  return { render };
})();
