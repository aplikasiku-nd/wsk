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
  /* tema mengikuti Pengaturan → Tampilan (mode: light/dark/system) */
  App.brands.apply();
  App.router.start();
})();
