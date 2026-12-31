/* admin/integrasi.js — Koneksi Supabase: uji koneksi nyata (auth health + REST),
   status kredensial, impor produk read-only, info data lokal. Owner saja.
   Catatan jujur: mode data aplikasi tetap LOKAL (demo); sinkronisasi penuh
   dua arah adalah fase berikutnya setelah kredensial nyata tersedia.

   PENTING (v0.7.3): endpoint root REST `GET /rest/v1/` HANYA menerima secret key —
   publishable key (sb_publishable_…) mendapat 401 di situ BY DESIGN, meski key valid.
   Uji koneksi kini memakai `/auth/v1/health` (menerima anon legacy, publishable,
   bahkan secret) sebagai penentu utama + probe REST root hanya sebagai info. */
App.views.adminIntegrasi = (function(){
  const U = App.util;

  function st(){ return App.db.state.settings.supabase || { url: '', anonKey: '', status: 'not_configured', lastTested: null, testDetail: null }; }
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

  /* header untuk panggilan API sesuai jenis key:
     - publishable/secret baru: cukup header `apikey` (BUKAN JWT — jangan dipaksa
       sebagai Authorization Bearer)
     - anon JWT legacy: apikey + Authorization Bearer (peran dibaca dari JWT) */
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

  function content(){
    const s = App.db.state;
    const sb = st();
    const used = JSON.stringify(s).length;
    const kt = keyType(sb.anonKey);
    const ki = KEY_INFO[kt];
    const baked = App.sync.baked();
    const bakedSecretWarn = (App.cfg.CLOUD && String(App.cfg.CLOUD.anonKey || '').startsWith('sb_secret_'))
      ? `<div class="panel" style="background:var(--danger-soft,#FDECEC);border:1px solid var(--danger,#C62828)">
          <b class="small" style="color:var(--danger,#C62828)">🚨 CLOUD.anonKey di config.js berisi SECRET key!</b>
          <div class="tiny muted" style="margin-top:4px">Secret/service_role key <b>tidak boleh</b> ada di aplikasi publik — siapa pun bisa mengambilnya dari kode halaman dan mengendalikan database Anda. Ganti segera dengan <b>Publishable key</b> (Settings → API Keys), lalu build &amp; deploy ulang.</div>
        </div>` : '';
    return `
    <h1 style="font-size:20px;margin-bottom:14px">Integrasi Supabase</h1>
    ${bakedSecretWarn}
    ${baked ? `
    <div class="panel" style="background:var(--brand-softer)">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div>
          <h3 style="font-size:15px">🛒 Mode Toko Online — kredensial tertanam</h3>
          <p class="tiny muted mt8">Kredensial dari <code>src/js/core/config.js → CLOUD</code> dipakai otomatis oleh semua pengunjung. URL: <b>${U.esc(baked.url)}</b> • Kode toko: <b style="font-family:monospace">${U.esc(baked.code)}</b>. Perangkat pelanggan otomatis menarik data toko &amp; mengirim pesanan via antrean cloud (baca <b>docs/17-deploy-cloud.md</b>).</p>
        </div>
        <span class="badge b-green">TERTANAM DI APLIKASI</span>
      </div>
    </div>` : ''}
    <div class="panel${baked || bakedSecretWarn ? ' mt16' : ''}">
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

    <div class="panel mt16">
      <h3 style="font-size:15px;margin-bottom:10px">Langkah Setup Database (SQL DRAFT tersedia)</h3>
      <ol class="small muted" style="padding-left:18px;line-height:1.9">
        <li>Buat proyek di <b>supabase.com</b> (pilih region Singapura untuk latensi ID)</li>
        <li>SQL Editor → tempel seluruh <code>database/all-in-one.sql</code> sekali lalu Run (schema <code>and_mkt</code> + RLS + seed, urutan sudah benar)</li>
        <li><b>Settings → API</b> → kolom <b>Exposed schemas</b> → tambahkan <code>and_mkt</code> (agar tabel bisa diakses via REST untuk Impor Produk)</li>
        <li>Masukkan Project URL + key di atas → <b>Uji Koneksi</b>. Gunakan <b>Publishable key</b> (<code>sb_publishable_…</code>) dari Settings → API Keys — <b>bukan</b> secret key (<code>sb_secret_…</code>)</li>
        <li>Buat akun Owner di Authentication lalu isi tabel <code>and_mkt.users</code> + <code>role_memberships</code></li>
      </ol>
      <div class="demo-cred">
        <b>Keamanan (§23 master prompt)</b>
        <div class="small mt8">• Publishable/anon key memang boleh di sisi klien — RLS yang menjaga data.</div>
        <div class="small">• <b>JANGAN PERNAH</b> memasukkan secret key / service_role key di aplikasi.</div>
        <div class="small">• RLS wajib aktif sebelum tabel dipakai (sudah di rls.sql).</div>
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
        <div class="small">• Webhook pembayaran memerlukan domain publik + signature verification + idempotency — diimplementasikan pada fase integrasi nyata.</div>
        <div class="small">• Klaim "gateway aktif" hanya setelah konfigurasi &amp; pengujian aktual selesai.</div>
      </div>`; })()}
    </div>

    <div class="panel mt16">
      <h3 style="font-size:15px;margin-bottom:10px">Data Lokal (mode demo)</h3>
      <div class="frow3 small" style="gap:8px">
        <div class="sp-stat"><b>${s.products.length}</b> produk</div>
        <div class="sp-stat"><b>${s.orders.length}</b> pesanan</div>
        <div class="sp-stat"><b>${s.customers.length}</b> pelanggan</div>
        <div class="sp-stat"><b>${s.users.length}</b> akun</div>
        <div class="sp-stat"><b>${(used / 1024).toFixed(1)} KB</b> tersimpan (localStorage)</div>
        <div class="sp-stat">Mode data: <b>LOKAL</b></div>
      </div>
      <p class="tiny muted mt8">Mode data aplikasi saat ini masih lokal per-browser (demo). Kredensial di atas digunakan untuk memverifikasi ketersediaan proyek &amp; mengimpor produk secara read-only; sinkronisasi dua arah penuh menjadi fase berikutnya (lihat docs/13-roadmap).</p>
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
    App.ui.toast('Kredensial tersimpan 🔐');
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
    render(){ return App.admin.layout.shell(content(), 'Integrasi & Payment Gateway'); },
    after(){}, test, save, importProducts, saveGw, keyType
  };
})();
App.adminIntegrasi = App.views.adminIntegrasi;
