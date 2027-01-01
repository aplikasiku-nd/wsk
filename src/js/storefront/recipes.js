/* recipes.js — Menu Hari Ini & Resep Masak (v0.10.0)
   Resep = konten pemasaran yang bahan-bahannya TERHUBUNG ke produk toko:
   satu klik "Beli Semua Bahan" memasukkan seluruh bahan ke keranjang.
   - Rotasi harian deterministik (1 unggulan per hari), prioritas resep yang
     bahannya tersedia (stok cukup & produk aktif).
   - Video resep: URL YouTube ditempel Owner — diurai otomatis untuk embed
     (thumbnail → klik untuk memutar, hemat kuota); selain YouTube → tombol
     tautan eksternal. Video TIDAK diupload (cukup URL). */
App.recipes = (function(){
  const U = App.util;

  function all(){ return App.db.state.recipes || []; }
  function list(){ return all().filter(r => r.active !== false); }
  function byId(id){ return all().find(r => r.id === id); }
  function prod(id){ return App.db.state.products.find(p => p.id === id); }

  /* ---- YouTube ---- */
  function ytId(url){
    const m = String(url || '').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
    return m ? m[1] : null;
  }
  const ytThumb = id => 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
  const ytEmbed = id => 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';

  /* ---- bahan & harga ---- */
  function itemsOf(r){
    return (r.items || []).map(it => ({ ...it, p: prod(it.productId) }));
  }
  function priceOf(r){
    return itemsOf(r).reduce((t, it) => {
      if (!it.p || it.p.active === false || App.storefront.catHidden(it.p)) return t;
      return t + (it.p.promoPrice || it.p.price) * it.qty;
    }, 0);
  }
  function availOf(r){
    return itemsOf(r).filter(it => it.p && it.p.active && !App.storefront.catHidden(it.p) && it.p.stock >= it.qty).length;
  }
  function isReady(r){ const n = (r.items || []).length; return n > 0 && availOf(r) === n; }

  /* ---- rotasi harian deterministik (hari-of-tahun lokal) ---- */
  function dayIndex(){
    const d = new Date();
    return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  }
  function ofTheDay(){
    const act = list();
    if (!act.length) return null;
    const ready = act.filter(isReady);
    const pool = ready.length ? ready : act;          /* semua stok habis → tetap tampil pilihan terbaik */
    return pool[dayIndex() % pool.length];
  }

  /* ---- aksi ---- */
  function buyAll(id){
    const r = byId(id);
    if (!r) return;
    let ok = 0; const fail = [];
    for (const it of (r.items || [])){
      const res = App.cart.add(it.productId, it.qty);
      if (res.ok) ok++;
      else fail.push((prod(it.productId) || {}).name || it.productId);
    }
    if (ok){ App.ui.toast(`${ok} bahan masuk keranjang 🛒`); App.router.go('/keranjang'); }
    if (fail.length) App.ui.toast('Dilewati (stok habis / tidak tersedia): ' + fail.slice(0, 3).join(', ') + (fail.length > 3 ? '…' : ''), 'warn');
    if (ok) App.router.render();
    else if (!fail.length) App.ui.toast('Resep ini belum memiliki bahan.', 'warn');
  }
  /* klik thumbnail → ganti dengan iframe YouTube (autoplay) */
  function play(id){
    const box = document.getElementById('rv-' + id);
    const r = byId(id);
    const y = r && ytId(r.videoUrl);
    if (box && y) box.innerHTML = `<iframe src="${ytEmbed(y)}" title="Video resep ${U.esc(r.title)}" frameborder="0"
      allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen
      style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe>`;
  }
  return { all, list, byId, itemsOf, priceOf, availOf, isReady, ofTheDay, dayIndex, buyAll, play, ytId, ytThumb, ytEmbed };
})();

App.views = App.views || {};

