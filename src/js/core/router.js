/* router.js — hash router + guard akses */
App.router = (function(){
  let current = { path: '/', params: {}, segs: [] };
  function parse(){
    const h = location.hash || '#/';
    const [path, qs] = h.slice(1).split('?');
    const segs = path.split('/').filter(Boolean);
    const params = {};
    if (qs) for (const kv of qs.split('&')){ const [k, v] = kv.split('='); params[k] = decodeURIComponent(v || ''); }
    return { path: path || '/', segs, params };
  }
  function go(path){ location.hash = '#' + path; }
  /* resolusi view dari segmen */
  function resolve(r){
    const [a, b] = r.segs;
    const V = App.views;
    if (a === 'admin'){
      if (!b) return { view: V.adminDashboard, path: '/admin' };
      const map = { pesanan: V.adminOrders, produk: V.adminProducts, inventori: V.adminInventory,
        pelanggan: V.adminCustomers, promosi: V.adminPromotions, resep: V.adminResep, laporan: V.adminReports,
        keuangan: V.adminKeuangan,
        pembelian: V.adminPembelian, gudang: V.adminGudang,
        pengaturan: V.adminSettings, audit: V.adminAudit, pengelola: V.adminUsers,
        kasir: V.adminPos, integrasi: V.adminIntegrasi, website: V.adminWebsite,
        vendor: V.adminVendor, settlement: V.adminSettlement, langganan: V.adminLangganan };
      const v = map[b];
      if (v) return { view: v, path: '/admin/' + b };
      return { view: V.notFound, path: null };
    }
    if (!a) return { view: V.home, path: '/' };
    const map = { katalog: V.catalog, keranjang: V.cart, checkout: V.checkout, pesanan: V.orders,
      sukses: V.success, wishlist: V.wishlist, notifikasi: V.notifs, bantuan: V.help,
      masuk: V.login, daftar: V.register, akun: V.account, produk: V.product,
      resep: V.recipes, mitra: V.mitra, langganan: V.langganan, pasang: V.pasang };
    if (a === 'produk' && b) return { view: V.product, path: '/produk' };
    if (a === 'resep' && b) return { view: V.recipeDetail, path: '/resep' };
    if (a === 'pesanan' && b) return { view: V.orderTrack, path: '/pesanan' };
    if (a === 'sukses' && b) return { view: V.success, path: '/sukses' };
    if (map[a]) return { view: map[a], path: '/' + a };
    return { view: V.notFound, path: null };
  }
  function render(){
    const r = parse();
    current = r;
    const { view, path } = resolve(r);
    const body = document.body;
    const isAdminRoute = r.segs[0] === 'admin';
    body.classList.toggle('body-admin', isAdminRoute);
    /* guard admin */
    if (isAdminRoute){
      if (!App.auth.user()){ App.ui.toast('Masuk dulu untuk mengakses dashboard.', 'warn'); return go('/masuk?next=' + encodeURIComponent(r.path)); }
      if (!App.auth.can(path)){ document.getElementById('view').innerHTML = App.views.noAccess.render(); App.chrome.hide(); return window.scrollTo(0, 0); }
    }
    if (view.access === 'user' && !App.auth.user()){
      return go('/masuk?next=' + encodeURIComponent(r.path));
    }
    App.chrome.render(isAdminRoute);
    const viewEl = document.getElementById('view');
    viewEl.innerHTML = view.render(r);
    if (view.after) view.after(r);
    window.scrollTo(0, 0);
  }
  function start(){
    window.addEventListener('hashchange', render);
    if (!location.hash) location.hash = '#/';
    render();
  }
  return { start, go, render, get current(){ return current; } };
})();
