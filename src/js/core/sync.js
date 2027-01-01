/* App.wa — Notifikasi WhatsApp otomatis: ke Owner (v0.10.0) + ke PELANGGAN
   saat status pesanan berubah (v0.13.0).
   Provider: Fonnte (api.fonnte.com/send) — token gratis dari dashboard Fonnte.
   Titik kirim owner: (1) perangkat pelanggan saat checkout sukses; (2) perangkat
   admin saat merge antrean cloud (melengkapi bila #1 gagal — flag waNotified
   pada pesanan mencegah dobel kirim). Titik kirim pelanggan: perangkat yang
   melakukan transisi status (admin mengubah status / pelanggan menekan
   "Sudah Diterima") — flag waCustomer pada entri riwayat mencegah dobel kirim.
   Berlaku juga di mode lokal (tanpa cloud).
   ⚠️ Keamanan: token tersimpan di settings (ikut snapshot) — siapa pun yang
   bisa membaca data toko dapat membaca token. Gunakan token khusus notifikasi
   (bisa dibuat/dicabut kapan saja di dashboard Fonnte), bukan token utama. */
App.wa = (function(){
  const U = App.util;
  function cfg(){
    const w = App.db.state.settings.waNotify;
    return w || (App.db.state.settings.waNotify = { enabled: false, provider: 'fonnte', token: '', targetPhone: '', sentCount: 0, lastAt: null, lastErr: null });
  }
  /* 08…/62…/+62… → format internasional 62… (untuk tautan wa.me) */
  function canon(phone){
    const d = String(phone || '').replace(/[^0-9]/g, '');
    if (!d) return '';
    if (d.startsWith('62')) return d;
    if (d.startsWith('0')) return '62' + d.slice(1);
    if (d.startsWith('8')) return '62' + d;
    return d;
  }
  function orderMessage(o){
    const st = App.db.state.settings;
    const items = (o.items || []).slice(0, 6).map(i => `${i.name} x${i.qty}`).join(', ') + ((o.items || []).length > 6 ? ', …' : '');
    return `🍽️ *${st.storeName}* — Pesanan Baru\n` +
      `📦 ${o.orderNo}\n` +
      `👤 ${o.customerName} (${o.phone})\n` +
      (o.deliveryMethod === 'pickup' ? '🏬 Ambil di toko\n' : `🛵 Diantar — ${o.deliverySlot || ''}\n📍 ${o.address || ''}\n`) +
      `💵 ${(o.paymentMethod || 'cod').toUpperCase()} — *${U.rp(o.total)}*\n` +
      `🛒 ${(o.items || []).length} item: ${items}\n` +
      `🕒 ${U.dt(o.createdAt)}\n` +
      `— via aplikasi ${st.appName}`;
  }
  async function sendText(target, message){
    const c = cfg();
    if (!c.enabled || !c.token || !target) return { ok: false, skip: true };
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    try{
      const res = await fetch('https://api.fonnte.com/send', {
        method: 'POST',
        headers: { 'Authorization': c.token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, message }),
        signal: ctrl.signal
      });
      clearTimeout(t);
      if (!res.ok) return { ok: false, msg: 'HTTP ' + res.status };
      const j = await res.json().catch(() => ({}));
      if (j && j.status === false) return { ok: false, msg: (j.reason ? JSON.stringify(j.reason) : 'ditolak provider') };
      c.sentCount = (c.sentCount || 0) + 1; c.lastAt = new Date().toISOString(); c.lastErr = null;
      return { ok: true };
    }catch(e){
      clearTimeout(t);
      return { ok: false, msg: 'gagal jaringan/CORS' };
    }
  }
  async function notifyNewOrder(order){
    const c = cfg();
    if (!c.enabled || !c.token || !c.targetPhone) return { ok: false, skip: true };
    if (!order || order.waNotified) return { ok: false, skip: true };
    const r = await sendText(c.targetPhone, orderMessage(order));
    if (r.ok){
      order.waNotified = true;                 /* ikut snapshot → perangkat admin tahu sudah dinotifikasi */
      try{ App.db.save(); }catch(e){ /* abaikan */ }
    } else {
      c.lastErr = r.msg || 'tidak diketahui';
      console.warn('[wa] notifikasi pesanan gagal:', r.msg);
    }
    return r;
  }
  /* v0.13.0 — pesan STATUS PESANAN untuk pelanggan (label adaptif metode
     pengiriman: "Siap Diambil di Toko" vs "Sedang Diantar", dsb.) */
  function statusMessage(o, to){
    const st = App.db.state.settings;
    const label = App.cfg.statusView(o.deliveryMethod, to).label;
    const total = U.rp(o.total);
    const body = {
      dibayar:     `✅ Pembayaran pesanan *${o.orderNo}* sudah kami terima (*${total}*) — pesananmu segera kami proses. 🙏`,
      diproses:    `👩‍🍳 Pesanan *${o.orderNo}* sedang kami siapkan${o.adjusted ? ' (total diperbarui menjadi *' + total + '* setelah penyesuaian pengemasan)' : ''}. Pantau statusnya di aplikasi ya!`,
      dikemas:     `📦 Pesanan *${o.orderNo}* sudah kami kemas — siap meluncur!`,
      dikirim:     o.deliveryMethod === 'pickup'
                     ? `🏬 Pesanan *${o.orderNo}* *SIAP DIAMBIL di toko* — mampir ya!`
                     : `🛵 Pesanan *${o.orderNo}* sedang diantar kurir${o.deliverySlot ? ' (slot ' + o.deliverySlot + ')' : ''}. Siapkan uang kembalian bila COD ya!`,
      selesai:     `🎉 Pesanan *${o.orderNo}* selesai — total *${total}*. Terima kasih sudah berbelanja di ${st.storeName} 🥬🙏`,
      dibatalkan:  `⚠️ Pesanan *${o.orderNo}* dibatalkan — dana/sesuai kebijakan dikembalikan. Hubungi toko bila ada pertanyaan ya.`
    }[to] || `📋 Status pesanan *${o.orderNo}* kini: ${label}.`;
    return `🥬 *${st.storeName}*\n` + body + `\n— notifikasi otomatis dari aplikasi ${st.appName}`;
  }
  /* kirim WA status ke pelanggan; tandai entri riwayat agar tidak dobel kirim
     saat snapshot di-merge antar perangkat (pola sama dengan waNotified) */
  async function notifyCustomerStatus(order, to, hist){
    const c = cfg();
    if (!c.enabled || !c.token) return { ok: false, skip: true };
    if (!order || !order.phone || String(order.phone) === '—') return { ok: false, skip: true };
    if (hist && hist.waCustomer) return { ok: false, skip: true };
    const target = canon(order.phone);
    if (!target) return { ok: false, skip: true };
    const r = await sendText(target, statusMessage(order, to));
    if (r.ok){
      if (hist) hist.waCustomer = true;
      try{ App.db.save(); }catch(e){ /* abaikan */ }
    } else {
      c.lastErr = r.msg || 'tidak diketahui';
      console.warn('[wa] notifikasi status ke pelanggan gagal:', r.msg);
    }
    return r;
  }
  async function test(){
    const c = cfg();
    if (!c.token || !c.targetPhone) return App.ui.toast('Isi nomor WA tujuan & token dulu, lalu Simpan.', 'err');
    App.ui.toast('Mengirim pesan uji…', 'ok');
    const r = await sendText(c.targetPhone, `✅ *Pesan uji* dari aplikasi ${App.db.state.settings.appName} — notifikasi WhatsApp aktif! 🎉`);
    if (r.ok) App.ui.toast('Pesan uji terkirim — cek WhatsApp Anda 📲', 'ok');
    else App.ui.toast('Gagal: ' + r.msg + ' — periksa token/nomor; sebagian browser memblokir (CORS) — pesanan tetap dinotifikasi dari perangkat admin.', 'err');
    try{ App.db.save(); }catch(e){ /* abaikan */ }
    App.router.render();
  }
  return { cfg, canon, orderMessage, sendText, notifyNewOrder, notifyCustomerStatus, statusMessage, test };
})();

