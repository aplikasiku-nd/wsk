#!/usr/bin/env node
/* tests/sync-test.js — uji fungsional sinkronisasi cloud (v0.7.5)
   Memuat modul ASLI (config.js + db.js + sync.js) di konteks VM Node dengan
   mock browser (localStorage, fetch, navigator) dan SIMULATOR server
   Supabase RPC yang mencerminkan perilaku database/sync.sql persis:
     • sync_push : validasi passphrase (sha256), upsert, revisi = max(revisi, dasar)+1
     • sync_pull : 403 bila passphrase salah, [] bila snapshot kosong, p_meta ringan
     • jendela inisialisasi: cloud tanpa passphrase + token ≥8 → boleh push
   Menjalankan skenario nyata lintas "perangkat" (HP/tablet/PC). */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const sha256 = s => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
let pass = 0, fail = 0;
function ok(cond, name){
  if (cond){ pass++; console.log('  ✅', name); }
  else { fail++; console.log('  ❌', name); }
}

/* ---------- simulator server Supabase (cermin database/sync.sql) ---------- */
function makeServer(){
  return {
    tokenHash: null,          /* null = belum diinisialisasi */
    state: null,              /* { app_code, data, revision, updated_at, device } */
    calls: [],
    async fetch(url, opts = {}){
      this.calls.push(url);
      const body = opts.body ? JSON.parse(opts.body) : {};
      await sleep(5);
      const m = /\/rest\/v1\/rpc\/(sync_pull|sync_push)$/.exec(url);
      const reply = (status, obj) => ({ ok: status >= 200 && status < 300, status, json: async () => obj });
      if (!m) return reply(404, { message: 'not found: ' + url });
      const tokenOk = !!this.tokenHash && sha256(body.p_token || '') === this.tokenHash;
      const canInit = !this.tokenHash && (body.p_token || '').length >= 8;
      if (m[1] === 'sync_pull'){
        if (!(tokenOk || canInit)) return reply(403, { code: '42501', message: 'SYNC_TOKEN_INVALID: passphrase sinkronisasi salah' });
        if (!this.state) return reply(200, []);
        const r = this.state;
        return reply(200, [ body.p_meta
          ? { data: null, revision: r.revision, updated_at: r.updated_at, device: r.device }
          : { data: r.data, revision: r.revision, updated_at: r.updated_at, device: r.device } ]);
      }
      /* sync_push */
      if (!(tokenOk || canInit)) return reply(403, { code: '42501', message: 'SYNC_TOKEN_INVALID' });
      if (!body.p_data || typeof body.p_data !== 'object') return reply(400, { code: '22023', message: 'SYNC_DATA_INVALID' });
      const rev = this.state ? Math.max(this.state.revision, body.p_base_revision || 0) + 1 : 1;
      this.state = { app_code: body.p_app_code, data: body.p_data, revision: rev, updated_at: new Date().toISOString(), device: body.p_device };
      if (canInit) this.tokenHash = sha256(body.p_token);
      return reply(200, [{ v_revision: rev, v_updated_at: this.state.updated_at }]);
    }
  };
}

/* ---------- harness: muat modul asli di VM ---------- */
function makeApp(server, presetLS = {}){
  const ls = Object.assign({}, presetLS);
  const store = new Map(Object.entries(ls));
  const localStorageMock = {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k)
  };
  const toasts = [], renders = [];
  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise,
    AbortController,
    crypto: crypto.webcrypto,
    navigator: { onLine: true, userAgent: 'SyncTest • Node' },
    document: { addEventListener(){}, visibilityState: 'visible' },
    location: {},
    localStorage: localStorageMock,
    fetch: (u, o) => server.fetch(u, o)
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const f of ['src/js/core/util.js', 'src/js/core/config.js', 'src/js/core/db.js', 'src/js/core/sync.js'])
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
  sandbox.App.ui = { toast: (m, t) => toasts.push({ m, t }) };
  sandbox.App.router = { render: () => renders.push(1) };
  sandbox.App.brands = { apply(){} };
  return {
    App: sandbox.App, server, store, toasts, renders,
    ls: localStorageMock,
    dump: () => Object.fromEntries(store.entries())
  };
}

