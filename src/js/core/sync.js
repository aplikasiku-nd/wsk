/* sync.js — Sinkronisasi cloud multi-perangkat (v0.8.0)
   Seluruh data toko (produk, pesanan, pelanggan, pengaturan, gambar) disimpan
   sebagai SATU snapshot JSON di Supabase per "kode toko". Owner mengaktifkan
   sekali; perangkat lain cukup membuka tautan/QR pairing — data otomatis sama.
   - Push otomatis (debounce) setiap data berubah; pull otomatis saat boot bila
     cloud lebih baru. Konflik: penulis-terakhir-menang (versi di server).
   - Sesi login & keranjang belanja TIDAK disinkronkan (per perangkat).
   - Kode toko = "sandi" data: siapa pun yang tahu kodenya dapat membaca/menimpa. */
App.sync = (function(){
  const U = App.util;
  const SIZE_LIMIT = 4 * 1024 * 1024;   /* batas aman body request Supabase */
  let pushTimer = null, _applying = false;

  function cfg(){ return App.db.state.settings.sync || (App.db.state.settings.sync = { enabled: false, code: '', deviceLabel: '', cloudVersion: 0, lastPush: null, lastPull: null }); }
  function sb(){ return App.db.state.settings.supabase || {}; }

  /* header sesuai jenis key (publishable baru: cukup apikey) */
  function rpcHeaders(){
    const k = sb().anonKey || '';
    const h = { 'apikey': k, 'Content-Type': 'application/json' };
    if (k.startsWith('eyJ')) h['Authorization'] = 'Bearer ' + k;
    return h;
  }
  function rpcUrl(fn){ return sb().url.replace(/\/+$/, '') + '/rest/v1/rpc/' + fn; }

  /* ---------- snapshot: salin state minus hal per-perangkat ---------- */
  function snapshot(){
    const s = JSON.parse(JSON.stringify(App.db.state));
    delete s.session;          /* sesi login tetap lokal */
    delete s.carts;            /* keranjang belanja tetap lokal */
    return s;
  }
  function applySnapshot(data, cloudVersion){
    const localSession = App.db.state.session || {};
    const localCarts = App.db.state.carts || {};
    const localDevice = cfg().deviceLabel;
    _applying = true;
    try{
      data.session = localSession;
      data.carts = localCarts;
      if (!data.settings) data.settings = {};
      data.settings.sync = Object.assign({}, data.settings.sync || {}, { enabled: true, deviceLabel: localDevice || 'perangkat ini', cloudVersion });
      App.db.adopt(data);
    } finally { _applying = false; }
  }

  /* ---------- kirim (push) ---------- */
  async function push(manual){
    const c = cfg();
    if (!c.enabled || !c.code) return { ok: false, msg: 'Sinkronisasi belum aktif.' };
    if (!sb().url || !sb().anonKey) return { ok: false, msg: 'Kredensial Supabase belum diatur (menu Integrasi).' };
    const data = snapshot();
    const size = JSON.stringify(data).length;
    if (size > SIZE_LIMIT)
      return { ok: false, msg: `Ukuran data ${(size / 1048576).toFixed(1)} MB melebihi batas cloud 4 MB — kurangi gambar produk (hapus sebagian) lalu ulangi.` };
    try{
      const res = await fetch(rpcUrl('and_mkt_sync_save'), {
        method: 'POST', headers: rpcHeaders(),
        body: JSON.stringify({ p_code: c.code, p_data: data, p_device: c.deviceLabel || 'unknown' })
      });
      if (!res.ok) return { ok: false, msg: 'Cloud menolak penyimpanan (HTTP ' + res.status + ').' + (res.status === 404 ? ' Jalankan database/sync-upgrade.sql di SQL Editor Supabase.' : res.status === 401 ? ' Periksa kredensial di menu Integrasi.' : '') };
      c.lastPush = new Date().toISOString();
      c.cloudVersion = (c.cloudVersion || 0) + 1;
      _applying = true; App.db.save(); _applying = false;   /* metadata — jangan picu push ulang */
      if (manual) App.ui.toast('Data terkirim ke cloud ☁️', 'ok');
      return { ok: true };
    }catch(e){
      return { ok: false, msg: 'Gagal menghubungi cloud — periksa koneksi internet.' };
    }
  }

  /* ---------- ambil (pull) ---------- */
  async function pull(opts = {}){
    const c = cfg();
    if (!c.code) return { ok: false, msg: 'Kode toko belum ada.' };
    if (!sb().url || !sb().anonKey) return { ok: false, msg: 'Kredensial Supabase belum diatur.' };
    try{
      const res = await fetch(rpcUrl('and_mkt_sync_load'), {
        method: 'POST', headers: rpcHeaders(),
        body: JSON.stringify({ p_code: c.code })
      });
      if (!res.ok) return { ok: false, msg: 'Cloud menolak (HTTP ' + res.status + ').' + (res.status === 404 ? ' Jalankan database/sync-upgrade.sql di Supabase.' : '') };
      const data = await res.json();
      if (!data || !data.products) return { ok: false, msg: 'Belum ada data di cloud untuk kode toko ini.' };
      const info = await infoRpc();
      applySnapshot(data, info ? (info.version || 1) : 1);
      c.lastPull = new Date().toISOString();
      _applying = true; App.db.save(); _applying = false;   /* metadata — jangan picu push ulang */
      if (opts.toast) App.ui.toast('Data diperbarui dari cloud ☁️', 'ok');
      return { ok: true };
    }catch(e){
      return { ok: false, msg: 'Gagal menghubungi cloud — periksa koneksi internet.' };
    }
  }

  async function infoRpc(){
    const c = cfg();
    if (!c.code || !sb().url) return null;
    try{
      const res = await fetch(rpcUrl('and_mkt_sync_info'), { method: 'POST', headers: rpcHeaders(), body: JSON.stringify({ p_code: c.code }) });
      if (!res.ok) return null;
      return await res.json();
    }catch(e){ return null; }
  }

  /* ---------- boot: tarik bila cloud lebih baru ---------- */
  async function boot(){
    const c = cfg();
    if (!c.enabled || !c.code) return;
    const info = await infoRpc();
    if (info && (info.version || 0) > (c.cloudVersion || 0)){
      const r = await pull({});
      if (r.ok){ App.brands.apply(); App.router.render(); }
    }
  }

  /* ---------- dipanggil dari App.db.save() — push otomatis debounce ---------- */
  function onChange(){
    if (_applying) return;
    const c = cfg();
    if (!c.enabled || !c.code) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => { push(false).then(r => { if (!r.ok && r.msg) console.warn('[sync]', r.msg); }); }, 4000);
  }

  /* ---------- kode toko & pairing ---------- */
  function genCode(){
    const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   /* tanpa huruf mirip angka */
    const grp = () => Array.from({ length: 5 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
    return 'WSK-' + grp() + '-' + grp() + '-' + grp();   /* 23 karakter */
  }
  function deviceGuess(){
    const ua = navigator.userAgent;
    if (/android/i.test(ua)) return 'HP Android';
    if (/iphone|ipad|ipod/i.test(ua)) return 'Perangkat Apple';
    if (/windows/i.test(ua)) return 'Komputer Windows';
    if (/mac os/i.test(ua)) return 'Mac';
    if (/linux/i.test(ua)) return 'Linux';
    return 'Perangkat';
  }
  function pairingPayload(){
    const c = cfg();
    return btoa(unescape(encodeURIComponent(JSON.stringify({ u: sb().url || '', k: sb().anonKey || '', c: c.code }))));
  }
  function shareLink(){ return location.origin + location.pathname + '#/pasang?d=' + pairingPayload(); }
  function parsePairing(b64){
    try{
      const o = JSON.parse(decodeURIComponent(escape(atob(b64.trim()))));
      if (!o || !o.u || !o.c) return null;
      return o;
    }catch(e){ return null; }
  }

  /* ---------- aktifkan / matikan ---------- */
  async function enable(){
    const c = cfg();
    if (!sb().url || !sb().anonKey)
      return App.ui.toast('Hubungkan Supabase dulu di menu Integrasi (uji koneksi berhasil), lalu aktifkan sinkronisasi.', 'err');
    if (!c.code) c.code = genCode();
    if (!c.deviceLabel) c.deviceLabel = deviceGuess();
    c.enabled = true;
    App.db.save();
    const r = await push(true);
    if (r.ok) App.auth.audit('sync_enable', 'Sinkronisasi multi-perangkat diaktifkan (kode ' + c.code.slice(0, 8) + '…)');
    App.router.render();
    return r.ok;
  }
  function disable(){
    const c = cfg();
    c.enabled = false;
    App.auth.audit('sync_disable', 'Sinkronisasi multi-perangkat dimatikan');
    App.db.save();
    App.ui.toast('Sinkronisasi dimatikan — data kembali lokal di perangkat ini.', 'warn');
    App.router.render();
  }

  return { push, pull, boot, onChange, enable, disable, cfg, genCode, shareLink, parsePairing, pairingPayload, applySnapshot, deviceGuess };
})();

/* ---------- view publik #/pasang — sambungkan perangkat baru ---------- */
App.views = App.views || {};
App.views.pasang = (function(){
  const U = App.util;
  let busy = false;
  async function applyPairing(d){
    const o = App.sync.parsePairing(d);
    if (!o) return App.ui.toast('Kode sambung tidak valid — minta tautan/QR baru dari pengelola.', 'err');
    busy = true;
    App.ui.toast('Menyambungkan perangkat ke data toko…', 'ok');
    /* simpan kredensial + kode toko (tanpa menimpa data lokal dulu) */
    const st = App.db.state.settings;
    st.supabase = { url: o.u, anonKey: o.k, status: 'connected', lastTested: new Date().toISOString() };
    const sync = st.sync || (st.sync = {});
    sync.enabled = true; sync.code = o.c; sync.deviceLabel = App.sync.deviceGuess();
    App.db.save();
    /* tarik data cloud */
    const r = await App.sync.pull({ toast: false });
    busy = false;
    if (r.ok){
      App.auth.audit('sync_pairing', 'Perangkat disambungkan ke data toko (cloud)');
      App.ui.toast('Perangkat tersambung — data toko berhasil dimuat 🎉', 'ok');
      App.router.go('/');
      App.router.render();
    } else {
      App.ui.toast(r.msg + ' Konfigurasi tetap tersimpan — coba “Tarik Data” dari Pengaturan → Sinkronisasi.', 'err');
      App.router.go('/');
      App.router.render();
    }
  }
  function render(r){
    const d = r.params.d || '';
    if (d && !busy){
      setTimeout(() => applyPairing(d), 60);   /* render dulu, lalu proses */
    }
    return `
    <div class="wrap" style="max-width:560px">
      <div class="panel" style="padding:26px;margin-top:26px;text-align:center">
        <div style="font-size:52px">☁️</div>
        <h1 style="font-size:21px;margin:10px 0 6px">Sambungkan Perangkat Ini</h1>
        <p class="small muted">Buka <b>tautan pairing</b> dari pengelola (Admin/Owner) — biasanya lewat WhatsApp / scan QR — dan data toko otomatis dimuat di perangkat ini. Atau tempel <b>kode sambung</b> di bawah.</p>
        ${d ? `<div class="kpi mt16" style="background:var(--brand-softer);padding:14px"><span class="small">⏳ Menyambungkan…</span></div>` : ''}
        <div class="field mt16" style="text-align:left">
          <label>Kode sambung (dari Pengaturan → Sinkronisasi, tombol “Salin Kode”)</label>
          <input class="input" id="pair-input" placeholder="-tempel kode sambung di sini-" style="font-family:monospace">
        </div>
        <button class="btn btn-primary btn-block mt8" onclick="App.views.pasang.go()">${U.icon('plug')} Sambungkan Sekarang</button>
        <p class="tiny muted mt8">Tanpa kode sambung, aplikasi ini berjalan dengan data demo lokal tersendiri.</p>
      </div>
    </div>`;
  }
  function go(){
    const v = document.getElementById('pair-input').value.trim();
    if (!v) return App.ui.toast('Tempel kode sambung dari pengelola dulu.', 'err');
    applyPairing(v);
  }
  return { render, go };
})();
