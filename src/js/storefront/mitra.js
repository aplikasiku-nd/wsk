/* mitra.js — halaman "Jadi Mitra" (pendaftaran vendor dari pelanggan, §14) */
App.views.mitra = (function(){
  const U = App.util;
  function render(){
    const s = App.db.state.settings;
    const st = App.db.state;
    const actives = st.vendors.filter(v => v.status === 'active');
    return `
    <div class="wrap" style="max-width:860px">
      <section class="hero" style="margin-top:16px">
        <span class="deco">🤝</span>
        <h1 style="font-size:clamp(20px,4vw,28px)">Jual produkmu di ${U.esc(s.storeName)}</h1>
        <p>Petani, peternak, UMKM dapur — pasarkan produk di marketplace tanpa biaya bulanan. Kamu kelola stok, marketplace urus pelanggan &amp; pengiriman.</p>
        <div class="hero-cta">
          <a class="btn btn-accent" href="#form-mitra">📨 Ajukan Jadi Mitra</a>
          ${actives.length ? `<a class="btn" style="background:rgba(255,255,255,.14);color:#fff" href="#mitra-list">Lihat mitra kami (${actives.length})</a>` : ''}
        </div>
        <div class="pill">💰 Komisi mulai 8% • 🚚 marketplace yang kirim • 📊 dashboard penjualan</div>
      </section>

      <section class="section">
        <div class="panel" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;padding:20px">
          ${[['📋','Daftar Gratis','Isi formulir 2 menit tanpa biaya'],
             ['✅','Diverifikasi Admin','Admin cek kualitas & ketersediaan'],
             ['🟢','Mulai Jualan','Kelola produk lewat portal mitra'],
             ['💸','Settlement Rutin','Payout per periode, komisi transparan']].map(f => `
            <div><div style="font-size:26px">${f[0]}</div><b style="display:block;margin:4px 0 2px">${f[1]}</b><span class="small muted">${f[2]}</span></div>`).join('')}
        </div>
      </section>

      ${actives.length ? `<section class="section" id="mitra-list">
        <div class="sec-head"><h2>Mitra Kami</h2></div>
        <div class="pgrid">
          ${actives.slice(0, 8).map(v => `
          <article class="pcard">
            <div class="p-art cgrad-7" style="font-size:40px;display:flex;align-items:center;justify-content:center">🤝</div>
            <div class="p-body">
              <div class="p-name" style="min-height:auto">${U.esc(v.name)}</div>
              <div class="p-unit">${U.esc(v.ownerName)} • ${U.esc(v.address || '')}</div>
              ${v.rating ? `<div class="p-stock in">⭐ ${v.rating.toFixed(1)} • ${App.db.state.products.filter(p => p.vendorId === v.id).length} produk</div>` : '<div class="p-stock in">Mitra baru</div>'}
            </div>
          </article>`).join('')}
        </div>
      </section>` : ''}

      <section class="section" id="form-mitra">
        <div class="panel">
          <h3 style="font-size:16px;margin-bottom:4px">Formulir Pengajuan Mitra</h3>
          <p class="tiny muted mb8">Admin akan menghubungi via WhatsApp setelah pengajuan diverifikasi.</p>
          <form id="mitra-form">
            <div class="frow">
              <div class="field"><label>Nama toko/usaha <span class="req">*</span></label><input class="input" id="mt-name" placeholder="mis. Kebun Sehat Bu Ani" required></div>
              <div class="field"><label>Nama pemilik <span class="req">*</span></label><input class="input" id="mt-owner" placeholder="Nama lengkap" required></div>
            </div>
            <div class="frow">
              <div class="field"><label>No. WhatsApp <span class="req">*</span></label><input class="input" id="mt-phone" placeholder="08xxxxxxxxxx" required></div>
              <div class="field"><label>Email (untuk akun portal)</label><input class="input" type="email" id="mt-email" placeholder="nama@email.com"></div>
            </div>
            <div class="field"><label>Alamat / asal produk <span class="req">*</span></label><input class="input" id="mt-addr" placeholder="mis. Sawah Sleman, DIY" required></div>
            <div class="field"><label>Jenis produk & deskripsi singkat <span class="req">*</span></label>
              <textarea class="input" id="mt-desc" placeholder="mis. Sayuran hidroponik: kangkung, bayam, tomat. Panen tiap pagi.">${''}</textarea></div>
            <button class="btn btn-primary btn-block" type="submit">📨 Kirim Pengajuan</button>
            <p class="tiny muted mt8 center">Dengan mengirim, kamu menyetujui ketentuan mitra ${U.esc(s.storeName)}: komisi marketplace per penjualan dan kebijakan settlement yang berlaku.</p>
          </form>
        </div>
      </section>
    </div>`;
  }
  function after(){
    document.getElementById('mitra-form').addEventListener('submit', e => {
      e.preventDefault();
      const U2 = App.util;
      const g = id => document.getElementById(id).value.trim();
      const name = g('mt-name'), owner = g('mt-owner'), phone = g('mt-phone');
      const email = g('mt-email'), addr = g('mt-addr'), desc = g('mt-desc');
      if (name.length < 3) return App.ui.toast('Nama usaha minimal 3 karakter.', 'err');
      if (owner.length < 3) return App.ui.toast('Nama pemilik minimal 3 karakter.', 'err');
      if (!/^[0-9+\-\s]{9,16}$/.test(phone)) return App.ui.toast('Nomor HP tidak valid.', 'err');
      if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return App.ui.toast('Email tidak valid.', 'err');
      if (addr.length < 4) return App.ui.toast('Alamat/asal produk terlalu singkat.', 'err');
      if (desc.length < 10) return App.ui.toast('Deskripsi produk minimal 10 karakter.', 'err');
      const s = App.db.state;
      if (s.vendors.some(v => v.name.toLowerCase() === name.toLowerCase())) return App.ui.toast('Nama usaha sudah terdaftar.', 'err');
      s.vendors.push({ id: U2.uid(), name, ownerName: owner, phone, email: email || null, address: addr,
        status: 'pending', commissionRate: 10, rating: null, joinedAt: new Date().toISOString(),
        userId: null, note: desc });
      App.auth.notify('admin', 'Pengajuan mitra baru 🤝', `${name} (${owner}) — menunggu verifikasi di Manajemen Vendor.`, '🤝');
      App.auth.audit('vendor_apply', `Pengajuan mitra: ${name} oleh ${owner}`);
      App.db.save();
      App.ui.open('Pengajuan Terkirim 🎉', `
        <div class="success-ico">🤝</div>
        <h3 class="center mt16" style="font-size:17px">Terima kasih, ${U2.esc(owner.split(' ')[0])}!</h3>
        <p class="center muted small">Pengajuan <b>${U2.esc(name)}</b> masuk dengan status <span class="badge b-amber">⏳ Menunggu Verifikasi</span>.</p>
        <p class="tiny muted center mt8">Admin akan menghubongi via WhatsApp ${U2.esc(phone)}. Setelah disetujui, produkmu bisa dijual dan kamu mendapat portal mitra.</p>`,
        `<button class="btn btn-primary" onclick="App.ui.close()">Oke, dimengerti</button>`);
      App.router.render();
    });
  }
  return { render, after };
})();
