/* main.js — boot aplikasi AND-MKT-001
   v0.7.5: bila sinkronisasi cloud dikonfigurasi, data DITARIK DARI
   SUPABASE lebih dulu — perangkat baru otomatis mendapat data yang sama
   (tidak lagi seed demo lokal). App.sync.start() menjalankan push/pull
   otomatis di latar belakang. */
(async function boot(){
  const view = document.getElementById('view');
  const state = App.db.init();
  if (!state){
    view.innerHTML = `<div class="wrap"><div class="empty" style="padding-top:90px">
      <div class="e-ico" style="font-size:52px">🥬</div><h3>Menyiapkan toko…</h3>
      <p class="muted small">Memuat data lokal / cloud…</p></div></div>`;
    let cloud = null;
    if (App.sync.active()){
      try { cloud = await App.sync.pullFirst(); } catch(e){ console.warn('Pull cloud gagal, fallback seed', e); }
    }
    if (cloud){
      App.db.adoptCloud(cloud);
      App.sync.restoreCfgToState();     /* bila snapshot cloud tanpa kredensial, pakai punya perangkat */
    } else {
      App.db.adopt(await App.seed.run());
      /* seed demo JANGAN otomatis didorong — cloud mungkin berisi data asli
         (pull di atas gagal karena jaringan). Bila cloud benar-benar kosong,
         poll() akan menginisialisasi cloud dari perangkat ini. */
      if (App.sync.active()){
        App.sync.restoreCfgToState();   /* bawa kredensial perangkat ke state hasil seed */
        App.db.clearDirty();
      }
    }
  }
  /* tema mengikuti Pengaturan → Tampilan (mode: light/dark/system) */
  App.brands.apply();
  App.router.start();
  App.sync.start();
})();
