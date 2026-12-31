/* main.js — boot aplikasi AND-MKT-001 */
(async function boot(){
  const view = document.getElementById('view');
  const state = App.db.init();
  if (!state){
    view.innerHTML = `<div class="wrap"><div class="empty" style="padding-top:90px">
      <div class="e-ico" style="font-size:52px">🥬</div><h3>Menyiapkan toko…</h3>
      <p class="muted small">Memuat data demo pertama kali (seed sintetis).</p></div></div>`;
    const seeded = await App.seed.run();
    App.db.adopt(seeded);
  }
  /* data lama (pra-v0.9.0): beri default Paket Serba Harga sekali saja;
     pra-v0.9.1: "serba 5 ribu" = harga PAS 5 ribu (bukan di bawahnya) — paket seed
     pertama diberi minPrice = maxPrice, sisanya mode "hingga";
     pra-v0.9.2: paket diberi mode isi ('auto' harga | 'custom' pilihan manual)
     + productIds kosong (kategori tanpa imageUrl tetap aman — fallback emoji) */
  if (App.db.state.settings && !App.db.state.settings.priceBundles){
    App.db.state.settings.priceBundles = structuredClone(App.cfg.DEFAULT_PRICE_BUNDLES);
    App.db.save();
  } else if (App.db.state.settings && Array.isArray(App.db.state.settings.priceBundles)){
    let changed = false;
    for (const b of App.db.state.settings.priceBundles){
      if (b.minPrice === undefined){
        b.minPrice = (b.id === 'pb1') ? b.maxPrice : 0;
        changed = true;
      }
      if (b.mode === undefined){ b.mode = 'auto'; changed = true; }
      if (!Array.isArray(b.productIds)){ b.productIds = []; changed = true; }
    }
    if (changed) App.db.save();
  }
  /* data lama (pra-v0.9.6): kategori tanpa properti active → dianggap aktif */
  if (Array.isArray(App.db.state.categories)){
    let catChanged = false;
    for (const c of App.db.state.categories){
      if (c.active === undefined){ c.active = true; catChanged = true; }
    }
    if (catChanged) App.db.save();
  }
  /* tema mengikuti Pengaturan → Tampilan (mode: light/dark/system) */
  App.brands.apply();
  App.router.start();

  /* PWA: daftarkan service worker (hanya via http/https — bukan file://) */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
    try{ navigator.serviceWorker.register('./sw.js'); }catch(e){ /* abaikan */ }
  }
  /* PWA: tangkap prompt instal untuk tombol "Instal Aplikasi" */
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    window.App._installEvt = e;
    const b = document.getElementById('install-btn');
    if (b) b.classList.remove('hidden');
  });
  window.App.installNow = async function(){
    const evt = window.App._installEvt;
    if (evt){
      evt.prompt();
      const c = await evt.userChoice;
      window.App._installEvt = null;
      const b = document.getElementById('install-btn');
      if (b) b.classList.add('hidden');
      if (c && c.outcome === 'accepted') App.ui.toast('Aplikasi terpasang di perangkat ini 📲', 'ok');
    } else {
      /* iOS Safari & browser tanpa prompt — panduan manual */
      const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
      App.ui.open('Instal Aplikasi di Perangkat Ini', `
        <div class="center" style="font-size:44px">📲</div>
        <p class="small muted mt8" style="text-align:center">${isIOS
          ? 'Di iPhone/iPad: buka <b>Share</b> (ikon kotak dengan panah ke atas) → pilih <b>"Add to Home Screen"</b> / <b>"Tambahkan ke Layar Utama"</b>.'
          : 'Buka menu browser (<b>⋮</b>) → pilih <b>"Install app"</b> / <b>"Pasang aplikasi"</b> / <b>"Add to Home Screen"</b>.'}</p>
        <p class="tiny muted center mt8">Setelah terpasang, aplikasi terbuka seperti aplikasi biasa (layar penuh, ikon sendiri) dan tetap bisa dipakai offline-ringan.</p>`,
        `<button class="btn btn-primary" onclick="App.ui.close()">Mengerti</button>`);
    }
  };

  /* sinkronisasi cloud: tarik bila versi cloud lebih baru (non-blocking) */
  try{ App.sync.boot(); }catch(e){ console.warn('[sync]', e); }
})();