const SB = { url: 'https://projek.supabase.co', anonKey: 'sb_publishable_dummy', status: 'connected', lastTested: null, syncToken: 'rahasia-warung-2026', autoSync: true };
function makeState(over = {}){
  return Object.assign({
    _v: 5, _code: 'AND-MKT-001', createdAt: new Date().toISOString(),
    settings: { storeName: 'Warung Sayur Kita', appName: 'Warung Sayur Kita', supabase: { ...SB } },
    categories: [{ id: 'c1', name: 'Sayuran', slug: 'sayuran', emoji: '🥬' }],
    products: [{ id: 'p1', sku: 'WSK-SAY-001', name: 'Bayam', price: 5000, stock: 10 }],
    orders: [{ id: 'o1', orderNo: 'WSK-260101-001', total: 15000 }],
    users: [], customers: [], movements: [], notifications: [], auditLogs: [],
    vendors: [], settlements: [], packages: [], subscriptions: [],
    carts: { 'g:anon': [{ productId: 'p1', qty: 3 }] },
    wishlist: { 'g:anon': ['p1'], 'u:u1': ['p2'] },
    session: { userId: 'u1' }
  }, over);
}

(async function main(){
  console.log('== T1: boot perangkat baru — data turun dari cloud, sesi/keranjang lokal tetap ==');
  {
    const server = makeServer();
    server.tokenHash = sha256('rahasia-warung-2026');          /* cloud terkunci */
    server.state = { app_code: 'AND-MKT-001', data: makeState(), revision: 7, updated_at: new Date().toISOString(), device: 'Chrome • Android • #abcd' };
    const t = makeApp(server);                                 /* perangkat BARU: localStorage kosong */
    ok(t.App.db.init() === null, 'localStorage kosong → state null');
    ok(t.App.sync.active() === false, 'tanpa kredensial apa pun → sinkronisasi belum aktif');
    /* simulasi pemilik mengisi kredensial di Integrasi (persistCfg menulis boot cfg) */
    t.App.db.adopt(makeState({ products: [{ id: 'p9', sku: 'X', name: 'Lokal', price: 1, stock: 1 }] }));
    t.App.db.state.settings.supabase = { ...SB };
    t.App.sync.persistCfg();
    t.App.db.resetAll();                                      /* bersihkan state — perangkat baru murni */
    const cloud = await t.App.sync.pullFirst();
    ok(!!cloud && cloud.revision === 7, 'pullFirst mengembalikan snapshot cloud rev 7');
    t.App.db.adoptCloud(cloud);
    ok(t.App.db.state.products.length === 1 && t.App.db.state.products[0].name === 'Bayam', 'data produk = data cloud (bukan seed lokal)');
    ok(t.App.db.state._sync && t.App.db.state._sync.rev === 7, '_sync.rev = 7');
    ok(t.App.db.isDirty() === false, 'setelah adopt cloud tidak dirty (tidak ada push balik sia-sia)');
    ok(t.App.db.state.session && Object.keys(t.App.db.state.session).length === 0, 'perangkat baru: sesi login kosong (tidak mewarisi sesi perangkat lain)');
  }

  console.log('== T2: setiap save() otomatis ter-PUSH ke cloud (debounce) ==');
  {
    const server = makeServer();
    const t = makeApp(server);
    t.App.db.adopt(makeState());                              /* rev 0, belum pernah sinkron */
    t.App.sync.persistCfg();
    t.App.db.state.products.push({ id: 'p2', sku: 'WSK-SAY-002', name: 'Kangkung', price: 4000, stock: 20 });
    t.App.db.save();                                           /* harus memicu push terjadwal */
    await sleep(3200);                                         /* tunggu debounce 2,5 dtk */
    ok(!!server.state, 'snapshot terkirim ke server');
    ok(server.state && server.state.revision === 1, 'revisi pertama = 1 (inisialisasi cloud)');
    ok(server.tokenHash === sha256('rahasia-warung-2026'), 'perangkat pertama mengunci passphrase');
    ok(server.state && server.state.data.products.some(p => p.name === 'Kangkung'), 'perubahan produk sampai ke cloud');
    ok(t.App.db.state._sync && t.App.db.state._sync.rev === 1, '_sync.rev lokal = 1 setelah push');
    ok(t.App.db.isDirty() === false, 'dirty ter-clear setelah push berhasil');
    ok(!server.state.data.session && !server.state.data.carts && !server.state.data._sync,
      'snapshot TIDAK membawa session/carts/_sync');
    ok(!server.state.data.wishlist['g:anon'] && server.state.data.wishlist['u:u1'],
      'wishlist tamu (g:anon) dikecualikan; wishlist akun ikut');
    ok(server.state.data.settings.supabase.url === SB.url, 'snapshot membawa kredensial (agar perangkat lain konsisten)');
  }

  console.log('== T3: perangkat lain mengubah data → poll menarik & menerapkan otomatis ==');
  {
    const server = makeServer();
    server.tokenHash = sha256('rahasia-warung-2026');
    const t = makeApp(server);
    t.App.db.adoptCloud({ data: makeState(), revision: 4, updated_at: new Date().toISOString(), device: 'HP Owner' });
    t.App.db.state.session = { userId: 'u9' };                 /* sesi login di perangkat ini */
    /* HP owner push rev 5 */
    server.state = { app_code: 'AND-MKT-001', data: makeState({ products: [{ id: 'p1', sku: 'WSK-SAY-001', name: 'Bayam Organic', price: 6000, stock: 9 }] }),
      revision: 5, updated_at: new Date().toISOString(), device: 'HP Owner' };
    await t.App.sync._poll();
    ok(t.App.db.state.products[0].name === 'Bayam Organic', 'poll menerapkan data terbaru dari perangkat lain');
    ok(t.App.db.state._sync.rev === 5, '_sync.rev naik ke 5');
    ok(t.App.db.state.session.userId === 'u9', 'sesi login lokal DIPERTAHANKAN saat pull cloud');
    ok(t.App.db.state.carts !== undefined && t.App.db.state.session !== undefined, 'state tetap utuh');
    ok(t.toasts.some(x => /Data diperbarui dari cloud/.test(x.m)), 'toast "data diperbarui" tampil');
    ok(t.renders.length > 0, 'UI di-render ulang setelah adopsi');
    /* tidak ada perubahan → poll ulang tidak melakukan apa-apa */
    const before = t.renders.length;
    await t.App.sync._poll();
    ok(t.renders.length === before, 'revisi sama → tidak ada render/adopt ulang');
  }

  console.log('== T4: passphrase salah → 403, data lokal TIDAK tersentuh ==');
  {
    const server = makeServer();
    server.tokenHash = sha256('rahasia-warung-2026');
    server.state = { app_code: 'AND-MKT-001', data: makeState({ products: [{ id: 'px', sku: 'PX', name: 'Cloud', price: 1, stock: 1 }] }),
      revision: 9, updated_at: new Date().toISOString(), device: 'Lain' };
    const t = makeApp(server);
    t.App.db.adoptCloud({ data: makeState(), revision: 2, updated_at: new Date().toISOString(), device: 'x' });
    t.App.db.state.settings.supabase.syncToken = 'passphrase-SALAH-999';
    t.App.sync.persistCfg();
    const r = await t.App.sync.pullAndApply({});
    ok(r.status === 'locked', 'pull → status locked (HTTP 403)');
    ok(t.App.db.state._sync.rev === 2, 'state lokal tidak berubah');
    ok(t.App.sync.getStatus().mode === 'locked', 'mode = locked');
    ok(t.toasts.some(x => /Passphrase sinkronisasi ditolak/.test(x.m)), 'toast error passphrase tampil');
    const p = await t.App.sync.forcePush();
    ok(p.ok === false && p.why === 'locked', 'push dengan passphrase salah juga ditolak');
  }

  console.log('== T5: edit lokal belum terkirim TIDAK ditimpa pull (last-writer-wins) ==');
  {
    const server = makeServer();
    server.tokenHash = sha256('rahasia-warung-2026');
    server.state = { app_code: 'AND-MKT-001', data: makeState({ products: [{ id: 'pc', sku: 'C', name: 'Dari Cloud', price: 1, stock: 1 }] }),
      revision: 9, updated_at: new Date().toISOString(), device: 'PC Kasir' };
    const t = makeApp(server);
    t.App.db.adoptCloud({ data: makeState(), revision: 8, updated_at: new Date().toISOString(), device: 'PC Kasir' });
    t.App.db.state.products.push({ id: 'p-lok', sku: 'LOK', name: 'Edit Lokal', price: 2, stock: 1 });
    t.App.db.save();                                           /* dirty — belum terkirim */
    const r = await t.App.sync.pullAndApply({});
    ok(r.status === 'pending', 'pull ditunda karena ada edit lokal belum terkirim');
    ok(t.App.db.state.products.some(p => p.name === 'Edit Lokal'), 'edit lokal selamat (tidak ditimpa cloud)');
    await sleep(3200);                                         /* push terjadwal terkirim */
    ok(server.state.data.products.some(p => p.name === 'Edit Lokal'), 'edit lokal berhasil terkirim (rev ' + (server.state ? server.state.revision : '-') + ')');
  }

  console.log('== T6: reset data → cloud ikut di-reset (semua perangkat mulai bersih) ==');
  {
    const server = makeServer();
    server.tokenHash = sha256('rahasia-warung-2026');
    server.state = { app_code: 'AND-MKT-001', data: makeState({ orders: [{ id: 'o99', orderNo: 'LAMA', total: 9 }] }),
      revision: 12, updated_at: new Date().toISOString(), device: 'Lama' };
    const t = makeApp(server);
    t.App.db.adoptCloud({ data: makeState(), revision: 12, updated_at: new Date().toISOString(), device: 'Lama' });
    /* alur resetData (settings.js) */
    t.App.db.resetAll();
    t.App.db.adopt(makeState());                               /* seed baru */
    t.App.sync.restoreCfgToState();
    const r = await t.App.sync.forcePush();
    ok(r.ok, 'seed didorong paksa ke cloud');
    ok(server.state.revision === 13, 'revisi naik monoton (12 → 13)');
    ok(!server.state.data.orders.some(o => o.orderNo === 'LAMA'), 'pesanan lama hilang dari cloud');
    /* perangkat lain (fresh) menarik hasil reset */
    const t2 = makeApp(server);
    t2.App.db.adopt(makeState());
    t2.App.db.state.settings.supabase = { ...SB };
    t2.App.sync.persistCfg();
    t2.App.db.resetAll();
    const cloud = await t2.App.sync.pullFirst();
    t2.App.db.adoptCloud(cloud);
    ok(!t2.App.db.state.orders.some(o => o.orderNo === 'LAMA'), 'perangkat lain melihat hasil reset');
  }

  console.log('== T7: cloud kosong → perangkat pertama menginisialisasi via poll ==');
  {
    const server = makeServer();                               /* cloud kosong, tanpa passphrase */
    const t = makeApp(server);
    t.App.db.adopt(makeState({ orders: [{ id: 'o1', orderNo: 'WSK-260131-001', total: 5000 }] }));
    t.App.sync.persistCfg();
    await t.App.sync._poll();                                 /* dirty → push terjadwal (debounce) */
    await sleep(3200);
    ok(!!server.state, 'poll menginisialisasi cloud dari perangkat ini');
    ok(server.state && server.state.revision === 1, 'revisi awal 1');
    ok(server.tokenHash === sha256('rahasia-warung-2026'), 'passphrase terkunci saat inisialisasi');
    ok(!server.state.data.session, 'snapshot inisialisasi bersih (tanpa sesi)');
  }

  console.log('== T8: revisi monotonik — push dari perangkat basi tidak memundurkan revisi ==');
  {
    const server = makeServer();
    server.tokenHash = sha256('rahasia-warung-2026');
    server.state = { app_code: 'AND-MKT-001', data: makeState(), revision: 20, updated_at: new Date().toISOString(), device: 'Baru' };
    const t = makeApp(server);
    t.App.db.adoptCloud({ data: makeState(), revision: 3, updated_at: new Date().toISOString(), device: 'Basi' }); /* perangkat basi hanya kenal rev 3 */
    const r = await t.App.sync.forcePush();
    ok(r.ok && server.state.revision === 21, 'revisi = max(20, 3)+1 = 21 (tidak mundur ke 4)');
    ok(t.App.db.state._sync.rev === 21, 'perangkat basi kini tahu rev 21');
  }

  console.log('== T9: dirty lintas restart — perubahan belum terkirim tetap tercatat ==');
  {
    const server = makeServer();
    const t = makeApp(server);
    t.App.db.adopt(makeState());
    t.App.sync.persistCfg();
    t.App.db.state.products.push({ id: 'pz', sku: 'Z', name: 'Sebelum Reload', price: 3, stock: 1 });
    t.App.db.save();
    const dump = t.dump();                                     /* "restart": simpan localStorage */
    const t2 = makeApp(server, Object.fromEntries(Object.entries(dump)));
    t2.App.db.init();
    ok(t2.App.db.isDirty() === true, 'setelah restart, dirty tetap terdeteksi (flag tersimpan)');
    await t2.App.sync.forcePush();
    ok(server.state.data.products.some(p => p.name === 'Sebelum Reload'), 'perubahan pra-restart sampai ke cloud');
  }

  console.log('== T10: validasi — passphrase pendek / otomatis mati ==');
  {
    const server = makeServer();
    const t = makeApp(server);
    t.App.db.adopt(makeState());
    t.App.db.state.settings.supabase.syncToken = 'abc';       /* < 8 karakter */
    t.App.sync.persistCfg();
    ok(t.App.sync.active() === false && t.App.sync.ready() === false, 'passphrase < 8 karakter → sinkronisasi nonaktif');
    t.App.db.state.settings.supabase.syncToken = 'rahasia-warung-2026';
    t.App.db.state.settings.supabase.autoSync = false;
    t.App.sync.persistCfg();
    ok(t.App.sync.active() === false && t.App.sync.ready() === true, 'toggle otomatis mati → mode manual (aksi manual tetap bisa)');
  }

  console.log('== T11: snapshot versi _v lama tidak diadopsi ==');
  {
    const server = makeServer();
    server.tokenHash = sha256('rahasia-warung-2026');
    server.state = { app_code: 'AND-MKT-001', data: makeState({ _v: 4 }), revision: 15, updated_at: new Date().toISOString(), device: 'Aplikasi Lama' };
    const t = makeApp(server);
    t.App.db.adoptCloud({ data: makeState(), revision: 10, updated_at: new Date().toISOString(), device: 'x' });
    const r = await t.App.sync.pullAndApply({});
    ok(r.status === 'incompatible', 'snapshot _v=4 ditolak (bukan diam-diam merusak state)');
    ok(t.App.db.state._sync.rev === 10, 'state lokal tidak berubah');
    const first = await t.App.sync.pullFirst();
    ok(first === null, 'pullFirst juga menolak _v≠5');
  }

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
