/* sync.js — sinkronisasi CLOUD otomatis via Supabase (v0.7.5).
   Masalah yang diperbaiki: sebelumnya data hanya tersimpan di localStorage
   per-perangkat — saat aplikasi dibuka di HP/tablet/komputer lain, data
   tidak sama. Kini:
   • PUSH  — setiap App.db.save() menjadwalkan pengiriman snapshot state
     (tanpa session/carts) ke RPC and_mkt.sync_push (tabel and_mkt.app_state),
     debounce 2,5 detik; otomatis diulang saat online kembali.
   • PULL  — data terbaru ditarik via RPC and_mkt.sync_pull saat boot
     (perangkat tanpa data lokal), berkala tiap 45 detik, dan saat tab
     kembali aktif. Edit lokal yang belum terkirim tidak pernah ditimpa.
   • AMAN  — akses cloud dilindungi passphrase sinkronisasi (min. 8 karakter,
     sama di semua perangkat; perangkat pertama menetapkannya — server-side).
   Konflik antar perangkat: last-writer-wins (revisi server monotonik) —
   hindari mengedit di dua perangkat bersamaan. Tamu tanpa kredensial
   tetap mode lokal-demo (lihat admin/integrasi.js). */
App.sync = (function(){
  const POLL_MS = 45000;            /* cek revisi cloud tiap 45 detik */
  const PUSH_DEBOUNCE_MS = 2500;    /* kirim 2,5 dtk setelah perubahan terakhir */
  const PUSH_RETRY_MS = 20000;      /* ulangi otomatis bila gagal */
  const DEVICE_KEY = 'and_mkt_001_device';

  let deviceId = null, deviceLabel = null;
  let pollTimer = null, pushTimer = null;
  let pushing = false, pendingPush = false, started = false;
  let lastToastKey = null;
  /* status untuk tampilan (halaman Integrasi) */
  const st = {
    mode: 'idle',          /* idle | synced | pushing | offline | locked | error */
    lastPullAt: null, lastPushAt: null, lastError: null,
    cloudRev: 0, cloudAt: null, cloudDevice: null
  };

  /* ---------- konfigurasi ----------
     Dua sumber: state.settings.supabase (ikut tersinkron antar perangkat)
     dan "boot config" perangkat (localStorage) — dipakai saat state belum
     ada (perangkat baru menarik data cloud SEBELUM seed) atau setelah reset. */
  const BOOT_CFG_KEY = 'and_mkt_001_sb';
  function readBootCfg(){
    try { const raw = localStorage.getItem(BOOT_CFG_KEY); return raw ? JSON.parse(raw) : null; }
    catch(e){ return null; }
  }
  function writeBootCfg(c){
    try {
      localStorage.setItem(BOOT_CFG_KEY, JSON.stringify({
        url: c.url || '', anonKey: c.anonKey || '',
        syncToken: c.syncToken || '', autoSync: !!c.autoSync
      }));
    } catch(e){}
  }
  /* salin kredensial perangkat ke state bila state belum punya (mis. setelah
     seed/reset) — agar snapshot yang di-push selalu membawa kredensial */
  function restoreCfgToState(){
    const s = App.db.state;
    if (!s || !s.settings) return;
    const boot = readBootCfg();
    const cur = s.settings.supabase;
    if (boot && (boot.url || boot.anonKey) && !(cur && cur.url)){
      s.settings.supabase = Object.assign({}, cur || {}, {
        url: boot.url, anonKey: boot.anonKey, syncToken: boot.syncToken || '', autoSync: !!boot.autoSync,
        status: (cur && cur.status) || 'not_configured', lastTested: null, testDetail: null
      });
      App.db.saveLocal();
    }
  }
  function cfg(){
    const s = App.db.state;
    const a = (s && s.settings && s.settings.supabase) || null;
    const b = readBootCfg();
    if (a && (a.url || a.anonKey)) return a;
    if (b && (b.url || b.anonKey)) return b;
    return a || b || null;
  }
  /* simpan konfigurasi perangkat (dipanggil halaman Integrasi saat menyimpan) */
  function persistCfg(){
    const c = cfg();
    if (c) writeBootCfg(c);
  }
  /* sinkronisasi otomatis aktif: kredensial + passphrase valid + toggle nyala */
  function active(){
    const c = cfg();
    return !!(c && c.autoSync && /^https:\/\/.+/.test(c.url || '') && c.anonKey && (c.syncToken || '').length >= 8);
  }
  /* siap untuk aksi manual (toggle boleh mati) */
  function ready(){
    const c = cfg();
    return !!(c && /^https:\/\/.+/.test(c.url || '') && c.anonKey && (c.syncToken || '').length >= 8);
  }
  function localRev(){ return (App.db.state && App.db.state._sync && App.db.state._sync.rev) || 0; }

  /* ---------- identitas perangkat (diagnostic cloud) ---------- */
  function device(){
    if (deviceId) return deviceId;
    try { deviceId = localStorage.getItem(DEVICE_KEY) || ''; } catch(e){}
    if (!deviceId){
      deviceId = (App.util.uid ? App.util.uid() : 'dev-' + Date.now());
      try { localStorage.setItem(DEVICE_KEY, deviceId); } catch(e){}
    }
    return deviceId;
  }
  function label(){
    if (deviceLabel) return deviceLabel;
    const ua = navigator.userAgent || '';
    const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS'
      : /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'Perangkat';
    const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome'
      : /Firefox\//i.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    deviceLabel = br + ' • ' + os + ' • #' + device().slice(0, 4);
    return deviceLabel;
  }

  /* ---------- panggilan RPC Supabase ---------- */
  async function rpc(fn, body, timeoutMs){
    const c = cfg();
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), timeoutMs || 20000);
    try{
      const res = await fetch((c.url || '').replace(/\/+$/, '') + '/rest/v1/rpc/' + fn, {
        method: 'POST',
        headers: { 'apikey': c.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctl.signal
      });
      let json = null;
      try { json = await res.json(); } catch(e){ /* body kosong */ }
      return { res, json };
    } finally { clearTimeout(t); }
  }

  /* ---------- PUSH: kirim snapshot ---------- */
  function snapshot(){
    const s = App.db.state;
    const out = {};
    /* sesi login & keranjang = per-perangkat, tidak ikut cloud */
    for (const k in s) if (k !== 'session' && k !== 'carts' && k !== '_sync') out[k] = s[k];
    if (out.wishlist && typeof out.wishlist === 'object'){
      const w = Object.assign({}, out.wishlist);
      delete w['g:anon'];          /* wishlist tamu = per-perangkat */
      out.wishlist = w;
    }
    return out;
  }
  async function pushNow(opts = {}){
    if (!active() && !opts.force){ return { ok: false, why: 'inactive' }; }
    if (!App.db.state){ return { ok: false, why: 'nostate' }; }
    if (!navigator.onLine && !opts.force){ st.mode = 'offline'; return { ok: false, why: 'offline' }; }
    const c = cfg();
    restoreCfgToState();          /* snapshot harus membawa kredensial bila state belum punya */
    try{
      st.mode = 'pushing';
      const { res, json } = await rpc('sync_push', {
        p_token: c.syncToken,
        p_app_code: App.cfg.APP_CODE,
        p_data: snapshot(),
        p_base_revision: localRev(),
        p_device: label()
      }, opts.timeoutMs);
      if (!res.ok){
        if (res.status === 401 || res.status === 403){
          st.mode = 'locked';
          st.lastError = 'Passphrase sinkronisasi DITOLAK cloud (HTTP ' + res.status + '). Periksa halaman Integrasi — passphrase harus sama dengan perangkat pertama.';
          toastOnce('locked', '❌ Passphrase sinkronisasi ditolak cloud', 'err');
          return { ok: false, why: 'locked' };
        }
        st.mode = 'error';
        st.lastError = 'Gagal mengirim ke cloud: HTTP ' + res.status +
          ((json && json.message) ? ' — ' + json.message : '');
        toastOnce('error', '⚠️ Gagal mengirim ke cloud — dicoba lagi otomatis', 'warn');
        return { ok: false, why: 'http' + res.status };
      }
      const row = (Array.isArray(json) && json[0]) || {};
      App.db.markSynced(row.v_revision || (localRev() + 1), row.v_updated_at || new Date().toISOString());
      st.mode = 'synced'; st.lastPushAt = new Date().toISOString();
      st.cloudRev = localRev(); st.lastError = null; lastToastKey = null;
      writeBootCfg(cfg());        /* segarkan salinan kredensial perangkat */
      return { ok: true };
    }catch(e){
      st.mode = navigator.onLine ? 'error' : 'offline';
      st.lastError = 'Jaringan gagal saat mengirim: ' + ((e && e.message) || e);
      return { ok: false, why: 'network' };
    }
  }

  /* ---------- PULL: tarik snapshot ---------- */
  async function pullOnce(opts = {}){
    const c = cfg();
    if (!c || !/^https:\/\/.+/.test(c.url || '') || !c.anonKey) return { status: 'noconfig' };
    try{
      const { res, json } = await rpc('sync_pull', {
        p_token: c.syncToken || '',
        p_meta: !!opts.meta,
        p_app_code: App.cfg.APP_CODE
      }, opts.timeoutMs);
      if (res.status === 401 || res.status === 403){
        st.mode = 'locked';
        st.lastError = 'Passphrase sinkronisasi DITOLAK cloud (HTTP ' + res.status + ').';
        toastOnce('locked', '❌ Passphrase sinkronisasi ditolak cloud', 'err');
        return { status: 'locked' };
      }
      if (!res.ok){
        st.mode = 'error';
        st.lastError = 'Gagal menarik data cloud: HTTP ' + res.status +
          ((json && json.message) ? ' — ' + json.message : '');
        return { status: 'error' };
      }
      const rows = Array.isArray(json) ? json : [];
      if (!rows.length){ st.lastError = null; return { status: 'empty' }; }
      const r = rows[0];
      st.lastPullAt = new Date().toISOString(); st.lastError = null;
      const row = { data: r.data, revision: Number(r.revision) || 0, updated_at: r.updated_at, device: r.device };
      st.cloudRev = row.revision; st.cloudAt = row.updated_at; st.cloudDevice = row.device;
      return { status: 'ok', row };
    }catch(e){
      st.mode = navigator.onLine ? 'error' : 'offline';
      st.lastError = 'Jaringan gagal saat menarik data: ' + ((e && e.message) || e);
      return { status: 'error' };
    }
  }
  /* tarik & terapkan bila cloud lebih baru. Edit lokal belum terkirim
     TIDAK ditimpa (push akan menyusul — last-writer-wins). */
  async function pullAndApply(opts = {}){
    if (!App.db.state) return { status: 'nostate' };
    const r = await pullOnce(opts);
    if (r.status !== 'ok') return r;
    const row = r.row;
    if (!opts.force && row.revision <= localRev()) return { status: 'same' };
    if (!opts.force && App.db.isDirty()) return { status: 'pending' };
    if (!row.data || row.data._v !== App.db.state._v){   /* snapshot versi beda — jangan rusak state lokal */
      st.lastError = 'Snapshot cloud berversi _v=' + (row.data && row.data._v) + ' — tidak kompatibel dengan aplikasi ini (_v=' + App.db.state._v + ').';
      return { status: 'incompatible' };
    }
    App.db.adoptCloud(row);
    restoreCfgToState();          /* bila snapshot cloud tanpa kredensial, pakai punya perangkat ini */
    st.mode = 'synced';
    if (opts.rerender !== false){
      try { if (App.router && App.router.render) App.router.render(); } catch(e){}
    }
    return { status: 'adopted', row };
  }

  /* ---------- pemanggilan dari db.save() ---------- */
  function onSave(){
    if (!active()) return;
    schedulePush();
  }
  function schedulePush(delay){
    if (!active()) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(runPush, delay == null ? PUSH_DEBOUNCE_MS : delay);
  }
  async function runPush(){
    if (!active()) return;
    if (!App.db.isDirty()){ return; }   /* tidak ada perubahan — jangan dorong snapshot identikal (revisi sia-sia) */
    if (pushing){ pendingPush = true; return; }
    pushing = true;
    try{
      const r = await pushNow();
      if (!r.ok && (r.why === 'offline' || r.why === 'network' || r.why && r.why.startsWith('http'))){
        schedulePush(PUSH_RETRY_MS);   /* ulangi otomatis */
      }
    } finally {
      pushing = false;
      if (pendingPush){ pendingPush = false; schedulePush(100); }
    }
  }

  /* ---------- polling & siklus ---------- */
  async function poll(){
    if (!active() || !App.db.state) return;
    if (App.db.isDirty()){ schedulePush(300); return; }   /* dorong dulu perubahan lokal */
    const m = await pullOnce({ meta: true });
    if (m.status === 'empty'){
      /* cloud masih kosong & perangkat ini belum pernah sinkron → inisialisasi */
      if (!App.db.state._sync){ await pushNow({ force: true }); }
      return;
    }
    if (m.status === 'ok' && m.row.revision > localRev()){
      const r = await pullAndApply({ rerender: true });
      if (r.status === 'adopted'){
        App.ui.toast('🔄 Data diperbarui dari cloud (rev ' + m.row.revision + ')', 'ok');
        lastToastKey = null;
      }
    }
  }
  function pollSoon(delay){
    setTimeout(poll, delay == null ? 1500 : delay);
  }

  function start(){
    if (started) return;
    started = true;
    if (!active()){ st.mode = 'idle'; }
    window.addEventListener('online', () => {
      if (active()){ schedulePush(500); pollSoon(800); }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && active()){
        pollSoon(400);
        if (App.db.isDirty()) schedulePush();
      }
    });
    pollTimer = setInterval(poll, POLL_MS);
    /* dorong perubahan yang belum terkirim (mis. aplikasi ditutup saat offline) */
    if (active() && App.db.isDirty()) schedulePush(1200);
    pollSoon(2500);
  }

  /* ---------- boot: perangkat tanpa data lokal ---------- */
  async function pullFirst(){
    /* dipanggil main.js SEBELUM seeding — kembalikan row cloud atau null */
    if (!active()) return null;
    const r = await pullOnce({ timeoutMs: 9000 });
    if (r.status === 'ok' && r.row && r.row.data && r.row.data._v === 5) return r.row;
    if (r.status === 'ok') st.lastError = 'Snapshot cloud berversi _v=' + (r.row.data && r.row.data._v) + ' (aplikasi ini _v=5) — diabaikan.';
    return null;
  }

  /* ---------- aksi manual (halaman Integrasi) ---------- */
  async function syncNow(){
    if (!ready()) return { status: 'notready' };
    let pushed = null;
    if (App.db.isDirty()) pushed = await pushNow({ force: true });
    const r = await pullAndApply({ rerender: true });
    return { pushed: pushed && pushed.ok, pull: r.status, row: r.row || null };
  }
  async function forcePush(){ return pushNow({ force: true }); }
  async function forcePull(){ return pullAndApply({ force: true, rerender: true }); }

  /* ---------- status untuk UI ---------- */
  function getStatus(){
    return {
      active: active(), ready: ready(),
      mode: st.mode, lastError: st.lastError,
      lastPullAt: st.lastPullAt, lastPushAt: st.lastPushAt,
      localRev: localRev(), cloudRev: st.cloudRev,
      cloudAt: st.cloudAt, cloudDevice: st.cloudDevice,
      dirty: App.db.isDirty(),
      device: label(), deviceId: device()
    };
  }

  /* toast sekali per jenis masalah (tidak spam tiap 45 dtk) */
  function toastOnce(key, msg, type){
    if (lastToastKey === key) return;
    lastToastKey = key;
    try { App.ui.toast(msg, type); } catch(e){}
  }

  return { active, ready, onSave, start, pullFirst, pullOnce, pullAndApply,
    pushNow, syncNow, forcePush, forcePull, getStatus, snapshot,
    persistCfg, restoreCfgToState, _poll: poll, _st: st };
})();