/* sync.js — Sinkronisasi cloud multi-perangkat (v0.8.0) + Cloud Storefront (v0.9.7)
   Seluruh data toko (produk, pesanan, pelanggan, pengaturan, gambar) disimpan
   sebagai SATU snapshot JSON di Supabase per "kode toko". Owner mengaktifkan
   sekali; perangkat lain cukup membuka tautan/QR pairing — data otomatis sama.
   - Push otomatis (debounce) setiap data berubah; pull otomatis saat boot bila
     cloud lebih baru. Konflik: penulis-terakhir-menang (versi di server).
   - Sesi login & keranjang belanja TIDAK disinkronkan (per perangkat).
   - Kode toko = "sandi" data: siapa pun yang tahu kodenya dapat membaca/menimpa.

   v0.9.7 — CLOUD STOREFRONT (kredensial tertanam di App.cfg.CLOUD):
   - autoConnect(): pengunjung BARU (termasuk mode samar) otomatis disambungkan
     ke data toko Owner — tampilan sama, akun bisa dipakai login di mana saja.
   - Perangkat PELANGGAN hanya menarik (read) snapshot + mengirim pesanan/akun
     ke ANTREAN cloud (and_mkt_queue_push) — TIDAK bisa menimpa snapshot toko.
   - Perangkat ADMIN (login Owner/Admin/Kasir/Gudang/Vendor) menarik antrean
     (pullQueue) lalu menmerge pesanan & akun baru ke data toko → notifikasi
     "Pesanan baru" muncul di dashboard Owner/Admin → push snapshot ke cloud.
   - pendingSync: pesanan/akun yang dibuat di perangkat ini tetap terlihat
     setelah pull (di-merge ulang) sampai benar-benar ada di snapshot cloud. */