/* ---------- halaman daftar resep #/resep ---------- */
App.views.recipes = (function(){
  const U = App.util;
  let onlyVideo = false;   /* filter: hanya resep yang punya video masak */
  function render(){
    const s = App.db.state;
    const todays = App.recipes.ofTheDay();
    const items = App.recipes.list().filter(r => !onlyVideo || App.recipes.ytId(r.videoUrl));
    const nVideo = App.recipes.list().filter(r => App.recipes.ytId(r.videoUrl)).length;
    return `
    <div class="wrap">
      <h1 style="font-size:22px;margin:14px 0 4px">🍳 Resep Masak</h1>
      <p class="muted small mb16">Menu hari ini &amp; ide masakan — bahan langsung dari toko, sekali klik belanja.</p>
      ${nVideo ? `<div class="cat-scroll" style="margin-bottom:10px">
        <button class="chip ${onlyVideo ? 'active' : ''}" onclick="App.views.recipes.toggleVideo()">🎬 Ada video (${nVideo})</button>
        ${onlyVideo ? `<button class="chip" onclick="App.views.recipes.toggleVideo()">✕ Semua resep</button>` : ''}
      </div>` : ''}
      ${!items.length ? `<div class="empty"><div class="e-ico">🍳</div><h3>Belum ada resep</h3>
        <p class="muted small mb8">${onlyVideo ? 'Belum ada resep dengan video — matikan filter di atas.' : 'Owner belum menambahkan resep — kembali lagi nanti ya.'}</p>
        <a class="btn btn-primary" href="#/katalog">Lihat Produk</a></div>` : `
      <div class="pgrid">
        ${items.map(r => {
          const y = App.recipes.ytId(r.videoUrl);
          const price = App.recipes.priceOf(r);
          const ready = App.recipes.isReady(r);
          const isToday = todays && todays.id === r.id;
          return `<article class="pcard" onclick="App.router.go('/resep/${r.id}')">
            <div class="p-art cgrad-3" style="position:relative;overflow:hidden;${y ? 'padding:0;background:#000' : 'font-size:44px;display:flex;align-items:center;justify-content:center'}">
              ${y ? `<img src="${App.recipes.ytThumb(y)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block" onerror="this.style.display='none';this.parentElement.classList.add('cgrad-3');this.parentElement.style.fontSize='44px';this.parentElement.style.display='flex';this.parentElement.style.alignItems='center';this.parentElement.style.justifyContent='center';this.parentElement.textContent='${U.esc(r.emoji || '🍳')}'">` : U.esc(r.emoji || '🍳')}
              ${isToday ? '<span class="badge b-accent" style="position:absolute;top:8px;left:8px">⭐ Menu Hari Ini</span>' : ''}
            </div>
            <div class="p-body">
              <div class="p-name">${U.esc(r.title)}</div>
              <div class="p-unit">⏱ ${r.timeMinutes || '—'} mnt · 🍽 ${r.servings || '—'} porsi · ${(r.items || []).length} bahan</div>
              <div class="p-price">${price ? U.rp(price) : '—'}<span class="p-unit"> / bahan</span></div>
              <div class="p-add"><button class="btn btn-primary" onclick="App.recipes.buyAll('${r.id}');event.stopPropagation()">🛒 Beli Bahan</button>
                <button class="btn btn-outline" onclick="App.router.go('/resep/${r.id}');event.stopPropagation()">Resep →</button></div>
              ${!ready && price ? '<div class="tiny" style="color:var(--warn)">⚠ sebagian bahan sedang habis</div>' : ''}
            </div>
          </article>`;
        }).join('')}
      </div>`}
    </div>`;
  }
  function toggleVideo(){ onlyVideo = !onlyVideo; App.router.render(); }
  return { render, toggleVideo };
})();

