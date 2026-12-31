/* account.js — masuk, daftar, profil, wishlist, notifikasi, bantuan, 404/403 */
(function(){
  const U = App.util;
  App.views = App.views || {};

  /* ---------- MASUK ---------- */
  App.views.login = (function(){
    function render(r){
      r = r || { segs: [], params: {} };
      const next = r.params && r.params.next ? decodeURIComponent(r.params.next) : '/';
      return `
      <div class="wrap"><div class="card auth-box">
        <h1>Masuk</h1>
        <p class="muted small mb8">Gunakan akunmu untuk belanja &amp; melihat pesanan.</p>
        <form id="login-form">
          <div class="field"><label>Email atau No. WhatsApp</label><input class="input" type="text" id="lg-email" autocomplete="username" placeholder="08xxxxxxxxxx atau nama@email.com" required></div>
          <div class="field"><label>Kata sandi</label><input class="input" type="password" id="lg-pass" autocomplete="current-password" placeholder="••••••••" required></div>
          <button class="btn btn-primary btn-block mt8" type="submit">Masuk</button>
        </form>
        <p class="small center mt16">Belum punya akun? <a href="#/daftar"><b>Daftar gratis</b></a></p>
        <p class="tiny center muted mt8">Atau belanja tanpa akun — checkout tetap bisa sebagai tamu.</p>
      </div></div>`;
    }
    function after(r){
      const next = r.params.next ? decodeURIComponent(r.params.next) : '/';
      document.getElementById('login-form').addEventListener('submit', async e => {
        e.preventDefault();
        const res = await App.auth.login(document.getElementById('lg-email').value, document.getElementById('lg-pass').value);
        if (res.ok){
          App.ui.toast('Selamat datang, ' + res.user.name.split(' ')[0] + ' 👋');
          const role = res.user.role;
          if (next.startsWith('/admin') && App.auth.isAdmin()) App.router.go(next);
          else if (role === 'owner' || role === 'admin' || role === 'kasir' || role === 'gudang') App.router.go('/admin');
          else App.router.go(next);
        } else {
          /* v0.9.7: bila perangkat belum tersambung ke data toko (cloud), akun
             yang dibuat di perangkat lain memang tidak ada di sini — arahkan. */
          if (!App.sync.linked()) App.ui.toast(res.msg + ' Perangkat ini belum tersambung ke data toko — sambungkan dulu (banner ☁️ di bawah / halaman Sambungkan Perangkat).', 'err');
          else App.ui.toast(res.msg, 'err');
        }
      });
    }
    return { render, after };
  })();

  /* ---------- DAFTAR (v0.9.4: tanpa email — nama + No. WhatsApp + sandi) ---------- */
  App.views.register = (function(){
    function render(){
      return `
      <div class="wrap"><div class="card auth-box">
        <h1>Daftar Akun</h1>
        <p class="muted small mb8">Gratis — cukup nama, No. WhatsApp &amp; kata sandi (tanpa email).</p>
        <form id="reg-form">
          <div class="field"><label>Nama lengkap</label><input class="input" id="rg-name" placeholder="Nama kamu" autocomplete="name" required></div>
          <div class="field"><label>No. WhatsApp <span class="req">*</span></label><input class="input" id="rg-phone" placeholder="08xxxxxxxxxx" inputmode="tel" autocomplete="tel" required>
            <div class="hint">Dipakai untuk <b>masuk</b> &amp; dihubungi toko — pastikan aktif di WhatsApp.</div></div>
          <div class="field"><label>Kata sandi (min. 6)</label><input class="input" type="password" id="rg-pass" minlength="6" autocomplete="new-password" required></div>
          <div class="field"><label>Ulangi kata sandi</label><input class="input" type="password" id="rg-pass2" autocomplete="new-password" required></div>
          <button class="btn btn-primary btn-block mt8" type="submit">Daftar</button>
        </form>
        <p class="tiny muted mt8">Sudah punya akun? <a href="#/masuk"><b>Masuk</b></a> dengan No. WhatsApp-mu.</p>
        <p class="small center muted mt8">Atau belanja tanpa akun — checkout tetap bisa sebagai tamu.</p>
      </div></div>`;
    }
    function after(){
      document.getElementById('reg-form').addEventListener('submit', async e => {
        e.preventDefault();
        const name = document.getElementById('rg-name').value.trim();
        const phone = document.getElementById('rg-phone').value.trim();
        const pw = document.getElementById('rg-pass').value;
        const pw2 = document.getElementById('rg-pass2').value;
        if (name.length < 3) return App.ui.toast('Nama minimal 3 karakter.', 'err');
        if (!/^[0-9+\-\s]{9,18}$/.test(phone)) return App.ui.toast('Nomor WhatsApp tidak valid.', 'err');
        if (pw.length < 6) return App.ui.toast('Kata sandi minimal 6 karakter.', 'err');
        if (pw !== pw2) return App.ui.toast('Kata sandi tidak sama.', 'err');
        const res = await App.auth.register(name, phone, pw);   /* tanpa email (v0.9.4) */
        if (res.ok){ App.ui.toast('Akun dibuat. Selamat belanja! 🎉'); App.router.go('/'); }
        else App.ui.toast(res.msg, 'err');
      });
    }
    return { render, after };
  })();

  /* ---------- AKUN / PROFIL ---------- */
  App.views.account = (function(){
    function render(){
      const me = App.auth.user();
      if (!me) return App.views.login.render({ segs: [], params: {} });
      const s = App.db.state;
      const cust = s.customers.find(c => c.userId === me.id);
      const orders = App.views.orders.myOrders();
      const done = orders.filter(o => o.status === 'selesai');
      return `
      <div class="wrap" style="max-width:720px">
        <h1 style="font-size:22px;margin:14px 0 4px">Akun Saya</h1>
        <div class="panel mt16" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
          <span class="avatar" style="width:56px;height:56px;font-size:22px;background:var(--brand);color:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800">${U.esc(me.name.trim()[0].toUpperCase())}</span>
          <div style="flex:1;min-width:200px">
            <b style="font-size:17px">${U.esc(me.name)}</b>
            <div class="small muted">${me.email ? U.esc(me.email) + ' • ' : ''}${U.esc(me.phone || '—')}</div>
            ${!me.email ? '<div class="tiny muted">Masuk dengan No. WhatsApp (akun tanpa email)</div>' : ''}
            <span class="badge b-brand mt8" style="margin-top:6px">${App.cfg.ROLE_LABEL[me.role]}</span>
          </div>
          <button class="btn btn-ghost btn-sm" onclick="App.chrome.logout()">${U.icon('logout')} Keluar</button>
        </div>
        ${s.settings.features.loyalty ? `
        <div class="kpi-grid mt16" style="grid-template-columns:repeat(3,1fr)">
          <div class="kpi"><span class="k-label">Poin loyalti</span><span class="k-value">${cust ? cust.points : 0} 💚</span><span class="k-sub">1 poin per Rp10.000 belanja</span></div>
          <div class="kpi"><span class="k-label">Total pesanan</span><span class="k-value">${orders.length}</span></div>
          <div class="kpi"><span class="k-label">Selesai</span><span class="k-value">${done.length}</span></div>
        </div>` : ''}
        <div class="panel mt16">
          <h3 style="font-size:15px;margin-bottom:10px">Pesanan Terakhir</h3>
          ${orders.slice(0, 3).map(o => `
            <div class="ord-item" style="margin-bottom:8px">
              <div class="oi-top"><span class="oi-no">${o.orderNo}</span>${App.views.orders.statusBadge(o.status, o.deliveryMethod)}</div>
              <div class="oi-bot"><span class="small muted">${U.dt(o.createdAt)}</span><span><b>${U.rp(o.total)}</b></span></div>
              <a class="btn btn-outline btn-sm mt8" href="#/pesanan/${o.orderNo}">Lihat detail →</a>
            </div>`).join('') || '<p class="muted small">Belum ada pesanan.</p>'}
          ${orders.length > 3 ? `<a class="link-all small" href="#/pesanan">Semua pesanan →</a>` : ''}
        </div>
        <div class="panel mt16">
          <h3 style="font-size:15px;margin-bottom:10px">Alamat tersimpan</h3>
          <div class="small muted">${U.esc((cust && cust.address) || 'Belum ada alamat — alamat akan tersimpan otomatis saat checkout.')}</div>
        </div>
      </div>`;
    }
    return { render };
  })();

  /* ---------- WISHLIST ---------- */
  App.views.wishlist = (function(){
    function render(){
      const list = App.storefront.wishlist.list();
      return `
      <div class="wrap">
        <h1 style="font-size:22px;margin:14px 0">Wishlist Saya ❤️</h1>
        <p class="muted small mb16">Produk favorit tersimpan${App.auth.user() ? '' : ' (sementara, per browser)'}.</p>
        ${list.length ? App.pcard.grid(list) : `
        <div class="empty"><div class="e-ico">🤍</div><h3>Belum ada favorit</h3>
        <p class="muted small mb8">Tekan ikon 🤍 pada produk untuk menyimpannya di sini.</p>
        <a class="btn btn-primary" href="#/katalog">Jelajahi Katalog</a></div>`}
      </div>`;
    }
    return { render };
  })();

  /* ---------- NOTIFIKASI ---------- */
  App.views.notifs = (function(){
    function render(){
      const list = App.auth.myNotifs();
      return `
      <div class="wrap" style="max-width:720px">
        <div class="sec-head" style="margin-top:14px"><h1 style="font-size:22px">Notifikasi</h1>
          <button class="btn btn-ghost btn-sm" onclick="App.auth.markAllRead();App.router.render()">Tandai dibaca</button></div>
        <div class="panel" style="padding:0">
        ${list.length ? list.map(n => `
          <div class="notif-item ${n.read ? '' : 'unread'}">
            <span class="ni-ico">${n.ico}</span>
            <div><div class="ni-t">${U.esc(n.title)}</div><div class="ni-b">${U.esc(n.body)}</div><div class="ni-d">${U.dt(n.at)}</div></div>
          </div>`).join('') : '<div class="empty"><div class="e-ico">🔔</div><h3>Belum ada notifikasi</h3></div>'}
        </div>
      </div>`;
    }
    return { render };
  })();

  /* ---------- BANTUAN ---------- */
  App.views.help = (function(){
    function render(){
      const st = App.db.state.settings;
      const faq = [
        ['Berapa lama pengirimannya?', st.delivery.cutoffNote + ' Gratis ongkir untuk belanja minimal ' + U.rp(st.delivery.freeOngkirMin) + '.'],
        ['Metode pembayaran apa saja?', (st.features.codPayment ? 'COD (bayar saat barang tiba). ' : '') + (st.features.transferPayment ? 'Transfer ke ' + st.bankAccounts.map(b => b.bank + ' ' + b.no).join(' / ') + '.' : '')],
        ['Produk tidak segar / rusak?', st.refundPolicy + ' Komplain maks. 2×24 jam sejak barang diterima.'],
        ['Bisa ambil di toko?', 'Bisa — pilih "Ambil di toko" saat checkout tanpa ongkir, di ' + st.address]
      ];
      return `
      <div class="wrap" style="max-width:760px">
        <h1 style="font-size:22px;margin:14px 0 14px">Bantuan Pelanggan</h1>
        <a class="btn btn-primary btn-block" href="${U.waLink(st.whatsapp, 'Halo ' + st.storeName + ', saya butuh bantuan 🙏')}" target="_blank" rel="noopener">${U.waIcon()} Chat via WhatsApp (+${U.esc(st.whatsapp)})</a>
        <div class="panel mt16">
          <h3 style="font-size:15px;margin-bottom:10px">Pertanyaan Umum</h3>
          ${faq.map(f => `<details style="border-bottom:1px dashed var(--line);padding:10px 2px">
            <summary style="font-weight:600;font-size:14px;cursor:pointer">${f[0]}</summary>
            <p class="small muted mt8">${U.esc(f[1])}</p></details>`).join('')}
        </div>
        <div class="panel mt16">
          <h3 style="font-size:15px;margin-bottom:8px">Syarat &amp; Ketentuan</h3>
          <p class="small muted">${U.esc(st.terms)}</p>
          <h3 style="font-size:15px;margin:16px 0 8px">Kebijakan Pengembalian</h3>
          <p class="small muted">${U.esc(st.refundPolicy)}</p>
          <p class="tiny muted mt16"> Kontak: ${U.esc(st.email)} • ${U.esc(st.address)}<br>Perusahaan: ${U.esc(st.companyName)}</p>
        </div>
      </div>`;
    }
    return { render };
  })();

  /* ---------- 404 / 403 ---------- */
  App.views.notFound = { render: () => `
    <div class="wrap"><div class="empty" style="padding-top:80px"><div class="e-ico">🔍</div>
    <h3>Halaman tidak ditemukan</h3><p class="muted small">Alamat yang kamu buka tidak tersedia.</p>
    <a class="btn btn-primary mt8" href="#/">Kembali ke Beranda</a></div></div>` };
  App.views.noAccess = { render: () => `
    <div class="wrap"><div class="empty" style="padding-top:80px"><div class="e-ico">🔒</div>
    <h3>Akses ditolak</h3><p class="muted small">Role "${App.cfg.ROLE_LABEL[App.auth.role()]}" tidak punya izin untuk halaman ini (deny-by-default).</p>
    <a class="btn btn-primary mt8" href="#/">Kembali ke Toko</a></div></div>` };
})();
