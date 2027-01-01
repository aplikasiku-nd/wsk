/* layout.js — shell dashboard admin (sidebar + topbar), render pembungkus */
App.admin = App.admin || {};
App.admin.layout = (function(){
  const U = App.util;
  function shell(inner, crumb){
    const s = App.db.state.settings;
    const me = App.auth.user();
    const unread = App.auth.unreadCount();
    return `
    <div class="adm">
      <aside class="adm-side" id="adm-side">
        <div class="adm-brand">
          <span class="logo">${s.logoUrl ? `<img src="${s.logoUrl}" alt="logo" style="width:100%;height:100%;object-fit:contain">` : (s.logoEmoji || '🛒')}</span>
          <div><div class="b-name" data-brand="name">${U.esc(s.storeName)}</div></div>
        </div>
        <nav class="adm-nav">${navLinks()}</nav>
        <div class="adm-foot">${U.esc(me.name)} — ${App.cfg.ROLE_LABEL[me.role]}<br><span class="tiny">${U.dt(new Date().toISOString())}</span>
          <div style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.08)" class="tiny">
            Dikembangkan oleh <a href="${App.cfg.DEVELOPER.url}" target="_blank" rel="noopener" style="color:#9DBFA3;font-weight:600">${App.cfg.DEVELOPER.name}</a>
          </div></div>
      </aside>
      <div class="adm-overlay hidden" id="adm-overlay" onclick="App.admin.toggleSide()"></div>
      <div class="adm-main">
        <div class="adm-top">
          <button class="top-ico hamb" onclick="App.admin.toggleSide()" aria-label="Menu">${U.icon('grid')}</button>
          <span class="crumb">${U.esc(crumb)}</span>
          <a class="top-ico" href="#/" title="Lihat toko" aria-label="Lihat toko">${U.icon('store')}</a>
          <a class="top-ico" href="#/notifikasi" title="Notifikasi" aria-label="Notifikasi">${U.icon('bell')}${unread ? '<span class="n-dot"></span>' : ''}</a>
          <button class="top-ico" onclick="App.admin.toggleTheme()" title="Tema gelap/terang" aria-label="Ganti tema">${U.icon('gear')}</button>
        </div>
        <div class="adm-content" id="adm-content">${inner}</div>
      </div>
    </div>`;
  }
  function navLinks(){
    const cur = App.router.current.path;
    if (App.auth.role() === 'vendor'){
      const vItems = [
        ['/admin', 'chart', 'Dashboard Mitra'],
        ['/admin/produk', 'grid', 'Produk Saya'],
        ['/admin/pesanan', 'box', 'Pesanan Saya'],
        ['/admin/settlement', 'money', 'Settlement Saya']
      ];
      return `<div class="adm-sec">Portal Mitra</div>` + vItems.map(([path, ico, label]) =>
        `<a class="adm-link ${cur === path ? 'active' : ''}" href="#${path}">${U.icon(ico)} ${label}</a>`).join('');
    }
    const operasional = [
      ['/admin', 'chart', 'Dashboard'],
      ['/admin/pesanan', 'box', 'Pesanan'],
      ['/admin/kasir', 'money', 'Kasir POS'],
      ['/admin/produk', 'grid', 'Produk'],
      ['/admin/inventori', 'store', 'Inventori'],
      ['/admin/pembelian', 'truck', 'Pembelian & Supplier'],
      ['/admin/gudang', 'store', 'Gudang'],
      ['/admin/pelanggan', 'user', 'Pelanggan'],
      ['/admin/promosi', 'coupon', 'Promosi'],
      ['/admin/resep', 'flame', 'Menu & Resep'],
      ['/admin/vendor', 'store', 'Manajemen Vendor'],
      ['/admin/langganan', 'coupon', 'Langganan Belanja'],
      ['/admin/settlement', 'money', 'Settlement & Komisi'],
      ['/admin/laporan', 'file', 'Laporan'],
      ['/admin/keuangan', 'money', 'Kas & Laba-Rugi']
    ];
    const sistem = [
      ['/admin/website', 'file', 'Manajemen Website'],
      ['/admin/pengelola', 'users', 'Pengelola'],
      ['/admin/pengaturan', 'gear', 'Pengaturan'],
      ['/admin/integrasi', 'plug', 'Integrasi Supabase'],
      ['/admin/audit', 'alert', 'Log Aktivitas']
    ];
    let html = `<div class="adm-sec">Operasional</div>`;
    operasional.forEach(([path, ico, label]) => {
      if (!App.auth.can(path)) return;
      html += `<a class="adm-link ${cur === path ? 'active' : ''}" href="#${path}">${U.icon(ico)} ${label}</a>`;
    });
    html += `<div class="adm-sec">Sistem</div>`;
    sistem.forEach(([path, ico, label]) => {
      if (!App.auth.can(path)) return;
      html += `<a class="adm-link ${cur === path ? 'active' : ''}" href="#${path}">${U.icon(ico)} ${label}</a>`;
    });
    return html;
  }
  function toggleSide(){
    document.getElementById('adm-side').classList.toggle('open');
    document.getElementById('adm-overlay').classList.toggle('hidden');
  }
  function toggleTheme(){
    const cur = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
    App.db.state.settings.themeMode = cur;
    App.db.save();
    App.brands.applyTheme(cur);
  }
  return { shell, toggleSide, toggleTheme };
})();
