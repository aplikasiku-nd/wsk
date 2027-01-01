/* chrome.js — dynamic branding (CSS variables dari settings), header, bottomnav, footer */
App.brands = (function(){
  const U = App.util;
  function apply(){
    const s = App.db.state.settings;
    const r = document.documentElement.style;
    r.setProperty('--brand', s.primaryColor);
    r.setProperty('--secondary', s.secondaryColor);
    r.setProperty('--accent', s.accentColor);
    r.setProperty('--brand-dark', U.mix(s.primaryColor, '#000000', .22));
    r.setProperty('--brand-soft', U.mix(s.primaryColor, '#ffffff', .86));
    r.setProperty('--brand-softer', U.mix(s.primaryColor, '#ffffff', .94));
    document.title = s.appName + ' — ' + s.tagline;
    document.querySelector('meta[name="theme-color"]').setAttribute('content', s.primaryColor);
    /* logo: gambar (data URL) atau emoji */
    document.querySelectorAll('.brand .logo, .adm-brand .logo').forEach(el => {
      if (s.logoUrl) el.innerHTML = `<img src="${s.logoUrl}" alt="Logo ${U.esc(s.appName)}" style="width:100%;height:100%;object-fit:contain">`;
      else el.textContent = s.logoEmoji || '🛒';
    });
    /* favicon ikut logo */
    const fav = document.querySelector('link[rel="icon"]');
    if (fav) fav.setAttribute('href', s.logoUrl || 'icon-192.svg');
    document.querySelectorAll('[data-brand="name"]').forEach(el => el.textContent = s.storeName || s.appName);
    document.querySelectorAll('[data-brand="tagline"]').forEach(el => el.textContent = s.tagline || '');
    const md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', (s.website && s.website.metaDescription) || 'Marketplace sayur, buah, dan kebutuhan harian.');
    applyTheme(s.themeMode || 'system');
  }
  function applyTheme(mode){
    const dark = mode === 'dark' || (mode === 'system' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.body.dataset.theme = dark ? 'dark' : '';
    if (!App._themeListener && window.matchMedia){
      App._themeListener = matchMedia('(prefers-color-scheme: dark)');
      App._themeListener.addEventListener('change', () => {
        if ((App.db.state.settings.themeMode || 'system') === 'system') applyTheme('system');
      });
    }
  }
  function reset(){
    /* pertahankan konfigurasi koneksi & sinkronisasi (reset hanya identitas visual) */
    const s = App.db.state;
    const keep = {
      supabase: s.settings.supabase || { url: '', anonKey: '', status: 'not_configured', lastTested: null },
      paymentGateway: s.settings.paymentGateway || { provider: 'none', merchantId: '', serverKeyHint: '', status: 'not_configured', note: '' },
      sync: s.settings.sync || { enabled: false, code: '', deviceLabel: '', cloudVersion: 0, lastPush: null, lastPull: null },
      priceBundles: s.settings.priceBundles || structuredClone(App.cfg.DEFAULT_PRICE_BUNDLES)
    };
    App.db.state.settings = { ...structuredClone(App.cfg.DEFAULT_BRAND), ...structuredClone(App.cfg.DEFAULT_BIZ),
      coupons: structuredClone(App.cfg.DEFAULT_COUPONS), website: structuredClone(App.cfg.DEFAULT_WEBSITE), ...keep };
    App.db.save();
    apply();
    App.router.render();
  }
  return { apply, applyTheme, reset };
})();

/* ---------- chrome (header + bottomnav + footer) ---------- */
App.chrome = (function(){
  const U = App.util;
  function render(isAdmin){
    hide();
    if (isAdmin) return;
    header(); bottomNav(); footer();
    updateBadges();
  }
  function hide(){ document.getElementById('topbar').innerHTML = ''; document.getElementById('bottomnav').innerHTML = ''; document.getElementById('foot').innerHTML = ''; }

  function header(){
    const s = App.db.state.settings;
    const u = App.auth.user();
    const unread = App.auth.unreadCount();
    const w = s.website || {};
    const announce = (w.announcementActive && w.announcement) ? `
    <div class="announce" role="status">📣 ${U.esc(w.announcement)}</div>` : '';
    document.getElementById('topbar').innerHTML = `
    ${announce}
    <div class="topbar-inner">
      <a class="brand" href="#/" aria-label="Beranda ${U.esc(s.appName)}">
        <span class="logo">${s.logoUrl ? `<img src="${s.logoUrl}" alt="Logo ${U.esc(s.appName)}" style="width:100%;height:100%;object-fit:contain">` : (s.logoEmoji || '🛒')}</span>
        <span style="min-width:0">
          <span class="b-name" data-brand="name">${U.esc(s.storeName)}</span>
          <span class="b-tag" data-brand="tagline">${U.esc(s.tagline)}</span>
        </span>
      </a>
      <form class="searchbox" id="gsearch" role="search">
        ${U.icon('search')}
        <input id="gsearch-input" type="search" placeholder="Cari sayur, buah, sembako…" aria-label="Cari produk">
      </form>
      <div style="display:flex;gap:2px;align-items:center">
        <button class="top-ico nav-bell" id="bell-btn" aria-label="Notifikasi" onclick="App.chrome.bell(event)">
          ${U.icon('bell')}${unread ? '<span class="n-dot"></span>' : ''}
        </button>
        <a class="top-ico" href="#/keranjang" aria-label="Keranjang">${U.icon('cart')}<span class="cart-badge hidden" id="cart-badge-top"></span></a>
        ${u ? `
        <div style="position:relative">
          <button class="acct-btn" onclick="App.chrome.acct(event)" aria-label="Menu akun">
            <span class="avatar">${U.esc(u.name.trim()[0].toUpperCase())}</span>
            <span class="small" style="max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${U.esc(u.name.split(' ')[0])}</span>
          </button>
        </div>` : `
        <a class="btn btn-primary btn-sm" href="#/masuk" style="margin-left:4px">Masuk</a>`}
      </div>
    </div>
    <div style="position:relative">
      <div id="bell-dd" class="dd hidden" style="position:absolute;right:16px;top:-6px;width:min(340px,92vw)"></div>
      <div id="acct-dd" class="dd hidden" style="position:absolute;right:16px;top:-6px"></div>
    </div>`;
    document.getElementById('gsearch').addEventListener('submit', e => {
      e.preventDefault();
      const q = document.getElementById('gsearch-input').value.trim();
      App.router.go('/katalog' + (q ? '?q=' + encodeURIComponent(q) : ''));
    });
  }

  function bottomNav(){
    const cur = App.router.current.path;
    const it = (path, href, ico, label) => `
      <a class="bnav-item ${cur.startsWith(path) ? 'active' : ''}" href="${href}" aria-label="${label}">
        ${U.icon(ico)}<span>${label}</span>${path === '/keranjang' ? '<span class="cart-badge hidden" id="cart-badge-bn"></span>' : ''}
      </a>`;
    document.getElementById('bottomnav').innerHTML =
      it('/', '#/', 'home', 'Beranda') +
      it('/katalog', '#/katalog', 'grid', 'Katalog') +
      it('/keranjang', '#/keranjang', 'cart', 'Keranjang') +
      it('/pesanan', '#/pesanan', 'box', 'Pesanan') +
      it('/akun', '#/akun', 'user', 'Akun');
  }

  function footer(){
    const s = App.db.state.settings;
    document.getElementById('foot').innerHTML = `
    <div class="wrap"><div class="foot-grid">
      <div>
        <div class="f-brand"><span class="logo" style="width:40px;height:40px;border-radius:12px;background:var(--brand-soft);display:flex;align-items:center;justify-content:center;font-size:21px">${s.logoUrl ? `<img src="${s.logoUrl}" alt="logo" style="width:100%;height:100%;object-fit:contain">` : (s.logoEmoji || '🛒')}</span>
        <b data-brand="name">${U.esc(s.storeName)}</b></div>
        <p class="muted small" data-brand="tagline">${U.esc(s.tagline)}</p>
        <p class="small mt8">${U.esc(s.address)}</p>
        <a class="small" href="${U.waLink(s.whatsapp, 'Halo, saya mau tanya produk hari ini 🙏')}" target="_blank" rel="noopener">WhatsApp: +${U.esc(s.whatsapp)}</a>
      </div>
      <div>
        <h4>Jelajahi</h4>
        <a href="#/katalog">Semua Produk</a><a href="#/resep">🍳 Resep Masak</a><a href="#/pesanan">Lacak Pesanan</a><a href="#/bantuan">Bantuan</a><a href="#/mitra">🤝 Jadi Mitra</a>
        <button id="install-btn" class="small hidden" style="display:block;background:none;border:none;color:var(--brand);cursor:pointer;padding:4px 0;font-weight:600" onclick="App.installNow()">📲 Instal Aplikasi</button>
      </div>
      <div>
        <h4>Informasi</h4>
        <a href="#/bantuan">Ketentuan & Kebijakan</a>
        <p class="small muted mt8">${U.esc(s.companyName)}<br>© ${new Date().getFullYear()}</p>
        <p class="tiny muted mt8">Dikembangkan oleh <a href="${App.cfg.DEVELOPER.url}" target="_blank" rel="noopener"><b>${App.cfg.DEVELOPER.name}</b></a></p>
      </div>
    </div></div>`;
  }

  function updateBadges(){
    const n = App.cart.items().reduce((s2, i) => s2 + i.qty, 0);
    ['cart-badge-top', 'cart-badge-bn'].forEach(id => {
      const el = document.getElementById(id);
      if (el){ el.textContent = n; el.classList.toggle('hidden', n === 0); }
    });
  }
  function bell(e){
    e.stopPropagation();
    const dd = document.getElementById('bell-dd');
    const acct = document.getElementById('acct-dd');
    if (acct) acct.classList.add('hidden');
    if (!dd.classList.contains('hidden')) { dd.classList.add('hidden'); return; }
    const list = App.auth.myNotifs().slice(0, 8);
    dd.innerHTML = `<div class="dd-head">Notifikasi</div>` + (list.length ? list.map(n => `
      <div class="notif-item ${n.read ? '' : 'unread'}"><span class="ni-ico">${n.ico}</span>
      <div><div class="ni-t">${U.esc(n.title)}</div><div class="ni-b">${U.esc(n.body)}</div><div class="ni-d">${U.dt(n.at)}</div></div></div>`).join('')
      : `<div class="empty" style="padding:20px"><div class="e-ico">🔔</div><h3>Belum ada notifikasi</h3></div>`)
      + `<button class="dd-item" style="width:100%" onclick="App.auth.markAllRead();App.router.render()">Tandai semua dibaca</button>
         <a class="dd-item" href="#/notifikasi">Lihat semua notifikasi</a>`;
    dd.classList.remove('hidden');
    setTimeout(() => document.addEventListener('click', function h(ev){
      if (!dd.contains(ev.target) && ev.target.closest('#bell-btn') === null){ dd.classList.add('hidden'); document.removeEventListener('click', h); }
    }), 10);
  }
  function acct(e){
    e.stopPropagation();
    const dd = document.getElementById('acct-dd');
    const bell2 = document.getElementById('bell-dd');
    if (bell2) bell2.classList.add('hidden');
    if (!dd.classList.contains('hidden')) { dd.classList.add('hidden'); return; }
    const u = App.auth.user();
    const isAdmin = App.auth.isAdmin();
    dd.innerHTML = `
      <div class="dd-head"><b>${U.esc(u.name)}</b><br>${U.esc(App.cfg.ROLE_LABEL[u.role])}</div>
      ${isAdmin ? `<a class="dd-item" href="#/admin">${U.icon('chart')} Dashboard Admin</a>` : ''}
      <a class="dd-item" href="#/akun">${U.icon('user')} Profil Saya</a>
      <a class="dd-item" href="#/pesanan">${U.icon('box')} Pesanan Saya</a>
      <a class="dd-item" href="#/wishlist">${U.icon('heart')} Wishlist</a>
      <div class="dd-sep"></div>
      <button class="dd-item" onclick="App.chrome.logout()" style="color:var(--danger)">${U.icon('logout')} Keluar</button>`;
    dd.classList.remove('hidden');
    setTimeout(() => document.addEventListener('click', function h(ev){
      if (!dd.contains(ev.target) && !ev.target.closest('.acct-btn')){ dd.classList.add('hidden'); document.removeEventListener('click', h); }
    }), 10);
  }
  function logout(){
    App.auth.logout();
    App.ui.toast('Kamu telah keluar.', 'ok');
    App.router.go('/');
    App.router.render();
  }
  return { render, hide, updateBadges, bell, acct, logout };
})();