App.sync = (function(){
  const U = App.util;
  const SIZE_LIMIT = 4 * 1024 * 1024;   /* batas aman body request Supabase */
  let pushTimer = null, _applying = false, _tickTimer = null;

  function cfg(){ return App.db.state.settings.sync || (App.db.state.settings.sync = { enabled: false, code: '', deviceLabel: '', cloudVersion: 0, lastPush: null, lastPull: null }); }
  function sb(){ return App.db.state.settings.supabase || {}; }
  function pending(){ const s = App.db.state; return s.pendingSync || (s.pendingSync = { orders: [], accounts: [] }); }
  /* kredensial tertanam dari config.js (opsional) */
  function baked(){ const c = App.cfg.CLOUD || {}; return (c.url && c.anonKey && c.code) ? c : null; }
  function linked(){ const c = cfg(); return !!(c.enabled && c.code && (sb().url || baked())); }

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
    delete s.pendingSync;      /* antrean per-perangkat tetap lokal */
    return s;
  }
  function applySnapshot(data, cloudVersion){
    const localSession = App.db.state.session || {};
    const localCarts = App.db.state.carts || {};
    const localPending = App.db.state.pendingSync || { orders: [], accounts: [] };
    const localDevice = cfg().deviceLabel;
    _applying = true;
    try{
      data.session = localSession;
      data.carts = localCarts;
      data.pendingSync = localPending;
      if (!data.settings) data.settings = {};
      data.settings.sync = Object.assign({}, data.settings.sync || {}, { enabled: true, deviceLabel: localDevice || 'perangkat ini', cloudVersion });
      App.db.adopt(data);
      remergePending();   /* pesanan/akun lokal yang belum ada di cloud tetap tampil */
    } finally { _applying = false; }
  }
  /* setelah pull: kembalikan entri pending yang belum ada di data cloud,
     dan buang yang sudah tergabung (id-nya sudah ada di snapshot) */
  function remergePending(){
    const s = App.db.state, p = pending();
    p.orders = (p.orders || []).filter(e => {
      if (!e || !e.order) return false;
      if (s.orders.some(o => o.id === e.order.id)) return false;   /* sudah ada — buang */
      s.orders.push(e.order);
      if (e.customer && !s.customers.some(c => c.id === e.customer.id)) s.customers.push(e.customer);
      if (e.user && !s.users.some(u => u.id === e.user.id)) s.users.push(e.user);
      return true;
    });
    p.accounts = (p.accounts || []).filter(e => {
      if (!e || !e.user) return false;
      const uIn = s.users.some(u => u.id === e.user.id);
      const cIn = !e.customer || s.customers.some(c => c.id === e.customer.id);
      if (!uIn) s.users.push(e.user);
      if (e.customer && !cIn) s.customers.push(e.customer);
      return !(uIn && cIn);   /* lengkap sudah ada → buang */
    });
  }

  /* ---------- kirim (push) — snapshot utuh; khusus perangkat ADMIN ---------- */
  function canPush(){
    const c = cfg();
    /* push otomatis hanya dari perangkat yang sedang login sbg admin
       DAN sudah pernah berhasil pull/push (cloudVersion > 0) — mencegah
       perangkat pelanggan/demo menimpa data toko di cloud. */
    return !!(c.enabled && c.code && sb().url && sb().anonKey && App.auth.isAdmin() && (c.cloudVersion || 0) > 0);
  }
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
      if (!res.ok) return { ok: false, msg: 'Cloud menolak penyimpanan (HTTP ' + res.status + ').' + (res.status === 404 ? ' Jalankan database/cloud-storefront.sql di SQL Editor Supabase.' : res.status === 401 ? ' Periksa kredensial di menu Integrasi.' : '') };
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
      if (!res.ok) return { ok: false, msg: 'Cloud menolak (HTTP ' + res.status + ').' + (res.status === 404 ? ' Jalankan database/cloud-storefront.sql di Supabase.' : '') };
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

  /* ---------- ANTREAN CLOUD (v0.9.7) — pesanan & akun dari pelanggan ----------
     Pelanggan tidak menimpa snapshot toko; kirimannya masuk antrean
     (and_mkt.incoming_queue) lalu dimerge oleh perangkat admin. */
  async function queuePush(kind, payload){
    const c = cfg();
    if (!c.enabled || !c.code || !sb().url || !sb().anonKey) return { ok: false };
    try{
      const res = await fetch(rpcUrl('and_mkt_queue_push'), {
        method: 'POST', headers: rpcHeaders(),
        body: JSON.stringify({ p_code: c.code, p_kind: kind, p_payload: payload })
      });
      if (!res.ok) return { ok: false, msg: 'HTTP ' + res.status + (res.status === 404 ? ' — jalankan database/cloud-storefront.sql di Supabase.' : '') };
      return { ok: true };
    }catch(e){ return { ok: false, msg: 'jaringan' }; }
  }
  /* kirim semua entri pending yang belum terkirim (dipanggil saat daftar/checkout/boot) */
  async function pushPending(){
    if (!linked()) return { ok: false, skipped: true };
    const p = pending(); let sent = 0;
    for (const e of (p.orders || [])){
      if (e.pushed) continue;
      const r = await queuePush('order', { order: e.order, customer: e.customer || null, user: e.user || null });
      if (r.ok){ e.pushed = true; sent++; }
    }
    for (const e of (p.accounts || [])){
      if (e.pushed) continue;
      const r = await queuePush('account', { user: e.user, customer: e.customer || null });
      if (r.ok){ e.pushed = true; sent++; }
    }
    if (sent){ _applying = true; App.db.save(); _applying = false; }
    return { ok: true, sent };
  }
  function enqueueOrder({ order, customer, user }){
    if (!linked() || !order || !order.id) return false;
    const p = pending();
    if ((p.orders || []).some(e => e.order && e.order.id === order.id)) return false;
    p.orders.push({ pushed: false, order, customer: customer || null, user: user || null });
    _applying = true; App.db.save(); _applying = false;   /* metadata — jangan picu push snapshot */
    (async () => {
      /* kirim WA dulu — flag waNotified ikut terbawa payload antrean,
         sehingga perangkat admin tidak mengirim dobel saat merge */
      try{ if (App.wa) await App.wa.notifyNewOrder(order); }catch(e){ /* abaikan */ }
      pushPending().catch(() => {});
    })();
    return true;
  }
  function enqueueAccount({ user, customer }){
    if (!linked() || !user || !user.id) return false;
    const p = pending();
    if ((p.accounts || []).some(e => e.user && e.user.id === user.id)) return false;
    p.accounts.push({ pushed: false, user, customer: customer || null });
    _applying = true; App.db.save(); _applying = false;
    pushPending().catch(() => {});
    return true;
  }

  /* ---------- tarik antrean (khusus perangkat admin) & merge ---------- */
  async function pullQueue(opts = {}){
    if (!linked() || !App.auth.isAdmin()) return { ok: false, skipped: true };
    try{
      const res = await fetch(rpcUrl('and_mkt_queue_list'), {
        method: 'POST', headers: rpcHeaders(),
        body: JSON.stringify({ p_code: cfg().code })
      });
      if (!res.ok) return { ok: false, msg: 'Antrean menolak (HTTP ' + res.status + ').' + (res.status === 404 ? ' Jalankan database/cloud-storefront.sql di Supabase SQL Editor.' : '') };
      const rows = await res.json();
      if (!Array.isArray(rows) || !rows.length) return { ok: true, newOrders: 0, newAccounts: 0 };
      const doneIds = []; let newOrders = 0, newAccounts = 0;
      for (const row of rows){
        const pl = row.payload || {};
        if (row.kind === 'order'){ if (mergeOrder(pl)) newOrders++; doneIds.push(row.id); }
        else if (row.kind === 'account'){ if (mergeAccount(pl)) newAccounts++; doneIds.push(row.id); }
      }
      if (doneIds.length){
        try{
          await fetch(rpcUrl('and_mkt_queue_done'), {
            method: 'POST', headers: rpcHeaders(),
            body: JSON.stringify({ p_code: cfg().code, p_ids: doneIds })
          });
        }catch(e){ /* antrean akan ditarik ulang nanti — merge di-skip via id */ }
      }
      if (newOrders || newAccounts){
        App.auth.audit('queue_merge', `Antrean cloud: ${newOrders} pesanan + ${newAccounts} akun pelanggan baru dimerge`);
        App.db.save();   /* memicu push snapshot otomatis (perangkat admin) */
        /* WA otomatis untuk pesanan yang belum dinotifikasi dari perangkat
           pelanggan (mis. offline/CORS gagal) — flag waNotified mencegah dobel */
        const waOn = App.wa && App.db.state.settings.waNotify && App.db.state.settings.waNotify.enabled;
        if (waOn){
          for (const row of rows){
            const o = row.payload && row.payload.order;
            if (row.kind === 'order' && o && !o.waNotified){
              try{ await App.wa.notifyNewOrder(o); }catch(e){ /* abaikan */ }
            }
          }
        }
      }
      return { ok: true, newOrders, newAccounts };
    }catch(e){
      return { ok: false, msg: 'Gagal menghubungi cloud — periksa koneksi internet.' };
    }
  }
  function mergeOrder(pl){
    const s = App.db.state, o = pl.order;
    if (!o || !o.id || s.orders.some(x => x.id === o.id)) return false;   /* sudah pernah dimerge */
    if (pl.customer && !s.customers.some(c => c.id === pl.customer.id)) s.customers.push(pl.customer);
    if (pl.user && !s.users.some(u => u.id === pl.user.id)) s.users.push(pl.user);
    s.orders.push(o);
    /* stok keluar + movement — cermin perilaku App.orders.create() */
    for (const it of (o.items || [])){
      const p = s.products.find(x => x.id === it.productId);
      if (p){
        p.stock = Math.max(0, p.stock - it.qty);
        s.movements.unshift({ id: U.uid(), productId: p.id, delta: -it.qty, type: 'order', ref: o.orderNo,
          note: 'Penjualan online (cloud)', by: o.customerName || 'pelanggan', at: o.createdAt || new Date().toISOString() });
      }
    }
    App.auth.notify('admin', 'Pesanan baru ' + o.orderNo,
      `${o.customerName || 'Pelanggan'} • ${U.rp(o.total)} • ${(o.paymentMethod || 'cod').toUpperCase()}`, '📦');
    return true;
  }
  function mergeAccount(pl){
    const s = App.db.state, u = pl.user;
    if (!u || !u.id || s.users.some(x => x.id === u.id)) return false;
    s.users.push(u);
    if (pl.customer && !s.customers.some(c => c.id === pl.customer.id)) s.customers.push(pl.customer);
    App.auth.notify('admin', 'Pelanggan baru mendaftar', `${u.name || 'Pelanggan'}${u.phone ? ' • WA ' + u.phone : ''}`, '🙋');
    return true;
  }

  /* ---------- boot: tarik bila cloud lebih baru + antrean ---------- */
  async function boot(){
    const c = cfg();
    if (!c.enabled || !c.code) return;
    try{ await pushPending(); }catch(e){ /* coba lagi nanti */ }
    const info = await infoRpc();
    if (info && (info.version || 0) > (c.cloudVersion || 0)){
      const r = await pull({});
      if (r.ok){ App.brands.apply(); App.router.render(); }
    }
    if (App.auth.isAdmin()){
      try{ await pullQueue({}); }catch(e){ /* abaikan */ }
    }
    realtimeConnect();
    startTick();
  }

  /* ---------- REALTIME Supabase (v0.11.0) ----------
     Berlangganan event pada and_mkt.sync_events (ditulis otomatis oleh
     fungsi save/queue_push/restore di database). Perangkat lain langsung
     menarik data terbaru / antrean baru — tanpa menunggu polling.
     - supabase-js dimuat dari CDN hanya saat dibutuhkan; bila gagal
       (offline/CDN diblokir), aplikasi tetap aman: fallback ke tick berkala.
     - tick tetap jalan sebagai jaring pengaman (jarang saat realtime aktif). */
  const rt = { client: null, channel: null, ok: false, tried: false };
  const SBJS_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js';
  function loadSupabaseJs(){
    return new Promise((resolve, reject) => {
      if (window.supabase && window.supabase.createClient) return resolve(window.supabase);
      const s = document.createElement('script');
      s.src = SBJS_URL; s.async = true;
      s.onload = () => (window.supabase && window.supabase.createClient) ? resolve(window.supabase) : reject(new Error('supabase-js tidak termuat'));
      s.onerror = () => reject(new Error('gagal memuat supabase-js (CDN)'));
      document.head.appendChild(s);
    });
  }
  async function realtimeConnect(force){
    if (!linked()) return;
    if (rt.tried && !force) return;
    rt.tried = true; rt.ok = false;
    if (force && rt.channel && rt.client){
      try{ await rt.client.removeChannel(rt.channel); }catch(e){ /* abaikan */ }
      rt.channel = null;
    }
    if (rt.channel) return;   /* sudah berlangganan */
    try{
      const SB = await loadSupabaseJs();
      rt.client = SB.createClient(sb().url, sb().anonKey, { realtime: { params: { eventsPerSecond: 5 } } });
      let pullT = null, queueT = null;
      rt.channel = rt.client.channel('and-mkt-sync-' + cfg().code)
        .on('postgres_changes',
          { event: 'INSERT', schema: 'and_mkt', table: 'sync_events', filter: 'sync_code=eq.' + cfg().code },
          (payload) => {
            const row = payload.new || {};
            if (row.kind === 'queue'){
              if (App.auth.isAdmin()){
                clearTimeout(queueT);
                queueT = setTimeout(() => { pullQueue({}).catch(() => {}); }, 700);
              }
            } else if ((row.version || 0) > (cfg().cloudVersion || 0)){
              clearTimeout(pullT);
              pullT = setTimeout(async () => {
                const r = await pull({});
                if (r.ok){ App.brands.apply(); App.router.render(); }
              }, 500);
            }
          })
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') rt.ok = true;
          else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') rt.ok = false;
        });
    }catch(e){
      rt.ok = false;   /* fallback: tick berkala tetap jalan */
    }
  }
  function rtState(){ return { connected: rt.ok, subscribed: !!rt.channel }; }

  /* ---------- BACKUP CLOUD (v0.11.0) ----------
     Setiap penyimpanan otomatis membuat backup di server (maks 30 terakhir).
     Owner dapat melihat riwayat & memulihkan versi dari Pengaturan →
     Sinkronisasi. Restore menulis versi BARU (bukan menimpa), sehingga
     riwayat tetap utuh. */
  async function listBackups(){
    if (!linked()) return { ok: false, msg: 'Sinkronisasi belum aktif.' };
    try{
      const res = await fetch(rpcUrl('and_mkt_sync_backups'), {
        method: 'POST', headers: rpcHeaders(),
        body: JSON.stringify({ p_code: cfg().code })
      });
      if (!res.ok) return { ok: false, msg: 'Cloud menolak (HTTP ' + res.status + ').' + (res.status === 404 ? ' Jalankan ulang database/cloud-storefront.sql terbaru (v0.11) di Supabase SQL Editor.' : '') };
      const rows = await res.json();
      return { ok: true, rows: Array.isArray(rows) ? rows : [] };
    }catch(e){
      return { ok: false, msg: 'Gagal menghubungi cloud — periksa koneksi internet.' };
    }
  }
  async function restoreBackup(version){
    if (!linked()) return { ok: false, msg: 'Sinkronisasi belum aktif.' };
    try{
      const res = await fetch(rpcUrl('and_mkt_sync_restore'), {
        method: 'POST', headers: rpcHeaders(),
        body: JSON.stringify({ p_code: cfg().code, p_version: version })
      });
      if (!res.ok) return { ok: false, msg: 'Cloud menolak (HTTP ' + res.status + ').' + (res.status === 404 ? ' Jalankan ulang database/cloud-storefront.sql terbaru (v0.11).' : '') };
      const r = await pull({});
      if (r.ok){
        /* audit SETELAH pull — pull mengganti seluruh state, entri yang
           ditulis sebelumnya akan tertimpa */
        App.auth.audit('sync_restore', 'Data toko dipulihkan dari backup cloud versi ' + version + ' (menjadi versi baru)');
        App.brands.apply(); App.router.render();
      }
      return { ok: true };
    }catch(e){
      return { ok: false, msg: 'Gagal menghubungi cloud — periksa koneksi internet.' };
    }
  }

  /* ---------- tick berkala (jaring pengaman): update status pesanan
     pelanggan + tarik antrean admin. Interval 20 dtk; saat realtime aktif
     hanya dijalankan tiap ~1 menit (realtime sudah instan).
     Hanya saat tab terlihat & tidak sedang mengisi form ---------- */
  let _tickCount = 0;
  function startTick(){
    if (_tickTimer) return;
    _tickTimer = setInterval(async () => {
      _tickCount++;
      if (rt.ok && _tickCount % 3 !== 0) return;   /* realtime aktif → jarangkan */
      if (!linked() || !navigator.onLine) return;
      if (document.visibilityState !== 'visible') return;
      const ae = document.activeElement;
      if (ae && ['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName)) return;
      if (document.querySelector('.modal-backdrop')) return;
      try{
        const c = cfg();
        const info = await infoRpc();
        if (info && (info.version || 0) > (c.cloudVersion || 0)){
          const r = await pull({});
          if (r.ok){ App.brands.apply(); App.router.render(); return; }
        }
        if (App.auth.isAdmin()) await pullQueue({});
      }catch(e){ /* diam */ }
    }, 20000);
  }

  /* ---------- dipanggil dari App.db.save() — push otomatis debounce ---------- */
  function onChange(){
    if (_applying) return;
    if (!canPush()) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => { push(false).then(r => { if (!r.ok && r.msg) console.warn('[sync]', r.msg); }); }, 4000);
  }

  /* ---------- CLOUD STOREFRONT: sambungkan otomatis (v0.9.7) ---------- */
  /* selamatkan data nyata di perangkat lama (belum tersambung): pesanan &
     akun pelanggan lokal → pendingSync, agar (1) tidak hilang saat pull dan
     (2) terkirim ke antrean cloud → sampai ke Owner. Data seed diabaikan. */
  function salvageLocal(){
    const s = App.db.state, p = pending();
    const seedId = id => /^(u-[a-z]+|cs\d+|o\d+|v\d+|m\d+|p\d+|c\d+)$/.test(String(id));
    for (const o of (s.orders || [])){
      if (seedId(o.id)) continue;
      if ((p.orders || []).some(e => e.order && e.order.id === o.id)) continue;
      p.orders.push({ pushed: false, order: o,
        customer: (s.customers || []).find(c => c.id === o.customerId) || null, user: null });
    }
    for (const u of (s.users || [])){
      if (u.role !== 'customer' || seedId(u.id)) continue;   /* akun staf tidak pernah diselamatkan dari perangkat sembarangan */
      if ((p.accounts || []).some(e => e.user && e.user.id === u.id)) continue;
      p.accounts.push({ pushed: false, user: u,
        customer: (s.customers || []).find(c => c.userId === u.id) || null });
    }
  }
  const DISMISS_KEY = 'and_mkt_001_link_dismiss';
  function showConnectBanner(){
    if (localStorage.getItem(DISMISS_KEY)) return;
    if (document.getElementById('cloud-link-banner')) return;
    const el = document.createElement('div');
    el.id = 'cloud-link-banner';
    el.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:80;background:var(--brand,#2E7D32);color:#fff;padding:12px 16px calc(12px + env(safe-area-inset-bottom));display:flex;gap:10px;align-items:center;flex-wrap:wrap;box-shadow:0 -6px 24px rgba(0,0,0,.25);font-size:13.5px';
    el.innerHTML = `
      <span style="flex:1;min-width:220px">☁️ <b>Sambungkan ke data toko</b> — agar pesanan &amp; akunmu sampai ke penjual dan tersimpan di semua perangkat.</span>
      <button class="btn btn-primary btn-sm" id="clb-go" style="background:#fff;color:var(--brand,#2E7D32);border-color:#fff">Sambungkan</button>
      <button class="btn btn-sm" id="clb-no" style="background:transparent;color:#fff;border:1px solid rgba(255,255,255,.5)">Nanti</button>`;
    document.body.appendChild(el);
    document.getElementById('clb-go').onclick = async () => {
      el.remove();
      App.ui.toast('Menyambungkan ke data toko…', 'ok');
      const r = await linkNow({ pull: true });
      if (r.ok){ App.ui.toast('Perangkat tersambung — data toko dimuat 🎉', 'ok'); App.brands.apply(); App.router.render(); }
      else if (r.empty){ App.ui.toast('Cloud belum berisi data toko — perangkat ini tetap tersambung. Owner perlu mengirim data toko dari Pengaturan → Sinkronisasi.', 'warn'); }
      else App.ui.toast(r.msg + ' Perangkat ini tetap tersambung — coba lagi nanti.', 'err');
    };
    document.getElementById('clb-no').onclick = () => { localStorage.setItem(DISMISS_KEY, '1'); el.remove(); };
  }
  /* sambungkan perangkat ini ke toko (kredensial tertanam) — salvage lalu pull */
  async function linkNow(opts = {}){
    const CL = baked();
    if (!CL) return { ok: false, msg: 'Kredensial cloud belum tertanam di config.js.' };
    salvageLocal();
    const st = App.db.state.settings;
    st.supabase = { url: CL.url, anonKey: CL.anonKey, status: 'connected', lastTested: new Date().toISOString() };
    const c = cfg();
    c.code = CL.code;
    if (!c.deviceLabel) c.deviceLabel = deviceGuess();
    c.enabled = true;
    _applying = true; App.db.save(); _applying = false;
    const r = await pull({ toast: false });
    pushPending().catch(() => {});
    startTick();
    realtimeConnect(true);
    return r.ok ? r : (r.msg === 'Belum ada data di cloud untuk kode toko ini.' ? { ok: false, empty: true, msg: r.msg } : r);
  }
  /* dipanggil dari main.js SEBELUM router.start() — fresh = browser baru/samar */
  async function autoConnect(fresh){
    const CL = baked();
    if (!CL) return;                                   /* config.js belum diisi → perilaku v0.9.6 */
    const c = cfg();
    if (c.enabled && c.code && c.code !== CL.code) return;   /* tersambung ke toko lain via pairing — hormati */
    if (c.enabled && c.code === CL.code){
      /* sudah tersambung — pastikan kredensial mutakhir dari config (mis. key diganti) */
      if (sb().url !== CL.url || sb().anonKey !== CL.anonKey){
        App.db.state.settings.supabase = { url: CL.url, anonKey: CL.anonKey, status: 'connected', lastTested: new Date().toISOString() };
        _applying = true; App.db.save(); _applying = false;
      }
      return;
    }
    if (fresh){
      /* pengunjung baru / mode samar: sambung otomatis + tarik data toko */
      await linkNow({ pull: true });
    } else {
      /* perangkat lama dengan data lokal: minta persetujuan (banner) */
      showConnectBanner();
    }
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
    if (!sb().url && !baked())
      return App.ui.toast('Hubungkan Supabase dulu di menu Integrasi (uji koneksi berhasil), lalu aktifkan sinkronisasi.', 'err');
    if (!c.code) c.code = (baked() ? baked().code : genCode());
    if (!c.deviceLabel) c.deviceLabel = deviceGuess();
    c.enabled = true;
    App.db.save();
    const r = await push(true);
    startTick();
    realtimeConnect(true);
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

  return { push, pull, boot, onChange, enable, disable, cfg, genCode, shareLink, parsePairing, pairingPayload,
    applySnapshot, deviceGuess, canPush, linked, baked, autoConnect, linkNow, showConnectBanner,
    enqueueOrder, enqueueAccount, pushPending, pullQueue, salvageLocal,
    realtimeConnect, rtState, listBackups, restoreBackup };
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
    st.supabase = { url: o.u, anonKey: o.k || '', status: 'connected', lastTested: new Date().toISOString() };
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
