/* admin/integrasi.js — Koneksi Supabase + SINKRONISASI CLOUD OTOMATIS (v0.7.5)
   + payment gateway adapter. Owner saja.
   v0.7.5 memperbaiki: "data belum otomatis tersimpan sama di perangkat lain".
   Kini setelah kredensial + passphrase sinkronisasi diisi, SEMUA perangkat
   (HP, tablet, komputer) otomatis push/pull snapshot state dari/ke Supabase
   (lihat core/sync.js). Sesi login & keranjang tetap per-perangkat.
   Catatan lama tetap berlaku: endpoint root REST `GET /rest/v1/` hanya
   menerima secret key — publishable key mendapat 401 BY DESIGN; uji koneksi
   memakai `/auth/v1/health` sebagai penentu utama. */
App.views.adminIntegrasi = (function(){
  const U = App.util;

  function st(){ return App.db.state.settings.supabase || { url: '', anonKey: '', status: 'not_configured', lastTested: null, testDetail: null, syncToken: '', autoSync: false }; }
  function gw(){ return App.db.state.settings.paymentGateway || { provider: 'none', merchantId: '', serverKeyHint: '', status: 'not_configured', note: '' }; }

  /* deteksi jenis key: publishable baru / secret baru (⚠ jangan di frontend) / anon JWT legacy */
  function keyType(k){
    if (!k) return 'none';
    if (k.startsWith('sb_publishable_')) return 'publishable';
    if (k.startsWith('sb_secret_')) return 'secret';
    if (k.startsWith('sb_')) return 'sb-other';
    if (k.startsWith('eyJ') && k.split('.').length === 3) return 'legacy-jwt';
    return 'unknown';
  }
  const KEY_INFO = {
    publishable: { badge: 'b-green', label: '✅ Publishable key baru (sb_publishable_…)' },
    'legacy-jwt': { badge: 'b-green', label: '✅ Anon key legacy (JWT eyJ…)' },
    secret: { badge: 'b-red', label: '⚠️ SECRET key (sb_secret_…) — TIDAK boleh di aplikasi!' },
    'sb-other': { badge: 'b-amber', label: '⚠️ Key format sb_… tidak dikenal' },
    unknown: { badge: 'b-amber', label: '⚠️ Format key tidak dikenali' },
    none: { badge: 'b-gray', label: '' }
  };

  /* header untuk panggilan API sesuai jenis key (impor produk read-only) */
  function apiHeaders(key){
    const t = keyType(key);
    const h = { apikey: key };
    if (t === 'legacy-jwt') h['Authorization'] = 'Bearer ' + key;
    return h;
  }

  function gwBadge(g){
    const map = { configured: ['b-green', '🔧 TERKONFIGURASI (mode draft)'],
      not_configured: ['b-gray', '⏸ BELUM DIKONFIGURASI'] };
    const [cls, label] = map[g.status] || map.not_configured;
    return `<span class="badge ${cls}">${label}</span>`;
  }

  function statusBadge(s){
    const map = {
      connected: ['b-green', '🔗 TERHUBUNG'],
      invalid:   ['b-amber', '⚠️ KREDENSIAL DITOLAK'],
      error:     ['b-red', '❌ TIDAK DAPAT DIHUBUNGI'],
      not_configured: ['b-gray', '⏸ BELUM DIKONFIGURASI']
    };
    const [cls, label] = map[s.status] || map.not_configured;
    return `<span class="badge ${cls}">${label}</span>`;
  }

  function detailLine(sb){
    if (!sb.testDetail) return '';
    const d = sb.testDetail;
    return `<div class="tiny muted mt8" style="margin-top:6px">
      Hasil terakhir: auth health <b style="color:${d.authOk ? 'var(--ok)' : 'var(--danger)'}">${d.authOk ? 'OK' : 'gagal'}</b>
      • REST root <b>${d.restOk ? 'OK' : (d.rest401 ? '401 (normal utk publishable key — root hanya terima secret key)' : 'tidak OK')}</b>
    </div>`;
  }

  /* ============ panel sinkronisasi cloud (v0.7.5) ============ */
  function syncBadge(){
    const g = App.sync ? App.sync.getStatus() : null;
    if (!g) return '<span class="badge b-gray">—</span>';
    const map = {
      idle:    ['b-gray',  '⏸ SINKRONISASI NONAKTIF'],
      manual:  ['b-amber', '⏸ MODE MANUAL (otomatis mati)'],
      locked:  ['b-red',   '🔒 PASSPHRASE DITOLAK'],
      offline: ['b-amber', '📡 OFFLINE — ANTRI OTOMATIS'],
      error:   ['b-red',   '❌ GAGAL — LIHAT DETAIL'],
      pushing: ['b-brand', '⬆️ MENGIRIM KE CLOUD…'],
      pend:    ['b-amber', '⏳ ANTRE KIRIM (perubahan lokal)'],
      synced:  ['b-green', '☁️ CLOUD AKTIF — TERSINKRON']
    };
    let key = g.mode;
    if (g.active && g.mode === 'synced' && g.dirty) key = 'pend';
    if (g.ready && !g.active && (g.mode === 'idle' || g.mode === 'synced')) key = 'manual';
    const [cls, label] = map[key] || map.idle;
    return `<span class="badge ${cls}">${label}</span>`;
  }

  function syncDetail(){
    const g = App.sync ? App.sync.getStatus() : null;
    if (!g) return '';
    const s = App.db.state;
    const rows = [
      ['Data', g.active ? '<b style="color:var(--ok)">CLOUD — tersimpan sama di semua perangkat</b>' : '<b>LOKAL (per-browser)</b>'],
      ['Revisi lokal', 'rev ' + g.localRev + (g.dirty ? ' • <span style="color:var(--warn)">ada perubahan belum terkirim</span>' : ' • tersinkron')],
      ['Cloud terakhir', g.cloudRev ? `rev ${g.cloudRev}${g.cloudAt ? ' • ' + U.dt(g.cloudAt) : ''}${g.cloudDevice ? ' • dari ' + U.esc(g.cloudDevice) : ''}` : '—'],
      ['Perangkat ini', U.esc(g.device)],
      ['Pull terakhir', g.lastPullAt ? U.dt(g.lastPullAt) : '—'],
      ['Push terakhir', g.lastPushAt ? U.dt(g.lastPushAt) : '—']
    ];
    if (g.lastError) rows.push(['Masalah', `<span style="color:var(--danger)">${U.esc(g.lastError)}</span>`]);
    return `<table class="tiny" style="width:100%;border-collapse:collapse;margin-top:10px">
      ${rows.map(r => `<tr><td class="muted" style="padding:3px 10px 3px 0;white-space:nowrap;vertical-align:top">${r[0]}</td><td style="padding:3px 0">${r[1]}</td></tr>`).join('')}
    </table>`;
  }

  function content(){
    const s = App.db.state;
    const sb = st();
    const used = JSON.stringify(s).length;
    const kt = keyType(sb.anonKey);
    const ki = KEY_INFO[kt];
    return `
    <h1 style="font-size:20px;margin-bottom:14px">Integrasi Supabase</h1>
    <div class="panel">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px">
        <h3 style="font-size:15px">Koneksi Proyek Supabase</h3>
        <div>${statusBadge(sb)}${sb.lastTested ? `<span class="tiny muted" style="margin-left:8px">terakhir diuji ${U.dt(sb.lastTested)}</span>` : ''}</div>
      </div>
      <div class="field"><label>Project URL</label>
        <input class="input" id="sb-url" placeholder="https://namaprojek.supabase.co" value="${U.esc(sb.url || '')}"></div>
      <div class="field"><label>Anon / Publishable Key (publik by design — bukan service_role / secret key)</label>
        <input class="input" type="password" id="sb-key" placeholder="sb_publishable_… (baru) atau eyJhbGciOi… (legacy)" value="${U.esc(sb.anonKey || '')}">
        ${sb.anonKey && ki.label ? `<div class="mt8"><span class="badge ${ki.badge}">${ki.label}</span></div>` : ''}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn btn-outline" onclick="App.adminIntegrasi.test()">${U.icon('plug')} Uji Koneksi</button>
        <button class="btn btn-primary" onclick="App.adminIntegrasi.save()">${U.icon('check')} Simpan Kredensial</button>
        ${sb.status === 'connected' ? `<button class="btn btn-ghost" onclick="App.adminIntegrasi.importProducts()">${U.icon('dl')} Impor Produk (read-only)</button>` : ''}
      </div>
      ${detailLine(sb)}
      <p class="tiny muted mt8">Uji koneksi memanggil <code>/auth/v1/health</code> (menerima anon legacy maupun publishable key baru) lalu probe <code>/rest/v1/</code>. Catatan: root <code>/rest/v1/</code> memang menolak publishable key dengan 401 (by design — hanya terima secret key); itu <b>bukan</b> berarti key Anda salah. Bila diuji dari file lokal gagal karena CORS, jalankan aplikasi via http (lihat docs/08-deployment).</p>
    </div>

    <div class="panel mt16" style="border-left:4px solid var(--brand,#2E7D32)">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px">
        <h3 style="font-size:15px">☁️ Sinkronisasi Data Cloud <span class="badge b-brand">BARU v0.7.5</span></h3>
        <div>${syncBadge()}</div>
      </div>
      <p class="tiny muted">Bila aktif, data aplikasi (produk, pesanan, pelanggan, pengaturan, dll.) <b>otomatis tersimpan ke Supabase</b> dan <b>otomatis ditarik</b> ke semua perangkat yang memakai passphrase yang sama — HP, tablet, maupun komputer melihat data yang sama. Sesi login &amp; keranjang tetap per-perangkat.</p>
      ${syncDetail()}
      <div class="frow" style="margin-top:12px">
        <div class="field"><label>Passphrase Sinkronisasi (min. 8 karakter — SAMA di semua perangkat)</label>
          <input class="input" type="password" id="sb-sync-token" placeholder="mis. warung-sayur-rahasia-2026" value="${U.esc(sb.syncToken || '')}"></div>
        <div class="field" style="max-width:220px"><label>Otomatis</label>
          <label class="input" style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:400">
            <input type="checkbox" id="sb-sync-on" ${sb.autoSync ? 'checked' : ''} style="width:auto">
            <span class="small">Push &amp; pull otomatis</span>
          </label></div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
        <button class="btn btn-primary" onclick="App.adminIntegrasi.saveSync()">${U.icon('check')} Simpan &amp; Aktifkan Sinkronisasi</button>
        <button class="btn btn-outline" onclick="App.adminIntegrasi.syncNow()">${U.icon('refresh')} Sinkronkan Sekarang</button>
        <button class="btn btn-ghost" onclick="App.adminIntegrasi.pullOverwrite()">⬇️ Tarik Data Cloud (timpa lokal)</button>
        <button class="btn btn-ghost" onclick="App.adminIntegrasi.pushOverwrite()">⬆️ Kirim Data Ini ke Cloud</button>
      </div>
      <div class="demo-cred mt8" style="margin-top:12px">
        <b>Aturan sinkronisasi</b>
        <div class="small mt8">• Perangkat <b>pertama</b> yang sinkron MENETAPKAN passphrase — perangkat lain wajib memakai passphrase yang sama.</div>
        <div class="small">• Konflik edit bersamaan: <b>penulis terakhir menang</b> (last-writer-wins) — hindari mengedit di dua perangkat dalam waktu yang sama; data ditarik ulang tiap 45 detik / saat tab aktif.</div>
        <div class="small">• Lupa passphrase? Jalankan <code>delete from and_mkt.sync_config;</code> di SQL Editor, lalu aktifkan ulang dari aplikasi.</div>
        <div class="small">• Pengunjung toko tanpa kredensial tetap mode lokal-demo (tanpa akses data toko Anda).</div>
      </div>
    </div>

    <div class="panel mt16">
      <h3 style="font-size:15px;margin-bottom:10px">Langkah Setup Database</h3>
      <ol class="small muted" style="padding-left:18px;line-height:1.9">
        <li>Buat proyek di <b>supabase.com</b> (pilih region Singapura untuk latensi ID)</li>
        <li>SQL Editor → tempel seluruh <code>database/all-in-one.sql</code> sekali lalu Run (schema <code>and_mkt</code> + RLS + seed + <b>tabel sinkronisasi <code>app_state</code> + RPC <code>sync_pull/sync_push</code></b>). <b>Sudah pernah menjalankan versi lama (≤0.7.4)?</b> Cukup jalankan <code>database/sync.sql</code>.</li>
        <li><b>Settings → API</b> → kolom <b>Exposed schemas</b> → tambahkan <code>and_mkt</code> (agar RPC sinkronisasi &amp; tabel bisa diakses via REST)</li>
        <li>Masukkan Project URL + key di atas → <b>Uji Koneksi</b>. Gunakan <b>Publishable key</b> (<code>sb_publishable_…</code>) dari Settings → API Keys — <b>bukan</b> secret key (<code>sb_secret_…</code>)</li>
        <li>Isi <b>Passphrase Sinkronisasi</b> di panel atas → <b>Simpan &amp; Aktifkan Sinkronisasi</b> → di perangkat lain: buka aplikasi → halaman ini → isi URL + key + <b>passphrase yang sama</b> → data otomatis turun.</li>
      </ol>
      <div class="demo-cred">
        <b>Keamanan (§23 master prompt)</b>
        <div class="small mt8">• Publishable/anon key memang boleh di sisi klien — RLS yang menjaga data.</div>
        <div class="small">• Data cloud hanya bisa dibaca/ditulis dengan <b>passphrase sinkronisasi</b> (divalidasi server-side, disimpan sebagai hash SHA-256) — gunakan yang panjang (≥16 karakter).</div>
        <div class="small">• <b>JANGAN PERNAH</b> memasukkan secret key / service_role key di aplikasi.</div>
      </div>
    </div>

    <div class="panel mt16">
      <h3 style="font-size:15px;margin-bottom:4px">Payment Gateway (Adapter — §12 master prompt)</h3>
      <p class="tiny muted mb8">Adapter penyedia pembayaran gateway (otomatis). Alur pembayaran <b>QRIS manual + transfer + verifikasi admin</b> sudah AKTIF di aplikasi ini (lihat checkout &amp; pelacakan) — gateway otomatis membutuhkan akun penyedia nyata: daftar di midtrans.id / xendit.co.id dengan KYC badan usaha, lalu lengkapi konfigurasi di bawah untuk fase integrasi server.</p>
      ${(() => { const g = gw(); return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
        ${gwBadge(g)}
        <select class="input" id="gw-provider" style="width:auto;min-width:200px">
          ${[['none', '— belum dipilih —'], ['midtrans', 'Midtrans'], ['xendit', 'Xendit'], ['doku', 'DOKU'], ['manual', 'Manual / custom adapter']]
            .map(o => `<option value="${o[0]}" ${g.provider === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}
        </select>
      </div>
      <div class="frow">
        <div class="field"><label>Merchant / Client ID</label><input class="input" id="gw-merchant" value="${U.esc(g.merchantId || '')}" placeholder="dari dashboard penyedia"></div>
        <div class="field"><label>Server Key (petunjuk — JANGAN masukkan nilai asli di sini)</label><input class="input" id="gw-keyhint" value="${U.esc(g.serverKeyHint || '')}" placeholder="mis. Mid-sim-… (4 digit terakhir saja)"></div>
      </div>
      <button class="btn btn-outline" onclick="App.adminIntegrasi.saveGw()">Simpan Konfigurasi Gateway</button>
      <div class="demo-cred mt8" style="margin-top:10px">
        <b>Keamanan &amp; kejujuran (§12)</b>
        <div class="small mt8">• <b>Server key / secret TIDAK disimpan di aplikasi</b> — hanya petunjuknya. Kunci rahasia disimpan di Edge Function/backend saat produksi.</div>
        <div class="small">• Webhook pembayaran membutuhkan domain publik + signature verification + idempotency — diimplementasikan pada fase integrasi nyata.</div>
        <div class="small">• Klaim "gateway aktif" hanya setelah konfigurasi &amp; pengujian aktual selesai.</div>
      </div>`; })()}
    </div>

    <div class="panel mt16">
      <h3 style="font-size:15px;margin-bottom:10px">Data Lokal &amp; Cloud</h3>
      <div class="frow3 small" style="gap:8px">
        <div class="sp-stat"><b>${s.products.length}</b> produk</div>
        <div class="sp-stat"><b>${s.orders.length}</b> pesanan</div>
        <div class="sp-stat"><b>${s.customers.length}</b> pelanggan</div>
        <div class="sp-stat"><b>${s.users.length}</b> akun</div>
        <div class="sp-stat"><b>${(used / 1024).toFixed(1)} KB</b> ukuran snapshot</div>
        <div class="sp-stat">Mode data: <b>${App.sync && App.sync.active() ? '☁️ CLOUD' : 'LOKAL'}</b></div>
      </div>
      <p class="tiny muted mt8">Snapshot berisi seluruh data toko (tanpa sesi login &amp; keranjang per-perangkat). Bila sinkronisasi aktif, snapshot ini yang otomatis tersimpan ke Supabase dan dibagikan ke semua perangkat.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">
        <button class="btn btn-outline btn-sm" onclick="App.adminSettings.backup()">${U.icon('dl')} Ekspor Backup JSON</button>
        <a class="btn btn-ghost btn-sm" href="#/admin/pengaturan">Pengaturan lengkap →</a>
      </div>
    </div>`;
  }

  function readInputs(){
    const url = (document.getElementById('sb-url').value || '').trim().replace(/\/+$/, '');
    const anonKey = (document.getElementById('sb-key').value || '').trim();
    return { url, anonKey };
  }

  async function test(){
    const { url, anonKey } = readInputs();
    if (!/^https:\/\/.+/.test(url)) return App.ui.toast('URL proyek tidak valid (harus https://…).', 'err');
    if (!anonKey) return App.ui.toast('Key wajib diisi.', 'err');
    if (keyType(anonKey) === 'secret')
      return App.ui.toast('Anda memasukkan SECRET key (sb_secret_…) — TIDAK boleh di aplikasi. Gunakan Publishable key.', 'err');
    App.ui.toast('Menguji koneksi…', 'ok');

    /* ---- UJI UTAMA: /auth/v1/health — menerima semua jenis key yang valid ---- */
    let status = 'error', authOk = false, detail = '';
    try{
      const res = await fetch(url + '/auth/v1/health', { headers: { apikey: anonKey } });
      authOk = res.ok;
      if (res.ok) status = 'connected';
      else if (res.status === 401 || res.status === 403){ status = 'invalid'; detail = ` (HTTP ${res.status})`; }
      else { status = 'error'; detail = ` (HTTP ${res.status})`; }
    }catch(e){
      status = 'error'; detail = ' — jaringan/CORS';
    }

    /* ---- PROBE TAMBAHAN: REST root (info saja, tidak menentukan status) ----
       Publishable key memang ditolak 401 di root (by design). */
    let restOk = false, rest401 = false;
    try{
      const r2 = await fetch(url + '/rest/v1/', { headers: { apikey: anonKey } });
      restOk = r2.ok; rest401 = r2.status === 401;
    }catch(e){ /* diabaikan */ }

    const sb = st();
    Object.assign(sb, { url, anonKey, status, lastTested: new Date().toISOString(),
      testDetail: { authOk, restOk, rest401 } });
    App.db.state.settings.supabase = sb;
    App.auth.audit('supabase_test', `Uji koneksi: ${status}${detail}${rest401 && status === 'connected' ? ' (REST root 401 — normal utk publishable key)' : ''}`);
    App.db.save();

    if (status === 'connected')
      App.ui.toast('Koneksi berhasil! Key valid & proyek dapat dihubungi 🎉' + (!restOk && rest401 ? ' (catatan: root REST menolak publishable key — itu normal)' : ''), 'ok');
    else if (status === 'invalid')
      App.ui.toast('Kredensial ditolak' + detail + '. Pastikan key diambil dari proyek INI (Settings → API Keys), disalin penuh tanpa spasi.', 'err');
    else
      App.ui.toast('Tidak dapat menghubungi proyek' + detail + '. Periksa URL; bila file://, coba via http server.', 'err');
    App.router.render();
  }

  function save(){
    const { url, anonKey } = readInputs();
    if (url && !/^https:\/\/.+/.test(url)) return App.ui.toast('URL proyek tidak valid.', 'err');
    if (anonKey && keyType(anonKey) === 'secret')
      return App.ui.toast('Itu SECRET key — TIDAK boleh disimpan di aplikasi. Gunakan Publishable key.', 'err');
    const sb = st();
    Object.assign(sb, { url, anonKey, status: url && anonKey ? (url === sb.url ? sb.status : 'not_configured') : 'not_configured' });
    App.db.state.settings.supabase = sb;
    App.auth.audit('supabase_save', url ? 'Kredensial Supabase disimpan (' + keyType(anonKey) + ')' : 'Kredensial Supabase dikosongkan');
    App.db.save();
    if (App.sync) App.sync.persistCfg();   /* simpan juga di penyimpanan perangkat (boot cloud) */
    App.ui.toast('Kredensial tersimpan 🔐');
    App.router.render();
  }

  /* ============ aksi sinkronisasi cloud (v0.7.5) ============ */
  function readSyncInputs(){
    const syncToken = (document.getElementById('sb-sync-token').value || '').trim();
    const autoSync = !!(document.getElementById('sb-sync-on') && document.getElementById('sb-sync-on').checked);
    return { syncToken, autoSync };
  }
  /* RPC sinkronisasi berhasil = bukti URL+key valid → tandai terhubung */
  function markConnected(){
    const sb = st();
    if (sb.status === 'connected') return;
    sb.status = 'connected'; sb.lastTested = new Date().toISOString(); sb.testDetail = null;
    App.db.state.settings.supabase = sb;
    App.db.save();
  }

  async function saveSync(){
    const { syncToken, autoSync } = readSyncInputs();
    const { url, anonKey } = readInputs();
    const sb = st();
    Object.assign(sb, { url: url || sb.url, anonKey: anonKey || sb.anonKey, syncToken, autoSync });

    if (autoSync){
      if (!/^https:\/\/.+/.test(sb.url || '')) return App.ui.toast('Isi Project URL dulu (panel Koneksi di atas).', 'err');
      if (!sb.anonKey) return App.ui.toast('Isi Anon/Publishable Key dulu (panel Koneksi di atas).', 'err');
      if (keyType(sb.anonKey) === 'secret') return App.ui.toast('Itu SECRET key — gunakan Publishable key.', 'err');
      if ((syncToken || '').length < 8) return App.ui.toast('Passphrase sinkronisasi minimal 8 karakter.', 'err');
      if (!/^https:\/\/.+/.test(sb.url)) return App.ui.toast('URL proyek tidak valid.', 'err');
    }
    App.db.state.settings.supabase = sb;
    App.auth.audit('sync_config', autoSync
      ? 'Sinkronisasi cloud diaktifkan (passphrase ' + (syncToken.length) + ' karakter)'
      : 'Sinkronisasi cloud dinonaktifkan');
    App.db.save();
    if (App.sync) App.sync.persistCfg();   /* simpan di penyimpanan perangkat agar boot berikutnya langsung sinkron */
    if (!autoSync){
      App.ui.toast('Sinkronisasi otomatis dimatikan — data kembali LOKAL.', 'warn');
      return App.router.render();
    }

    /* --- aktivasi pertama perangkat ini: pastikan arah data aman --- */
    App.ui.toast('Mengaktifkan sinkronisasi cloud…', 'ok');
    if (!App.db.state._sync){
      const probe = await App.sync.pullOnce({ meta: true, timeoutMs: 9000 });
      if (probe.status === 'ok'){
        return chooseDirection(probe.row);   /* cloud sudah berisi data → pilih arah */
      }
      if (probe.status === 'empty'){
        /* cloud kosong → inisialisasi dari perangkat ini */
        const r = await App.sync.forcePush();
        if (r.ok) markConnected();
        App.ui.toast(r.ok ? '☁️ Cloud diinisialisasi dari data perangkat ini — perangkat lain akan otomatis mengikuti.' : 'Gagal mengirim: ' + (App.sync.getStatus().lastError || 'jaringan'), r.ok ? 'ok' : 'err');
        return App.router.render();
      }
      /* locked / error → biarkan status tampil, sinkronisasi tetap aktif (retry otomatis) */
      if (probe.status === 'locked') App.ui.toast('Passphrase ditolak — cloud sudah dikunci perangkat lain. Gunakan passphrase yang sama.', 'err');
      return App.router.render();
    }
    /* sudah pernah sinkron: tarik data terbaru lalu selesai */
    const r = await App.sync.syncNow();
    if (r.pull === 'adopted') App.ui.toast('🔄 Data diperbarui dari cloud.', 'ok');
    else if (r.pushed) App.ui.toast('☁️ Perubahan lokal terkirim ke cloud.', 'ok');
    if (r.pull === 'adopted' || r.pushed || r.pull === 'same') markConnected();
    App.router.render();
  }

  /* dialog arah data saat aktivasi pertama (cloud vs lokal) */
  function chooseDirection(cloudRow){
    const s = App.db.state;
    const sameStore = cloudRow && cloudRow.data && cloudRow.data.settings && cloudRow.data.settings.storeName
      ? cloudRow.data.settings.storeName : '—';
    App.ui.open('Cloud sudah berisi data',
      `<p class="small" style="font-size:14.5px">Cloud berisi snapshot <b>rev ${cloudRow.revision}</b>${cloudRow.updated_at ? ' (diperbarui ' + U.dt(cloudRow.updated_at) + ')' : ''} dari <b>${U.esc(cloudRow.device || 'perangkat lain')}</b> — toko <b>${U.esc(sameStore)}</b> dengan ${cloudRow.data && cloudRow.data.products ? cloudRow.data.products.length : '?'} produk.</p>
       <p class="small muted">Perangkat ini saat ini punya ${s.products.length} produk (lokal). Pilih arah data:</p>`,
      `<button class="btn btn-primary" id="sc-cloud">⬇️ Gunakan data cloud (timpa lokal)</button>
       <button class="btn btn-outline" id="sc-local">⬆️ Kirim data perangkat ini (timpa cloud)</button>
       <button class="btn btn-ghost" id="sc-cancel">Batal</button>`);
    document.getElementById('sc-cloud').onclick = async () => {
      App.ui.close();
      const r = await App.sync.forcePull();
      if (r.status === 'adopted') markConnected();
      App.auth.audit('sync_pull', 'Aktivasi: ambil data cloud (rev ' + cloudRow.revision + ') ke perangkat ini');
      App.ui.toast(r.status === 'adopted' ? '✅ Data cloud dipakai di perangkat ini.' : 'Gagal: ' + (App.sync.getStatus().lastError || r.status), r.status === 'adopted' ? 'ok' : 'err');
      App.router.render();
    };
    document.getElementById('sc-local').onclick = async () => {
      App.ui.close();
      const r = await App.sync.forcePush();
      if (r.ok) markConnected();
      App.auth.audit('sync_push', 'Aktivasi: kirim data perangkat ini ke cloud (menimpa rev ' + cloudRow.revision + ')');
      App.ui.toast(r.ok ? '✅ Data perangkat ini dikirim ke cloud.' : 'Gagal: ' + (App.sync.getStatus().lastError || 'jaringan'), r.ok ? 'ok' : 'err');
      App.router.render();
    };
    document.getElementById('sc-cancel').onclick = () => App.ui.close();
  }

  async function syncNow(){
    if (!App.sync.ready()) return App.ui.toast('Lengkapi URL, key, dan passphrase sinkronisasi dulu.', 'err');
    App.ui.toast('Menyinkronkan…', 'ok');
    const r = await App.sync.syncNow();
    if (r.pull === 'adopted') App.ui.toast('🔄 Data diperbarui dari cloud.', 'ok');
    else if (r.pushed) App.ui.toast('☁️ Perubahan lokal terkirim ke cloud.', 'ok');
    else if (r.pull === 'same') App.ui.toast('✅ Sudah tersinkron (rev ' + App.sync.getStatus().localRev + ').', 'ok');
    else if (r.pull === 'pending') App.ui.toast('Antre kirim sedang berjalan — coba lagi sejenak.', 'warn');
    else if (r.pull === 'empty') App.ui.toast('Cloud masih kosong — gunakan "Kirim Data Ini ke Cloud".', 'warn');
    else App.ui.toast('Sinkronisasi gagal: ' + (App.sync.getStatus().lastError || r.pull), 'err');
    App.router.render();
  }

  async function pullOverwrite(){
    if (!App.sync.ready()) return App.ui.toast('Lengkapi URL, key, dan passphrase sinkronisasi dulu.', 'err');
    const ok = await App.ui.confirm({ title: 'Tarik data cloud?',
      message: 'Data perangkat ini akan <b>ditimpa dengan snapshot cloud terbaru</b> (sesi login & keranjang tetap). Lanjutkan?', okLabel: 'Ya, tarik' });
    if (!ok) return;
    App.ui.toast('Menarik data cloud…', 'ok');
    const r = await App.sync.forcePull();
    if (r.status === 'adopted'){
      App.auth.audit('sync_pull', 'Tarik data cloud manual (rev ' + (r.row ? r.row.revision : '?') + ')');
      App.ui.toast('✅ Data cloud diterapkan di perangkat ini.', 'ok');
    } else if (r.status === 'empty') App.ui.toast('Cloud masih kosong — tidak ada yang ditarik.', 'warn');
    else if (r.status === 'incompatible') App.ui.toast('Versi snapshot cloud tidak kompatibel.', 'err');
    else App.ui.toast('Gagal: ' + (App.sync.getStatus().lastError || r.status), 'err');
    App.router.render();
  }

  async function pushOverwrite(){
    if (!App.sync.ready()) return App.ui.toast('Lengkapi URL, key, dan passphrase sinkronisasi dulu.', 'err');
    const ok = await App.ui.confirm({ title: 'Kirim data ke cloud?',
      message: 'Snapshot perangkat ini akan <b>menimpa data cloud</b> — perangkat lain akan menerima data ini. Lanjutkan?', danger: true, okLabel: 'Ya, kirim' });
    if (!ok) return;
    App.ui.toast('Mengirim data ke cloud…', 'ok');
    const r = await App.sync.forcePush();
    if (r.ok){
      App.auth.audit('sync_push', 'Kirim data ke cloud manual (rev ' + App.sync.getStatus().localRev + ')');
      App.ui.toast('✅ Data perangkat ini tersimpan di cloud.', 'ok');
    } else App.ui.toast('Gagal: ' + (App.sync.getStatus().lastError || r.why), 'err');
    App.router.render();
  }

  async function importProducts(){
    const sb = st();
    if (sb.status !== 'connected') return App.ui.toast('Uji koneksi berhasil dulu.', 'err');
    App.ui.toast('Mengambil produk dari Supabase…', 'ok');
    try{
      const res = await fetch(sb.url + '/rest/v1/products?select=*&limit=200', { headers: apiHeaders(sb.anonKey) });
      if (res.status === 404)
        return App.ui.toast('Tabel tidak ter-expose via REST. Buka Supabase → Settings → API → Exposed schemas → tambahkan and_mkt, lalu coba lagi.', 'err');
      if (res.status === 401 || res.status === 403)
        return App.ui.toast('Key ditolak (HTTP ' + res.status + ') — uji koneksi ulang / periksa RLS.', 'err');
      if (!res.ok) return App.ui.toast('Gagal mengambil produk: HTTP ' + res.status, 'err');
      const rows = await res.json();
      if (!Array.isArray(rows) || !rows.length) return App.ui.toast('Tidak ada baris produk di tabel (jalankan seed.sql atau tambahkan data).', 'warn');
      const s = App.db.state;
      let added = 0, skipped = 0;
      for (const r of rows){
        if (!r.name){ skipped++; continue; }
        if (s.products.some(p => p.sku === (r.sku || '') && r.sku)){ skipped++; continue; }
        s.products.push({
          id: U.uid(),
          sku: r.sku || 'IMP-' + (s.products.length + 1),
          barcode: r.barcode || '',
          name: r.name,
          categoryId: 'c1',
          unit: r.unit || 'pcs',
          price: Number(r.price) || 0,
          promoPrice: r.promo_price ?? null,
          costPrice: Number(r.cost_price) || 0,
          stock: 0,
          minStock: 5, step: 1, weightGram: 0,
          description: r.description || '',
          imageUrl: r.image_url || null,
          emoji: '🛒', vendor: s.settings.storeName, grade: 'A',
          harvestDate: null, expiryDate: null,
          active: r.active !== false,
          isFlash: false, isNew: true, isBest: false,
          sold: 0, createdAt: new Date().toISOString()
        });
        added++;
      }
      App.auth.audit('supabase_import', `Impor ${added} produk dari Supabase (${skipped} dilewati)`);
      App.db.save();
      App.ui.toast(`${added} produk diimpor. Stok awal 0 — atur lewat Inventori; kategori perlu diatur di form Produk.`, 'warn');
      App.router.render();
    }catch(e){
      App.ui.toast('Gagal: ' + (e.message || 'jaringan'), 'err');
    }
  }

  function saveGw(){
    const s = App.db.state;
    const provider = document.getElementById('gw-provider').value;
    const merchantId = document.getElementById('gw-merchant').value.trim();
    const serverKeyHint = document.getElementById('gw-keyhint').value.trim();
    s.paymentGateway = { provider, merchantId, serverKeyHint,
      status: (provider !== 'none' && merchantId) ? 'configured' : 'not_configured', note: '' };
    App.auth.audit('gateway_config', 'Payment gateway: ' + provider + (merchantId ? ' (merchant tersimpan)' : ''));
    App.db.save();
    App.ui.toast(provider === 'none' ? 'Gateway dikosongkan.' : 'Konfigurasi gateway tersimpan (adapter draft — belum aktif sampai pengujian nyata).', 'warn');
    App.router.render();
  }
  return {
    render(){ return App.admin.layout.shell(content(), 'Integrasi & Sinkronisasi Cloud'); },
    after(){}, test, save, saveSync, syncNow, pullOverwrite, pushOverwrite, importProducts, saveGw, keyType
  };
})();
App.adminIntegrasi = App.views.adminIntegrasi;