/* ---------- halaman detail resep #/resep/:id ---------- */
App.views.recipeDetail = (function(){
  const U = App.util;
  function render(r){
    const rec = App.recipes.byId(r.segs[1]);
    if (!rec || rec.active === false) return App.views.notFound.render();
    const s = App.db.state;
    const todays = App.recipes.ofTheDay();
    const y = App.recipes.ytId(rec.videoUrl);
    const its = App.recipes.itemsOf(rec);
    const price = App.recipes.priceOf(rec);
    const nAvail = App.recipes.availOf(rec);
    const dead = its.length - nAvail;
    return `
    <div class="wrap" style="max-width:920px">
      <div class="breadcrumb"><a href="#/">Beranda</a><span class="sep">›</span><a href="#/resep">Resep</a><span class="sep">›</span><span>${U.esc(rec.title)}</span></div>
      <div class="cart-layout">
        <div>
          ${y ? `
          <div id="rv-${rec.id}" style="position:relative;aspect-ratio:16/9;background:#000;border-radius:14px;overflow:hidden;cursor:pointer" onclick="App.recipes.play('${rec.id}')" role="button" aria-label="Putar video resep">
            <img src="${App.recipes.ytThumb(y)}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.82">
            <span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">
              <span style="width:64px;height:64px;border-radius:50%;background:rgba(255,0,0,.92);display:flex;align-items:center;justify-content:center;color:#fff;font-size:26px;padding-left:6px">▶</span>
            </span>
            <span class="tiny" style="position:absolute;bottom:8px;left:10px;color:#fff;background:rgba(0,0,0,.55);padding:3px 8px;border-radius:6px">🎬 Video masak — klik untuk memutar</span>
          </div>` : `<div class="panel center" style="padding:34px"><div style="font-size:56px">${U.esc(rec.emoji || '🍳')}</div></div>`}
          <div class="panel mt16" style="padding:20px">
            <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-start">
              <div>
                <h1 style="font-size:22px;margin:0 0 4px">${U.esc(rec.emoji || '🍳')} ${U.esc(rec.title)}
                  ${todays && todays.id === rec.id ? '<span class="badge b-accent">⭐ Menu Hari Ini</span>' : ''}</h1>
                <div class="small muted">⏱ ${rec.timeMinutes || '—'} menit · 🍽 ${rec.servings || '—'} porsi${y ? ' · 🎬 video' : ''}</div>
              </div>
            </div>
            ${rec.description ? `<p class="small muted mt8" style="margin-top:10px">${U.esc(rec.description)}</p>` : ''}
            ${(rec.steps || []).length ? `
            <h3 style="font-size:15px;margin:16px 0 10px">👨‍🍳 Cara Masak</h3>
            <ol class="small" style="padding-left:20px;line-height:1.9">
              ${rec.steps.map(st => `<li>${U.esc(st)}</li>`).join('')}
            </ol>` : ''}
            ${(!y && rec.videoUrl) ? `<a class="btn btn-outline btn-sm mt8" href="${U.esc(rec.videoUrl)}" target="_blank" rel="noopener">🎬 Tonton Video (tautan eksternal)</a>` : ''}
          </div>
        </div>
        <div>
          <div class="panel" style="padding:18px">
            <h3 style="font-size:15px;margin-bottom:12px">🧺 Bahan dari Toko (${its.length})</h3>
            ${its.map(it => {
              const p = it.p;
              const okBahan = p && p.active && !App.storefront.catHidden(p) && p.stock >= it.qty;
              const up = p ? (p.promoPrice || p.price) : 0;
              return `<div class="sum-row" style="${okBahan ? '' : 'opacity:.55'}">
                <span>${p ? `${p.emoji} ${U.esc(p.name)}` : '❓ produk tidak ditemukan'} <b>×${it.qty}</b> <span class="tiny muted">${p ? U.esc(p.unit) : ''}</span>
                  ${okBahan ? '' : ' <span class="badge b-red">habis</span>'}</span>
                <span style="display:flex;gap:8px;align-items:center">${p ? `<b>${U.rp(up * it.qty)}</b>
                  <button class="btn btn-outline btn-sm" ${okBahan ? '' : 'disabled style="opacity:.4"'} onclick="App.storefront.quickAdd('${p.id}')">+</button>` : '—'}</span>
              </div>`;
            }).join('')}
            <div class="sum-row tot" style="margin-top:10px"><span>Perkiraan total bahan</span><b>${price ? U.rp(price) : '—'}</b></div>
            ${price && rec.servings ? `<div class="tiny muted" style="margin-top:4px">≈ <b>${U.rp(Math.round(price / rec.servings))}</b> per porsi (${rec.servings} porsi)</div>` : ''}
            ${dead ? `<div class="tiny" style="color:var(--warn);margin-top:6px">⚠ ${dead} bahan sedang habis — akan dilewati saat belanja</div>` : ''}
            <button class="btn btn-primary btn-block mt16" onclick="App.recipes.buyAll('${rec.id}')">🛒 Beli Semua Bahan</button>
            <p class="tiny muted mt8 center">Bahan masuk keranjang — lanjutkan checkout seperti biasa.</p>
          </div>
          <div class="panel mt16" style="padding:16px">
            <div class="small muted center">Menu ini bergilir setiap hari dari kumpulan resep ${U.esc(s.settings.storeName)}.<br>Semua bahan segar dikirim bersama pesananmu 🥬</div>
          </div>
        </div>
      </div>
    </div>`;
  }
  return { render };
})();
