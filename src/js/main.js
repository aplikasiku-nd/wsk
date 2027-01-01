/* main.js — boot aplikasi AND-MKT-001 */
(async function boot(){
  const view = document.getElementById('view');
  const cloudOn = !!(App.cfg.CLOUD && App.cfg.CLOUD.url && App.cfg.CLOUD.anonKey && App.cfg.CLOUD.code);
  if (cloudOn) view.innerHTML = `<div class="wrap"><div class="empty" style="padding-top:90px">
    <div class="e-ico" style="font-size:52px">🥬</div><h3>Menyiapkan toko…</h3>
    <p class="muted small">Menghubungkan ke data toko di cloud.</p></div></div>`;
  const state = App.db.init();
  const fresh = !state;
  if (!state){
    if (!cloudOn) view.innerHTML = `<div class="wrap"><div class="empty" style="padding-top:90px">
      <div class="e-ico" style="font-size:52px">🥬</div><h3>Menyiapkan toko…</h3>
      <p class="muted small">Memuat data demo pertama kali (seed sintetis).</p></div></div>`;
    const seeded = await App.seed.run();
    App.db.adopt(seeded);
  }
  /* v0.9.7: antrean per-perangkat untuk pengguna data lama */
  if (!App.db.state.pendingSync){ App.db.state.pendingSync = { orders: [], accounts: [] }; App.db.save(); }
  /* v0.10.0: data lama (pra-v0.10.0) tanpa resep → beri seed resep sekali saja
     (resep yang sengaja dihapus Owner tidak diisi ulang — hanya saat belum ada propertinya) */
  if (!Array.isArray(App.db.state.recipes)){ App.db.state.recipes = structuredClone(App.cfg.DEFAULT_RECIPES); App.db.save(); }
  /* v0.10.1: resep bawaan diperbarui ke bahan ECERAN murah (Serba Rp2.000)
     + produk eceran + paket "Paket Rp2.000". Berjalan sekali per perangkat:
     - videoUrl & status aktif resep milik Owner DIPERTAHANKAN
     - resep bawaan yang sudah dihapus Owner tidak dihidupkan kembali
     - resep tambahan buatan Owner tidak disentuh */
  if (!App.db.state._recipeV2){
    const s = App.db.state;
    let changed = false;
    for (const ep of (App.cfg.DEFAULT_ECARAN_PRODUCTS || [])){
      if (!s.products.some(p => p.id === ep.id)){
        s.products.push({ ...structuredClone(ep), vendor: ep.vendor || s.settings.storeName, createdAt: new Date().toISOString() });
        changed = true;
      }
    }
    if (Array.isArray(s.recipes)){
      for (const def of (App.cfg.DEFAULT_RECIPES || [])){
        const i = s.recipes.findIndex(x => x.id === def.id);
        if (i === -1) continue;                       /* dihapus Owner → biarkan */
        const old = s.recipes[i];
        s.recipes[i] = Object.assign(structuredClone(def), {
          videoUrl: old.videoUrl || def.videoUrl,     /* video milik Owner diutamakan */
          active: old.active !== false,
          createdAt: old.createdAt || new Date().toISOString()
        });
        changed = true;
      }
    }
    if (Array.isArray(s.settings.priceBundles) && !s.settings.priceBundles.some(b => b.minPrice === 2000 && b.maxPrice === 2000)){
      s.settings.priceBundles.unshift({ id: 'pb0', label: 'Paket Rp2.000', emoji: '🪙', mode: 'auto', productIds: [], minPrice: 2000, maxPrice: 2000, active: true });
      changed = true;
    }
    s._recipeV2 = 1;
    App.db.save();
    if (changed) console.info('[migrasi] bahan resep diperbarui ke eceran Serba Rp2.000');
  }
  /* v0.11.1: resep bawaan diperbarui ke BAHAN PERSIS VIDEO — setiap bahan
     punya label sesuai video; bahan yang belum dijual di toko ditulis lepas
     (name + note, tanpa productId) → tampil "belum tersedia" di halaman
     resep. Berjalan sekali per perangkat (pola sama dengan _recipeV2):
     - videoUrl & status aktif milik Owner DIPERTAHANKAN
     - resep bawaan yang sudah dihapus Owner tidak dihidupkan kembali
     - resep tambahan buatan Owner tidak disentuh */
  if (!App.db.state._recipeV3){
    const s = App.db.state;
    if (Array.isArray(s.recipes)){
      for (const def of (App.cfg.DEFAULT_RECIPES || [])){
        const i = s.recipes.findIndex(x => x.id === def.id);
        if (i === -1) continue;                       /* dihapus Owner → biarkan */
        const old = s.recipes[i];
        s.recipes[i] = Object.assign(structuredClone(def), {
          videoUrl: old.videoUrl || def.videoUrl,     /* video milik Owner diutamakan */
          active: old.active !== false,
          createdAt: old.createdAt || new Date().toISOString()
        });
      }
      App.db.save();
      console.info('[migrasi] bahan resep bawaan diperbarui ke daftar bahan persis video (v0.11.1)');
    }
    App.db.state._recipeV3 = 1;
    App.db.save();
  }
  /* v0.12.0: data lama tanpa flag freshAdjust → dianggap AKTIF (modul
     produk segar: timbang aktual, penggantian, pembatalan item) */
  if (App.db.state.settings && App.db.state.settings.features && App.db.state.settings.features.freshAdjust === undefined){
    App.db.state.settings.features.freshAdjust = true;
    App.db.save();
  }
  /* v0.13.0: buku kas — pesanan yang sudah SELESAI sebelum pembaruan ini
     belum sempat tercatat otomatis → catat sekali (backfill, urut waktu
     capai-selesai). Pesanan baru mencatat otomatis saat transisi selesai. */
  if (!App.db.state._cashInit){
    const s = App.db.state;
    if (!Array.isArray(s.cashflow)) s.cashflow = [];
    let n = 0;
    for (const o of s.orders){
      if (o.status === 'selesai' && !o.cashLogged){
        App.orders.logCashIn(o, o.source === 'pos' ? 'pos' : 'order');
        const h = (o.statusHistory || []).find(x => x.status === 'selesai');
        const last = s.cashflow[0];
        if (h && last) last.at = h.at;       /* pakai waktu pesanan selesai, urut riwayat */
        n++;
      }
    }
    if (n) console.info('[migrasi] ' + n + ' pesanan selesai tercatat ke buku kas (sekali saja)');
    s._cashInit = 1;
    App.db.save();
  }
  /* v0.14.0: buku alamat pelanggan — alamat lama (string) menjadi entri
     "Alamat Utama" di daftar alamat; slot kuota default diisi kosong */
  if (App.db.state.settings && App.db.state.settings.delivery && App.db.state.settings.delivery.slotQuota === undefined){
    App.db.state.settings.delivery.slotQuota = {};
    App.db.save();
  }
  for (const c of (App.db.state.customers || [])){
    if (!Array.isArray(c.addresses) && c.address && c.address !== '—' && c.address.length >= 8){
      c.addresses = [{ id: App.util.uid(), label: 'Alamat Utama', address: c.address, isDefault: true }];
    }
  }
  /* v0.15.0: data lama → beri seed supplier & lokasi + wadah pembelian/opname */
  if (!App.db.state._buyV1){
    const s = App.db.state;
    if (!Array.isArray(s.suppliers)) s.suppliers = structuredClone(App.cfg.DEFAULT_SUPPLIERS || []);
    if (!Array.isArray(s.locations)) s.locations = structuredClone(App.cfg.DEFAULT_LOCATIONS || []);
    if (!Array.isArray(s.purchases)) s.purchases = [];
    if (!Array.isArray(s.opnames)) s.opnames = [];
    s._buyV1 = 1;
    App.db.save();
    console.info('[migrasi] modul pembelian & gudang siap (supplier & lokasi diisi sekali)');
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
  /* v0.9.7 — CLOUD STOREFRONT: pengunjung baru (termasuk mode samar) otomatis
     tersambung ke data toko Owner; perangkat lama diminta lewat banner. */
  try{ if (cloudOn) await App.sync.autoConnect(fresh); }catch(e){ console.warn('[sync]', e); }
  /* tema mengikuti Pengaturan → Tampilan (mode: light/dark/system) */
  App.brands.apply();
  App.router.start();

  /* v0.9.7: deteksi akun demo berpassword default pada data toko yang sudah
     publik (cloud storefront) → tampilkan peringatan di dashboard admin */
  if (cloudOn && App.sync.linked()){
    try{
      const DEMO = { 'owner@warungsayurkita.id': 1, 'admin@warungsayurkita.id': 1, 'kasir@warungsayurkita.id': 1, 'gudang@warungsayurkita.id': 1 };
      const risky = (App.db.state.users || []).find(u => u && DEMO[String(u.email || '').toLowerCase()] && ['owner','admin','kasir','gudang'].includes(u.role));
      if (risky){
        const h = await App.util.sha256('sayur123:' + risky.email.toLowerCase());
        if (h === risky.pwHash) window.App._demoPwRisk = true;
      }
    }catch(e){ /* abaikan */ }
  }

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
