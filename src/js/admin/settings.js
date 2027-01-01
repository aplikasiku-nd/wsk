/* admin/settings.js — Application & Branding Settings + Tampilan (logo gambar,
   preset warna, tema) + Business Configuration + Backup/Restore + Integrasi
   shortcut. Inti Dynamic Branding (§3 master prompt). */
App.views.adminSettings = (function(){
  const U = App.util;
  let tab = 'branding';

  function preview(){
    const v = readForm();
    return `<div class="bpv">
      <div class="bpv-hero" style="background:linear-gradient(120deg,${v.primaryColor},#111)">
        <div class="bph-name">${U.esc(v.storeName || 'Nama Toko')}</div>
        <div class="bph-tag">${U.esc(v.tagline || 'Tagline toko')}</div>
      </div>
      <div class="bpv-search"><span class="bps">${U.icon('search', '')} Cari produk kebutuhan Anda…</span></div>
      <div class="bpv-card">
        <div class="bpv-art" style="background:linear-gradient(150deg,${U.mix(v.primaryColor, '#ffffff', .86)},${U.mix(v.secondaryColor, '#ffffff', .7)})">${v.logoEmoji}</div>
        <div class="bpv-info"><div class="bpi-n">Bayam Segar</div>
          <div class="bpi-p" style="color:${v.primaryColor}">Rp3.500 / ikat</div>
          <div class="bpi-u">Stok tersedia</div></div>
        <button class="btn btn-primary btn-sm" style="background:${v.primaryColor};border-color:${v.primaryColor}">+ Keranjang</button>
      </div>
    </div>`;
  }
  function readForm(){
    const g = id => { const el = document.getElementById(id); return el ? el.value : ''; };
    return { appName: g('st-app'), storeName: g('st-store'), companyName: g('st-company'), tagline: g('st-tag'),
      logoEmoji: g('st-emoji'), primaryColor: g('st-primary'), secondaryColor: g('st-secondary'), accentColor: g('st-accent'),
      whatsapp: g('st-wa'), email: g('st-email'), address: g('st-addr'), website: g('st-web'), invoicePrefix: g('st-prefix') };
  }

  /* ---------- TAB BRANDING ---------- */
  function brandingForm(){
    const s = App.db.state.settings;
    return `
    <div class="set-grid">
    <div class="panel">
      <h3 style="font-size:15px;margin-bottom:12px">Identitas Merek</h3>
      <div class="frow">
        <div class="field"><label>Nama aplikasi</label><input class="input" id="st-app" value="${U.esc(s.appName)}"></div>
        <div class="field"><label>Nama toko / marketplace</label><input class="input" id="st-store" value="${U.esc(s.storeName)}"></div>
      </div>
      <div class="frow">
        <div class="field"><label>Nama perusahaan</label><input class="input" id="st-company" value="${U.esc(s.companyName)}"></div>
        <div class="field"><label>Logo emoji (bila tanpa gambar)</label>
          <div class="emoji-pick-row">
            <input class="input" id="st-emoji" value="${U.esc(s.logoEmoji)}" maxlength="4">
            <button type="button" class="btn btn-outline" onclick="App.ui.emojiPicker('st-emoji')">😊 Pilih</button>
          </div></div>
      </div>
      <div class="field"><label>Tagline</label><input class="input" id="st-tag" value="${U.esc(s.tagline)}"></div>
      <div class="frow3">
        <div class="field"><label>Warna utama</label><input class="input" type="color" id="st-primary" value="${s.primaryColor}" style="height:42px;padding:4px"></div>
        <div class="field"><label>Warna sekunder</label><input class="input" type="color" id="st-secondary" value="${s.secondaryColor}" style="height:42px;padding:4px"></div>
        <div class="field"><label>Warna aksen</label><input class="input" type="color" id="st-accent" value="${s.accentColor}" style="height:42px;padding:4px"></div>
      </div>
      <h3 style="font-size:15px;margin:16px 0 12px">Kontak &amp; Identitas Lain</h3>
      <div class="frow">
        <div class="field"><label>No. WhatsApp</label><input class="input" id="st-wa" value="${U.esc(s.whatsapp)}"></div>
        <div class="field"><label>Email</label><input class="input" type="email" id="st-email" value="${U.esc(s.email)}"></div>
      </div>
      <div class="field"><label>Alamat toko</label><input class="input" id="st-addr" value="${U.esc(s.address)}"></div>
      <div class="frow">
        <div class="field"><label>Website</label><input class="input" id="st-web" value="${U.esc(s.website)}"></div>
        <div class="field"><label>Prefix nomor pesanan</label><input class="input" id="st-prefix" value="${U.esc(s.invoicePrefix)}" maxlength="6" style="text-transform:uppercase"></div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">
        <button class="btn btn-primary" onclick="App.adminSettings.saveBranding()">💾 Simpan Branding</button>
        <button class="btn btn-ghost" onclick="App.brands.reset()">↺ Reset ke identitas awal</button>
      </div>
      <p class="tiny muted mt8">Perubahan identitas tidak menghapus data pelanggan, produk, transaksi, atau konfigurasi bisnis (§3 master prompt).</p>
    </div>
    <div class="brand-preview"><h3 style="font-size:15px;margin-bottom:10px">Live Preview</h3><div id="bpv-holder">${preview()}</div>
      <p class="tiny muted mt8">Simpan branding untuk melihat seluruh aplikasi memakai identitas baru. Produk &amp; harga pada preview hanya contoh.</p></div>
    </div>`;
  }

  /* ---------- TAB TAMPILAN (logo gambar + preset warna + tema) ---------- */
  function appearanceForm(){
    const s = App.db.state.settings;
    const presets = App.cfg.COLOR_PRESETS;
    return `
    <div class="set-grid">
    <div>
      <div class="panel">
        <h3 style="font-size:15px;margin-bottom:4px">Logo Gambar</h3>
        <p class="tiny muted mb8">PNG/SVG/JPG/GIF/WebP hingga 150 KB. Dipakai di header toko, sidebar admin &amp; favicon.</p>
        <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
          <div class="logo-prev" id="lg-prev">${s.logoUrl ? `<img src="${s.logoUrl}" alt="logo">` : (s.logoEmoji || '🛒')}</div>
          <div>
            <label class="btn btn-outline btn-sm" style="cursor:pointer">${U.icon('up')} Unggah Logo
              <input type="file" id="lg-file" accept="image/png,image/svg+xml,image/jpeg,image/gif,image/webp" class="hidden"></label>
            ${s.logoUrl ? `<div class="mt8"><button class="btn btn-ghost btn-sm" onclick="App.adminSettings.clearLogo()">Hapus gambar → pakai emoji</button></div>` : ''}
          </div>
        </div>
        <p class="tiny muted mt8">Tanpa gambar, aplikasi memakai emoji logo: <b>${U.esc(s.logoEmoji)}</b> (ubah di tab Branding).</p>
      </div>
      <div class="panel mt16">
        <h3 style="font-size:15px;margin-bottom:10px">Preset Warna Tema</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px">
          ${presets.map(pr => `
          <button class="preset-btn" onclick="App.adminSettings.applyPreset('${pr.id}')" title="Terapkan ${U.esc(pr.name)}">
            <span style="display:flex;gap:4px">
              <span class="sw" style="background:${pr.p}"></span><span class="sw" style="background:${pr.s}"></span><span class="sw" style="background:${pr.a}"></span>
            </span>
            <span class="small" style="font-weight:700">${U.esc(pr.name)}</span>
            ${(s.primaryColor.toLowerCase() === pr.p.toLowerCase()) ? '<span class="badge b-green">aktif</span>' : ''}
          </button>`).join('')}
        </div>
        <p class="tiny muted mt8">Preset mengubah 3 warna sekaligus dan langsung diterapkan. Untuk warna kustom per warna, gunakan picker di tab <b>Branding</b>.</p>
      </div>
      <div class="panel mt16">
        <h3 style="font-size:15px;margin-bottom:10px">Tema Terang / Gelap</h3>
        <div class="frow">
          <div class="field"><label>Mode tema</label>
            <select class="input" id="th-mode">
              <option value="system" ${(s.themeMode || 'system') === 'system' ? 'selected' : ''}>Ikuti pengaturan perangkat</option>
              <option value="light" ${s.themeMode === 'light' ? 'selected' : ''}>Selalu terang</option>
              <option value="dark" ${s.themeMode === 'dark' ? 'selected' : ''}>Selalu gelap</option>
            </select></div>
          <div class="field" style="align-self:end"><button class="btn btn-primary btn-block" onclick="App.adminSettings.saveTheme()">Terapkan Tema</button></div>
        </div>
        <p class="tiny muted mt8">Tombol 🎭 di bilah atas dashboard juga bisa mengalihkan terang/gelap dengan cepat.</p>
      </div>
    </div>
    <div class="brand-preview">
      <h3 style="font-size:15px;margin-bottom:10px">Pratinjau Identitas Saat Ini</h3>
      <div class="bpv">
        <div class="bpv-hero" style="background:linear-gradient(120deg,${s.primaryColor},#111)">
          <div class="bph-name">${U.esc(s.storeName)}</div>
          <div class="bph-tag">${U.esc(s.tagline)}</div>
        </div>
        <div class="bpv-search"><span class="bps">${U.icon('search', '')} Cari produk kebutuhan Anda…</span></div>
        <div class="bpv-card">
          <div class="bpv-art" style="background:linear-gradient(150deg,${U.mix(s.primaryColor, '#ffffff', .86)},${U.mix(s.secondaryColor, '#ffffff', .7)})">${s.logoUrl ? `<img src="${s.logoUrl}" style="width:100%;height:100%;object-fit:contain">` : (s.logoEmoji || '🛒')}</div>
          <div class="bpv-info"><div class="bpi-n">Bayam Segar</div>
            <div class="bpi-p" style="color:${s.primaryColor}">Rp3.500 / ikat</div>
            <div class="bpi-u">Stok tersedia</div></div>
          <button class="btn btn-primary btn-sm" style="background:${s.primaryColor};border-color:${s.primaryColor}">+ Keranjang</button>
        </div>
      </div>
      <p class="tiny muted mt8">Warna saat ini: ${s.primaryColor} • ${s.secondaryColor} • ${s.accentColor}</p>
    </div>
    </div>`;
  }

  /* ---------- TAB BISNIS ---------- */
  function bizForm(){
    const s = App.db.state.settings;
    const F = s.features;
    const flag = (id, name, desc, checked) => `<div class="flag-row">
      <div class="fi"><div class="fn">${name}</div><div class="fd">${desc}</div></div>
      <label class="switch"><input type="checkbox" id="fl-${id}" ${checked ? 'checked' : ''}><span class="track"></span></label></div>`;
    return `
    <div class="panel">
      <h3 style="font-size:15px;margin-bottom:12px">Business Configuration Engine</h3>
      <h4 class="small muted" style="margin-bottom:6px">FEATURE FLAGS — aktifkan/nonaktifkan modul</h4>
      ${flag('multiVendor', 'Multi Vendor Mode', 'Marketplace banyak penjual: vendor, portal mitra, komisi & settlement. Saat nonaktif: Single Vendor.', F.multiVendor)}
      ${flag('guestCheckout', 'Checkout Tanpa Login', 'Tamu dapat memesan tanpa akun (data via nomor HP).', F.guestCheckout)}
      ${flag('codPayment', 'Pembayaran COD', 'Bayar tunai saat barang tiba.', F.codPayment)}
      ${flag('transferPayment', 'Pembayaran Transfer', 'Transfer bank manual (konfirmasi admin).', F.transferPayment)}
      ${flag('flashSale', 'Flash Sale Section', 'Tampilkan bagian flash sale pada beranda.', F.flashSale)}
      ${flag('wishlist', 'Wishlist', 'Simpan produk favorit.', F.wishlist)}
      ${flag('loyalty', 'Poin Loyalti', '1 poin per Rp10.000 belanja.', F.loyalty)}
      ${flag('posModule', 'Modul Kasir POS', 'Point of Sales untuk toko fisik — kini aktif di menu Kasir POS.', F.posModule)}
      ${flag('freshAdjust', 'Modul Produk Segar (v0.12.0)', 'Penyesuaian saat pengemasan: timbang berat aktual (harga proporsional), usulan pengganti (disetujui pelanggan), pembatalan item (refund).', F.freshAdjust !== false)}
      <div style="margin-top:18px">
      <h4 class="small muted" style="margin-bottom:6px">KEBIJAKAN PENGIRIMAN</h4>
      <div class="frow3">
        <div class="field"><label>Ongkir flat (Rp)</label><input class="input" type="number" id="bz-fee" value="${s.delivery.flatFee}" min="0"></div>
        <div class="field"><label>Gratis ongkir mulai (Rp)</label><input class="input" type="number" id="bz-free" value="${s.delivery.freeOngkirMin}" min="0"></div>
        <div class="field"><label>Minimal order (Rp)</label><input class="input" type="number" id="bz-min" value="${s.delivery.minOrder}" min="0"></div>
      </div>
      <div class="field"><label>Catatan cut-off</label><input class="input" id="bz-cutoff" value="${U.esc(s.delivery.cutoffNote)}"></div>
      </div>
      <h4 class="small muted" style="margin:18px 0 6px">REKENING TRANSFER (tampil di checkout &amp; pelacakan)</h4>
      <div class="tbl-wrap" style="margin-bottom:8px"><table class="tbl">
        <thead><tr><th>Bank</th><th>No. Rekening</th><th>Atas Nama</th><th>Aksi</th></tr></thead>
        <tbody>${s.bankAccounts.map((b, i) => `<tr>
          <td><b>${U.esc(b.bank)}</b></td><td>${U.esc(b.no)}</td><td>${U.esc(b.name)}</td>
          <td><div style="display:flex;gap:5px">
            <button class="btn btn-ghost btn-sm" title="Edit" onclick="App.adminSettings.bankForm(${i})">${U.icon('edit')}</button>
            <button class="btn btn-ghost btn-sm" title="Hapus" onclick="App.adminSettings.bankDelete(${i})">${U.icon('trash')}</button>
          </div></td></tr>`).join('') || '<tr><td colspan="4" class="center muted small" style="padding:14px">Belum ada rekening.</td></tr>'}
        </tbody></table></div>
      <button class="btn btn-outline btn-sm" onclick="App.adminSettings.bankForm()">+ Tambah Rekening</button>
      <h4 class="small muted" style="margin:18px 0 6px">QRIS STATIS — GAMBAR MILIK TOKO (opsional, sangat disarankan)</h4>
      <div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;margin-bottom:10px">
        ${s.qrisImage
          ? `<img src="${s.qrisImage}" alt="QRIS toko" style="width:112px;height:112px;object-fit:contain;border:1px solid var(--line);border-radius:10px;background:#fff;padding:4px">`
          : `<div class="center small" style="width:112px;height:112px;border:1.5px dashed var(--line);border-radius:10px;display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:11px;padding:6px">belum ada gambar QRIS</div>`}
        <div style="flex:1;min-width:230px">
          <label class="btn btn-outline btn-sm" style="cursor:pointer">${U.icon('up')} Unggah Gambar QRIS
            <input type="file" id="qris-img" accept="image/png,image/jpeg,image/webp" class="hidden"></label>
          ${s.qrisImage ? `<button class="btn btn-ghost btn-sm" style="margin-top:6px" onclick="App.adminSettings.clearQrisImage()">Hapus Gambar</button>` : ''}
          <p class="tiny muted mt8" style="margin-top:6px">Unggah screenshot QRIS statis dari m-banking / e-wallet / bank milik toko (PNG/JPG/WebP ≤300KB). Bila tersedia, gambar inilah yang ditampilkan kepada pelanggan saat memilih bayar QRIS — sehingga dana masuk langsung ke rekening merchant Anda. Tanpa gambar, aplikasi menampilkan kode QR QRIS yang dibuat otomatis (jumlah tertanam; mode demo).</p>
        </div>
      </div>
      <h4 class="small muted" style="margin:18px 0 6px">SLOT PENGIRIMAN (opsi saat checkout) + KUOTA PER SLOT/HARI (v0.14.0)</h4>
      ${s.delivery.slots.length ? `<div class="tbl-wrap" style="margin-bottom:8px"><table class="tbl"><thead><tr><th>Slot</th><th class="num">Kuota pesanan/hari</th><th class="num">Terpakai hari ini</th><th></th></tr></thead><tbody>
        ${s.delivery.slots.map((sl, i) => `<tr>
          <td>${U.esc(sl)}</td>
          <td class="num"><input class="input" type="number" min="1" id="slot-q-${i}" value="${App.orders.slotQuotaOf(sl)}" style="width:100px;text-align:center"></td>
          <td class="num">${App.orders.slotUsageToday(sl)}</td>
          <td><button class="btn btn-ghost btn-sm" title="Hapus slot" onclick="App.adminSettings.slotDelete(${i})">${U.icon('trash')}</button></td>
        </tr>`).join('')}
      </tbody></table></div>
      <p class="tiny muted mt8" style="margin-top:4px">Kuota = maksimum pesanan per slot per hari — slot penuh otomatis tidak bisa dipilih pelanggan (model kirim hari-yang-sama; pesanan dibatalkan otomatis membebaskan kuota).</p>` : ''}
      <div class="coupon-row" style="max-width:340px">
        <input class="input" id="slot-new" placeholder="mis. 19.00–21.00">
        <button class="btn btn-outline btn-sm" onclick="App.adminSettings.slotAdd()">+ Tambah Slot</button>
      </div>
      <div style="margin-top:18px">
      <button class="btn btn-primary" onclick="App.adminSettings.saveBiz()">💾 Simpan Konfigurasi</button>
      </div>
    </div>
    <div class="panel mt16">
      <h3 style="font-size:15px;margin-bottom:6px">📨 Notifikasi WhatsApp Otomatis (v0.10.0)</h3>
      <p class="tiny muted mt8">Setiap <b>pesanan baru otomatis dikirim ke WhatsApp Anda</b> via Fonnte (fonnte.com — daftar gratis, salin token dari dashboard). Dikirim dari perangkat pelanggan saat checkout; bila gagal (offline/diblokir), otomatis dikirim ulang dari perangkat admin saat pesanan dimerge. Berlaku juga di mode lokal tanpa cloud.</p>
      ${(() => { const wn = s.waNotify || {}; return `
      <div class="frow mt16">
        <div class="field"><label>Nomor WhatsApp tujuan (Owner/Admin)</label>
          <input class="input" id="wan-phone" value="${U.esc(wn.targetPhone || s.whatsapp || '')}" placeholder="08xxxxxxxxxx atau 62xxxxxxxxxx"></div>
        <div class="field"><label>Token Fonnte <span class="tiny muted">(dashboard Fonnte → Devices)</span></label>
          <input class="input" type="password" id="wan-token" value="${U.esc(wn.token || '')}" placeholder="tempel token perangkat Fonnte"></div>
      </div>
      <div class="flag-row">
        <div class="fi"><div class="fn">Aktifkan notifikasi WA</div>
          <div class="fd">Pesanan baru → WhatsApp tujuan di atas, otomatis.${wn.sentCount ? ` (terkirim: ${wn.sentCount}${wn.lastAt ? ' · terakhir ' + U.dt(wn.lastAt) : ''}${wn.lastErr ? ' · <span style="color:var(--danger)">terakhir gagal: ' + U.esc(wn.lastErr) + '</span>' : ''})` : ''}</div></div>
        <label class="switch"><input type="checkbox" id="wan-enable" ${wn.enabled ? 'checked' : ''}><span class="track"></span></label>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
        <button class="btn btn-primary" onclick="App.adminSettings.saveWaN()">💾 Simpan Notifikasi WA</button>
        <button class="btn btn-outline" onclick="App.adminSettings.testWaN()">📲 Kirim Pesan Uji</button>
      </div>
      <div class="tiny muted mt8" style="margin-top:10px">⚠️ Token tersimpan bersama data toko — pihak yang bisa membaca data toko dapat membaca token. Gunakan <b>token khusus notifikasi</b> (bisa dicabut kapan saja dari dashboard Fonnte) &amp; pantau pemakaian. Notifikasi dalam aplikasi (ikon 🔔) tetap jalan tanpa Fonnte.</div>`; })()}
    </div>
    <div class="panel mt16">
      <h3 style="font-size:15px;margin-bottom:10px">Backup &amp; Restore (mode demo)</h3>
      <p class="small muted mb8">Ekspor seluruh data aplikasi ke file JSON, atau pulangkan dari cadangan.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn btn-outline" onclick="App.adminSettings.backup()">${U.icon('dl')} Ekspor Backup</button>
        <label class="btn btn-ghost" style="cursor:pointer">${U.icon('up')} Pulihkan Backup<input type="file" id="bk-file" accept=".json" class="hidden"></label>
        <button class="btn btn-soft-danger" onclick="App.adminSettings.resetData()">⟲ Reset Data Demo</button>
      </div>
    </div>`;
  }

  /* ---------- TAB AUDIT ---------- */
  function auditTab(){
    const logs = App.db.state.auditLogs.slice(0, 60);
    const ico = { login: '🔑', logout: '🚪', product_create: '➕', product_update: '✏️', product_deactivate: '⏸', product_activate: '▶', product_delete: '🗑️',
      stock_adjust: '📦', order_status: '🔄', settings: '⚙️', export: '📤', coupon_create: '🎟️', coupon_toggle: '🎟️', coupon_update: '🎟️', coupon_delete: '🗑️', bundle_create: '🎁', bundle_update: '🎁', bundle_toggle: '🎁', bundle_delete: '🗑️',
      bundle_create: '🎁', bundle_update: '🎁', bundle_toggle: '🎁', bundle_delete: '🗑️', init: '🌱', reset: '♻️', restore: '📥',
      user_create: '👤', user_update: '👤', user_deactivate: '⏸', user_activate: '▶', user_resetpw: '🔑', user_delete: '🗑️',
      customer_create: '👤', customer_update: '👤', customer_delete: '🗑️',
      vendor_create: '🤝', vendor_update: '🤝', vendor_status: '🤝', vendor_delete: '🗑️',
      package_create: '🧺', package_update: '🧺', package_delete: '🗑️', package_activate: '▶', package_deactivate: '⏸', subscription_delete: '🗑️',
      order_delete: '🗑️', settlement_generate: '💰', settlement_paid: '💸', settlement_delete: '🗑️',
      payment_verify: '💳', payment_confirm_customer: '💬', register: '🌱',
      bank_create: '🏦', bank_update: '🏦', bank_delete: '🏦', slot_add: '🕒', slot_delete: '🕒', qris_image_upload: '📱', qris_image_clear: '📱',
      category_create: '📂', category_update: '📂', category_delete: '📂', product_quickedit: '⚡', pos_sale: '🧾', supabase_test: '🔌', supabase_save: '🔌', supabase_import: '📥' };
    return `<div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Waktu</th><th>Petugas</th><th>Aktivitas</th><th>Detail</th></tr></thead>
      <tbody>${logs.map(l => `<tr>
        <td class="small">${U.dt(l.at)}</td><td class="small">${U.esc(l.by)}</td>
        <td><span class="badge b-gray">${ico[l.action] || '•'} ${U.esc(l.action)}</span></td>
        <td class="small">${U.esc(l.detail)}</td></tr>`).join('')}</tbody></table></div>
      <p class="tiny muted mt8">Audit log 400 entri terakhir tersimpan. Retensi &amp; ekspor audit: roadmap Phase 6.</p>`;
  }

  /* ---------- TAB SINKRONISASI MULTI-PERANGKAT (v0.8.0) + CLOUD STOREFRONT (v0.9.7) ---------- */
  function syncTab(){
    const s = App.db.state;
    const sb = s.settings.supabase || {};
    const c = App.sync.cfg();
    const stateSize = JSON.stringify(s).length;
    const baked = App.sync.baked();
    return `
    ${baked ? `
    <div class="panel" style="background:var(--brand-softer)">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div>
          <h3 style="font-size:15px">🛒 Mode Toko Online (Cloud Storefront) — AKTIF</h3>
          <p class="tiny muted mt8">Kredensial cloud tertanam di <code>src/js/core/config.js</code> (CLOUD). Semua pengunjung situs — termasuk mode samar/incognito — otomatis melihat data toko ini, bisa daftar/login, dan pesanannya masuk ke akun Owner/Admin lewat antrean cloud.</p>
        </div>
        <span class="badge b-green">TERTANAM</span>
      </div>
      <div class="tiny muted mt8">Kode toko tertanam: <b style="font-family:monospace">${U.esc(baked.code)}</b> ${baked.code === c.code ? '✅ cocok dengan perangkat ini' : c.code ? '⚠️ <b>BERBEDA</b> dari kode perangkat ini (' + U.esc(c.code) + ') — samakan agar data tidak terpisah!' : ''}</div>
      ${baked.code !== c.code && c.code ? `<div class="tiny" style="color:var(--danger);margin-top:6px">Perangkat ini memakai kode lama. Bila data toko terbaru ada di perangkat lain, salin kode yang sama ke config.js, atau tekan “Tarik Data Cloud” setelah mengganti kode perangkat ini.</div>` : ''}
    </div>` : ''}
    <div class="panel${baked ? ' mt16' : ''}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px">
        <h3 style="font-size:15px">☁️ Sinkronisasi Multi-Perangkat</h3>
        ${c.enabled ? '<span class="badge b-green">AKTIF</span>' : '<span class="badge b-gray">NONAKTIF</span>'}
      </div>
      <p class="small muted">Aktifkan sekali di sini — seluruh data toko (produk, gambar, pesanan, pelanggan, pengaturan) otomatis tersimpan ke cloud Supabase dan bisa dibuka di HP / tablet / laptop / komputer lain <b>tanpa mengatur Supabase lagi</b>: cukup buka tautan pairing atau scan QR.</p>
      ${!c.enabled ? `
      <div class="panel mt16" style="background:var(--brand-softer);padding:12px 14px">
        <b class="small">Prasyarat</b>
        <div class="small muted mt8">1. Hubungkan proyek Supabase di menu <a href="#/admin/integrasi"><b>Integrasi Supabase</b></a> (uji koneksi berhasil) — ${(sb.url || baked) ? '✅ sudah terhubung' : '⬜ belum'}.</div>
        <div class="small muted">2. Jalankan <code>database/cloud-storefront.sql</code> di Supabase SQL Editor (sekali saja) — sudah mencakup fungsi sinkronisasi + antrean pesanan; aman bila SQL lain sudah pernah dijalankan.</div>
        <div style="margin-top:12px"><button class="btn btn-primary" onclick="App.adminSettings.syncEnable()">☁️ Aktifkan Sinkronisasi</button></div>
      </div>` : `
      <div class="mt16" style="border:1px solid var(--line);border-radius:12px;padding:14px">
        <div class="field"><label>Kode Toko (rahasia — jangan disebar ke orang luar toko)</label>
          <div class="coupon-row">
            <input class="input" id="sync-code" value="${U.esc(c.code)}" readonly style="font-family:monospace;letter-spacing:1px">
            <button class="btn btn-outline btn-sm" onclick="App.adminSettings.syncCopyCode()">Salin Kode</button>
          </div>
          <div class="hint">Dipakai perangkat lain untuk menarik data toko ini (via tautan / QR / kode sambung di bawah). <b>Mode Toko Online:</b> kode inilah yang ditempel di <code>config.js → CLOUD.code</code>.</div></div>
        <div class="field"><label>Nama perangkat ini (muncul di riwayat cloud)</label>
          <div class="coupon-row">
            <input class="input" id="sync-device" value="${U.esc(c.deviceLabel || '')}" placeholder="mis. Kasir 1 / HP Owner">
            <button class="btn btn-outline btn-sm" onclick="App.adminSettings.syncSaveDevice()">Simpan</button>
          </div></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
          <button class="btn btn-primary" onclick="App.adminSettings.syncShowPair()">📲 Tautan &amp; QR Pairing</button>
          <button class="btn btn-outline" onclick="App.adminSettings.syncPush(true)">⬆️ Kirim Data Sekarang</button>
          <button class="btn btn-outline" onclick="App.adminSettings.syncPull(true)">⬇️ Tarik Data Cloud</button>
          <button class="btn btn-outline" onclick="App.adminSettings.queuePull()">📥 Tarik Antrean Pesanan</button>
          <button class="btn btn-soft-danger" onclick="App.adminSettings.syncOff()">Matikan</button>
        </div>
        <div class="tiny muted mt8">Otomatis: data dikirim setiap perubahan (jeda 4 detik, <b>hanya dari perangkat yang login sebagai admin</b>) &amp; ditarik saat aplikasi dibuka bila cloud lebih baru. Pesanan pelanggan online masuk lewat <b>antrean cloud</b> lalu dimerge otomatis ke halaman Pesanan (dicek tiap 1 menit saat dashboard terbuka). Konflik: tulisan terakhir menang. Sesi login &amp; keranjang belanja <b>tidak</b> ikut disinkronkan (tetap per perangkat).</div>
      </div>
      <div class="kpi-grid mt16" style="grid-template-columns:repeat(3,1fr)">
        <div class="kpi"><span class="k-label">Terakhir dikirim</span><span class="k-value" style="font-size:14px">${c.lastPush ? U.dt(c.lastPush) : '—'}</span></div>
        <div class="kpi"><span class="k-label">Terakhir ditarik</span><span class="k-value" style="font-size:14px">${c.lastPull ? U.dt(c.lastPull) : '—'}</span></div>
        <div class="kpi"><span class="k-label">Ukuran data toko</span><span class="k-value" style="font-size:14px">${(stateSize / 1024).toFixed(0)} KB / 4 MB</span></div>
      </div>`}
    <div class="panel mt16">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px">
        <h3 style="font-size:15px">🛡️ Riwayat &amp; Backup Cloud <span class="badge ${App.sync.rtState().connected ? 'b-green' : 'b-gray'}" title="Realtime Supabase">${App.sync.rtState().connected ? '⚡ REALTIME AKTIF' : '⏱ BERKALA (20 dtk)'}</span></h3>
        <button class="btn btn-outline btn-sm" onclick="App.adminSettings.syncBackups()">${U.icon('refresh')} Muat Riwayat</button>
      </div>
      <p class="tiny muted mt8">Setiap penyimpanan cloud otomatis membuat <b>backup</b> (maks. 30 versi terakhir) — pembaruan antar perangkat <b>${App.sync.rtState().connected ? 'instan (realtime)' : 'otomatis tiap 20 detik'}</b>. Bila terjadi salah hapus/simpan, kembalikan data toko ke versi sebelumnya dari sini.</p>
      <div id="sync-backup-list" class="tiny muted">Tekan “Muat Riwayat” untuk melihat daftar backup di cloud.</div>
    </div>
    </div>
    <div class="panel mt16">
      <h3 style="font-size:15px;margin-bottom:8px">📲 Pasang di Perangkat Lain</h3>
      <ol class="small muted" style="padding-left:18px;line-height:1.9">
        <li>Buka aplikasi di perangkat baru (mis. <b>https://aplikasiku-nd.github.io/wsk/</b>) — atau <b>Install</b> dulu dari menu browser (⋮ → Install app / Add to Home Screen).</li>
        <li>Perangkat pelanggan <b>otomatis tersambung</b> bila Mode Toko Online aktif (kredensial tertanam). Untuk perangkat <b>staf/admin</b>: tekan tombol <b>📲 Tautan &amp; QR Pairing</b> di atas, lalu kirim <b>tautan</b> ke perangkat itu (WhatsApp) atau minta mereka <b>scan QR</b>, dan login dengan akun staf.</li>
        <li>Di perangkat baru: buka tautan (atau tempel kode sambung di halaman “Sambungkan Perangkat”) → seluruh data toko otomatis dimuat. Selesai — data selalu sama otomatis.</li>
      </ol>
      <p class="tiny muted">Kalau tautan pairing hilang: buka aplikasi di perangkat lama yang masih tersambung → Pengaturan → Sinkronisasi → Tautan &amp; QR. Panduan lengkap toko online: <b>docs/17-deploy-cloud.md</b>.</p>
    </div>`;
  }

  function content(){
    return `
    <h1 style="font-size:20px;margin-bottom:14px">Pengaturan</h1>
    <div class="set-tabs">
      <button class="chip ${tab === 'branding' ? 'active' : ''}" onclick="App.adminSettings.setTab('branding')">🎨 Branding</button>
      <button class="chip ${tab === 'tampilan' ? 'active' : ''}" onclick="App.adminSettings.setTab('tampilan')">🖼️ Tampilan</button>
      <button class="chip ${tab === 'biz' ? 'active' : ''}" onclick="App.adminSettings.setTab('biz')">🏢 Bisnis</button>
      <button class="chip ${tab === 'sinkron' ? 'active' : ''}" onclick="App.adminSettings.setTab('sinkron')">☁️ Sinkronisasi</button>
      <button class="chip ${tab === 'audit' ? 'active' : ''}" onclick="App.adminSettings.setTab('audit')">📋 Log Aktivitas</button>
      <a class="chip" href="#/admin/integrasi">🔌 Integrasi Supabase</a>
    </div>
    ${tab === 'branding' ? brandingForm() : tab === 'tampilan' ? appearanceForm() : tab === 'biz' ? bizForm() : tab === 'sinkron' ? syncTab() : auditTab()}`;
  }

  /* ---------- aksi ---------- */
  function saveBranding(){
    const v = readForm();
    if (v.storeName.trim().length < 2) return App.ui.toast('Nama toko minimal 2 karakter.', 'err');
    if (!/^#([0-9a-f]{6})$/i.test(v.primaryColor)) return App.ui.toast('Warna utama tidak valid.', 'err');
    const s = App.db.state.settings;
    Object.assign(s, { appName: v.appName.trim(), storeName: v.storeName.trim(), companyName: v.companyName.trim(),
      tagline: v.tagline.trim(), logoEmoji: v.logoEmoji.trim() || '🛒', primaryColor: v.primaryColor, secondaryColor: v.secondaryColor,
      accentColor: v.accentColor, whatsapp: v.whatsapp.trim(), email: v.email.trim(), address: v.address.trim(),
      website: v.website.trim(), invoicePrefix: (v.invoicePrefix.trim() || 'WSK').toUpperCase() });
    App.auth.audit('settings', `Branding diubah: store="${s.storeName}" warna=${s.primaryColor}`);
    App.db.save();
    App.brands.apply();
    App.ui.toast('Branding tersimpan — seluruh aplikasi kini memakai identitas baru ✅');
    App.router.render();
  }

  function applyPreset(id){
    const pr = App.cfg.COLOR_PRESETS.find(p => p.id === id);
    if (!pr) return;
    const s = App.db.state.settings;
    s.primaryColor = pr.p; s.secondaryColor = pr.s; s.accentColor = pr.a;
    App.auth.audit('settings', `Preset warna "${pr.name}" diterapkan (${pr.p})`);
    App.db.save();
    App.brands.apply();
    App.ui.toast('Preset "' + pr.name + '" diterapkan 🎨');
    App.router.render();
  }

  function saveTheme(){
    const mode = document.getElementById('th-mode').value;
    App.db.state.settings.themeMode = mode;
    App.auth.audit('settings', 'Mode tema: ' + mode);
    App.db.save();
    App.brands.applyTheme(mode);
    App.ui.toast('Tema diterapkan: ' + (mode === 'dark' ? 'gelap' : mode === 'light' ? 'terang' : 'ikuti sistem'));
    App.router.render();
  }

  function clearLogo(){
    App.db.state.settings.logoUrl = null;
    App.auth.audit('settings', 'Logo gambar dihapus (kembali ke emoji)');
    App.db.save();
    App.brands.apply();
    App.ui.toast('Logo gambar dihapus — kembali ke emoji.', 'warn');
    App.router.render();
  }

  function saveBiz(){
    const s = App.db.state.settings;
    const g = id => document.getElementById(id);
    s.features.multiVendor = g('fl-multiVendor').checked;
    s.features.guestCheckout = g('fl-guestCheckout').checked;
    s.features.codPayment = g('fl-codPayment').checked;
    s.features.transferPayment = g('fl-transferPayment').checked;
    s.features.flashSale = g('fl-flashSale').checked;
    s.features.wishlist = g('fl-wishlist').checked;
    s.features.loyalty = g('fl-loyalty').checked;
    s.features.posModule = g('fl-posModule').checked;
    if (g('fl-freshAdjust')) s.features.freshAdjust = g('fl-freshAdjust').checked;   /* v0.12.0 */
    s.delivery.flatFee = Math.max(0, parseInt(g('bz-fee').value, 10) || 0);
    s.delivery.freeOngkirMin = Math.max(0, parseInt(g('bz-free').value, 10) || 0);
    s.delivery.minOrder = Math.max(0, parseInt(g('bz-min').value, 10) || 0);
    s.delivery.cutoffNote = g('bz-cutoff').value.trim() || s.delivery.cutoffNote;
    /* v0.14.0: kuota per slot — kumpulkan dari input tabel slot */
    if (!s.delivery.slotQuota) s.delivery.slotQuota = {};
    s.delivery.slots.forEach((sl, i) => {
      const el = g('slot-q-' + i);
      if (el) s.delivery.slotQuota[sl] = Math.max(1, parseInt(el.value, 10) || s.delivery.slotQuotaDefault || 15);
    });
    if (s.features.multiVendor) App.ui.toast('Multi Vendor aktif — kelola vendor & settlement di menu Operasional.');
    App.auth.audit('settings', 'Konfigurasi bisnis & feature flags diperbarui');
    App.db.save();
    App.ui.toast('Konfigurasi bisnis disimpan ✅');
    App.router.render();
  }

  /* ---------- rekening & slot (CRUD) ---------- */
  function bankForm(i){
    const s = App.db.state.settings;
    const b = (i !== undefined && i !== null && i !== '') ? s.bankAccounts[i] : null;
    App.ui.open(b ? 'Edit Rekening' : 'Tambah Rekening', `
      <div class="field"><label>Bank <span class="req">*</span></label><input class="input" id="bk-bank" value="${b ? U.esc(b.bank) : ''}" placeholder="mis. BCA / Mandiri"></div>
      <div class="field"><label>No. rekening <span class="req">*</span></label><input class="input" id="bk-no" value="${b ? U.esc(b.no) : ''}" placeholder="1234567890"></div>
      <div class="field"><label>Atas nama <span class="req">*</span></label><input class="input" id="bk-name" value="${b ? U.esc(b.name) : U.esc(s.companyName)}"></div>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminSettings.bankSave(${b ? i : 'null'})">Simpan</button>`);
  }
  function bankSave(i){
    const s = App.db.state.settings;
    const bank = document.getElementById('bk-bank').value.trim().toUpperCase();
    const no = document.getElementById('bk-no').value.trim();
    const name = document.getElementById('bk-name').value.trim();
    if (bank.length < 2) return App.ui.toast('Nama bank minimal 2 karakter.', 'err');
    if (!/^[0-9\s]{6,20}$/.test(no)) return App.ui.toast('No. rekening hanya angka (6–20 digit).', 'err');
    if (name.length < 3) return App.ui.toast('Atas nama minimal 3 karakter.', 'err');
    if (i !== null && i !== '' && i !== undefined){
      Object.assign(s.bankAccounts[i], { bank, no, name });
      App.auth.audit('bank_update', `Rekening ${bank} ${no}`);
    } else {
      s.bankAccounts.push({ bank, no, name });
      App.auth.audit('bank_create', `Rekening ${bank} ${no}`);
    }
    App.db.save();
    App.ui.close();
    App.ui.toast('Rekening disimpan ✅');
    App.router.render();
  }
  async function bankDelete(i){
    const s = App.db.state.settings;
    const b = s.bankAccounts[i];
    const ok = await App.ui.confirm({ title: 'Hapus rekening?', danger: true,
      message: `Hapus rekening <b>${U.esc(b.bank)} ${U.esc(b.no)}</b>?`, okLabel: 'Ya, hapus' });
    if (!ok) return;
    s.bankAccounts.splice(i, 1);
    App.auth.audit('bank_delete', `Rekening ${b.bank} ${b.no}`);
    App.db.save();
    App.ui.toast('Rekening dihapus.', 'warn');
    App.router.render();
  }
  function slotAdd(){
    const s = App.db.state.settings;
    const v = document.getElementById('slot-new').value.trim();
    if (v.length < 4) return App.ui.toast('Format slot minimal 4 karakter (mis. 19.00–21.00).', 'err');
    if (s.delivery.slots.includes(v)) return App.ui.toast('Slot sudah ada.', 'err');
    if (s.delivery.slots.length >= 8) return App.ui.toast('Maksimal 8 slot.', 'err');
    s.delivery.slots.push(v);
    App.auth.audit('slot_add', `Slot pengiriman: ${v}`);
    App.db.save();
    App.ui.toast('Slot ditambah ✅');
    App.router.render();
  }
  async function slotDelete(i){
    const s = App.db.state.settings;
    const v = s.delivery.slots[i];
    const ok = await App.ui.confirm({ title: 'Hapus slot?', message: `Hapus slot <b>${U.esc(v)}</b>?`, okLabel: 'Ya, hapus', danger: true });
    if (!ok) return;
    s.delivery.slots.splice(i, 1);
    if (s.delivery.slotQuota) delete s.delivery.slotQuota[v];
    App.auth.audit('slot_delete', `Slot pengiriman: ${v}`);
    App.db.save();
    App.ui.toast('Slot dihapus.', 'warn');
    App.router.render();
  }

  function clearQrisImage(){
    App.db.state.settings.qrisImage = null;
    App.auth.audit('qris_image_clear', 'Gambar QRIS statis dihapus — kembali ke QR otomatis');
    App.db.save();
    App.ui.toast('Gambar QRIS dihapus — kembali ke kode QR otomatis.', 'warn');
    App.router.render();
  }

  function backup(){
    U.downloadFile(`backup-and-mkt-001-${U.dkey(new Date()).replace(/-/g, '')}.json`, App.db.exportJson(), 'application/json');
    App.auth.audit('export', 'Ekspor backup data aplikasi');
    App.ui.toast('Backup diunduh 💾');
  }

  async function resetData(){
    const c = App.db.state.settings.sync || {};
    const ok = await App.ui.confirm({ title: 'Reset data demo?', danger: true,
      message: 'Seluruh data lokal (produk, pesanan, pengaturan) akan <b>dibuat ulang dari seed awal</b>. Lanjutkan?' + (c.enabled ? '<br><br>ℹ️ Sinkronisasi cloud aktif — data di cloud <b>tidak ikut terhapus</b>; bila ditarik kembali nanti, data cloud yang akan menimpa seed ini.' : ''),
      okLabel: 'Ya, reset' });
    if (!ok) return;
    App.db.resetAll();
    location.reload();
  }

  /* ---------- aksi sinkronisasi ---------- */
  function syncEnable(){ App.sync.enable(); }
  function syncOff(){
    App.ui.open('Matikan sinkronisasi?', `
      <p class="small muted">Data di cloud <b>tetap tersimpan</b> — hanya perangkat ini yang berhenti mengirim/menarik otomatis. Perangkat lain yang masih aktif tidak terpengaruh.</p>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminSettings.doSyncOff()">Ya, matikan</button>`);
  }
  function doSyncOff(){ App.ui.close(); App.sync.disable(); }
  function syncSaveDevice(){
    const c = App.sync.cfg();
    c.deviceLabel = document.getElementById('sync-device').value.trim() || 'Perangkat';
    App.db.save();
    App.ui.toast('Nama perangkat disimpan ✅');
  }
  function syncCopyCode(){
    const code = document.getElementById('sync-code').value;
    copyText(code, 'Kode toko disalin — kirim ke perangkat lain sebagai “kode sambung”.');
  }
  function copyText(txt, msg){
    const done = () => App.ui.toast(msg, 'ok');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => fallbackCopy(txt, done));
    else fallbackCopy(txt, done);
  }
  function fallbackCopy(txt, done){
    const ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try{ document.execCommand('copy'); done(); }catch(e){ App.ui.toast('Gagal menyalin — salin manual.', 'err'); }
    ta.remove();
  }
  /* modal tautan + QR + kode sambung */
  function syncShowPair(){
    const link = App.sync.shareLink();
    const payload = App.sync.pairingPayload();
    App.ui.open('Sambungkan Perangkat Lain', `
      <p class="small muted">Buka <b>tautan</b> ini di perangkat lain (HP/tablet/laptop) — atau minta mereka scan QR di bawah. Data toko otomatis dimuat tanpa mengatur apa pun.</p>
      <div class="field mt16"><label>Tautan pairing</label>
        <div class="coupon-row">
          <input class="input" id="pair-link" value="${U.esc(link)}" readonly>
          <button class="btn btn-outline btn-sm" onclick="App.adminSettings.syncCopyLink()">Salin</button>
        </div>
        <div class="hint">Kirim via WhatsApp/chat ke perangkat lain — cukup sekali; setelah itu perangkat otomatis tersinkron.</div></div>
      <div class="center mt16">
        <canvas id="pair-qr" style="max-width:240px;width:100%;border:1px solid var(--line);border-radius:12px;background:#fff;padding:8px"></canvas>
        <div class="tiny muted mt8">Scan dari kamera HP → buka tautan → data toko dimuat</div>
      </div>
      <div class="field mt16"><label>atau salin “kode sambung” (untuk ditempel di halaman Sambungkan Perangkat)</label>
        <div class="coupon-row">
          <input class="input" id="pair-code" value="${U.esc(payload)}" readonly style="font-family:monospace;font-size:11px">
          <button class="btn btn-outline btn-sm" onclick="App.adminSettings.syncCopyCodeB()">Salin Kode</button>
        </div></div>
      <p class="tiny muted mt8">⚠️ Tautan/kode berisi akses data toko — hanya kirim ke perangkat &amp; orang yang Anda percaya.</p>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Tutup</button>
       <a class="btn btn-primary" href="${U.waLink(App.db.state.settings.whatsapp, 'Tautan aplikasi ' + App.db.state.settings.storeName + ' — buka di perangkatmu agar data toko otomatis tersambung: ' + link)}" target="_blank" rel="noopener">Kirim via WhatsApp</a>`, true);
    setTimeout(() => {
      try{
        const cv = document.getElementById('pair-qr');
        if (cv) App.qr.toCanvas(cv, link, 6, 3);
      }catch(e){ /* QR opsional */ }
    }, 60);
  }
  function syncCopyLink(){ copyText(document.getElementById('pair-link').value, 'Tautan pairing disalin ✅'); }
  function syncCopyCodeB(){ copyText(document.getElementById('pair-code').value, 'Kode sambung disalin ✅'); }
  function syncPush(manual){ App.sync.push(manual); }
  function syncPull(manual){ App.sync.pull({ toast: !!manual }).then(r => { if (manual && !r.ok) App.ui.toast(r.msg, 'err'); else if (manual) App.router.render(); }); }
  /* v0.9.7: tarik antrean pesanan/akun pelanggan dari cloud (toko online) */
  function queuePull(){
    App.ui.toast('Menarik antrean dari cloud…', 'ok');
    App.sync.pullQueue({}).then(r => {
      if (r.ok && (r.newOrders || r.newAccounts)){
        App.ui.toast(`✅ ${r.newOrders} pesanan + ${r.newAccounts} akun pelanggan baru diterima.`, 'ok');
        App.router.render();
      } else if (r.ok) App.ui.toast('Tidak ada antrean baru di cloud.', 'warn');
      else if (r.msg) App.ui.toast(r.msg, 'err');
    });
  }
  /* v0.11.0: riwayat backup cloud + pemulihan */
  function syncBackups(){
    App.ui.toast('Memuat riwayat backup…', 'ok');
    App.sync.listBackups().then(r => {
      const el = document.getElementById('sync-backup-list');
      if (!r.ok){ if (el) el.innerHTML = `<span class="tiny" style="color:var(--danger)">⚠ ${U.esc(r.msg || 'Gagal memuat.')}</span>`; return App.ui.toast(r.msg, 'err'); }
      if (!el) return;
      el.innerHTML = r.rows.length ? `
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Versi</th><th>Perangkat</th><th>Waktu</th><th>Aksi</th></tr></thead>
        <tbody>${r.rows.map(b => `<tr>
          <td><b>#${b.version}</b></td>
          <td class="small">${U.esc(b.device || '—')}</td>
          <td class="small">${U.dt(b.at)}</td>
          <td><button class="btn btn-outline btn-sm" onclick="App.adminSettings.syncRestoreUI(${b.version})">↩ Pulihkan</button></td>
        </tr>`).join('')}</tbody></table></div>
        <p class="tiny muted mt8">Pemulihan menulis versi BARU dari backup terpilih — riwayat lain tetap tersimpan.</p>`
        : '<span class="tiny muted">Belum ada backup — akan terbentuk otomatis setiap data tersimpan ke cloud.</span>';
    });
  }
  async function syncRestoreUI(version){
    const ok = await App.ui.confirm({ title: 'Pulihkan data toko?', danger: true,
      message: `Data toko di cloud akan diganti dengan isi <b>backup versi #${version}</b> (tersimpan sebagai versi baru). Semua perangkat otomatis menerima data hasil pemulihan. Lanjutkan?`, okLabel: 'Ya, pulihkan' });
    if (!ok) return;
    App.ui.toast('Memulihkan dari backup…', 'ok');
    const r = await App.sync.restoreBackup(version);
    if (r.ok) App.ui.toast('Data toko dipulihkan dari backup versi #' + version + ' ✅', 'ok');
    else App.ui.toast(r.msg, 'err');
    syncBackups();
  }
  /* v0.10.0: simpan konfigurasi notifikasi WhatsApp otomatis */
  function saveWaN(){
    const wn = App.wa.cfg();
    const phone = document.getElementById('wan-phone').value.trim();
    const token = document.getElementById('wan-token').value.trim();
    if (!/^(\+?62|0)8[0-9\s\-]{7,14}$/.test(phone.replace(/\s/g, ''))) return App.ui.toast('Nomor WhatsApp tujuan tidak valid.', 'err');
    wn.targetPhone = phone;
    wn.token = token;
    wn.enabled = document.getElementById('wan-enable').checked;
    wn.provider = 'fonnte';
    if (wn.enabled && !token) return App.ui.toast('Token Fonnte wajib diisi untuk mengaktifkan.', 'err');
    App.auth.audit('wa_notify', 'Notifikasi WA otomatis ' + (wn.enabled ? 'diaktifkan' : 'dimatikan'));
    App.db.save();
    App.ui.toast(wn.enabled ? 'Notifikasi WA aktif — pesanan baru akan dikirim ke WhatsApp Anda 📲' : 'Notifikasi WA dimatikan.', wn.enabled ? 'ok' : 'warn');
    App.router.render();
  }
  function testWaN(){ App.wa.test(); }

  return {
    render(){ return App.admin.layout.shell(content(), 'Pengaturan'); },
    after(){
      if (tab === 'branding'){
        ['st-store', 'st-tag', 'st-emoji', 'st-primary', 'st-secondary', 'st-accent'].forEach(id => {
          const el = document.getElementById(id);
          el && el.addEventListener('input', () => { document.getElementById('bpv-holder').innerHTML = preview(); });
        });
      }
      if (tab === 'tampilan'){
        const f = document.getElementById('lg-file');
        if (f) f.addEventListener('change', e => {
          const file = e.target.files[0];
          if (!file) return;
          if (!/image\/(png|svg\+xml|jpeg|gif|webp)/.test(file.type)) return App.ui.toast('Format tidak didukung (PNG/SVG/JPG/GIF/WebP).', 'err');
          if (file.size > 150 * 1024) return App.ui.toast('Ukuran logo maksimal 150 KB.', 'err');
          const r = new FileReader();
          r.onload = () => {
            App.db.state.settings.logoUrl = r.result;
            App.auth.audit('settings', 'Logo gambar diunggah (' + file.type + ')');
            App.db.save();
            App.brands.apply();
            App.ui.toast('Logo diperbarui — tampil di seluruh aplikasi 🖼️');
            App.router.render();
          };
          r.readAsDataURL(file);
        });
      }
      if (tab === 'biz'){
        const qf = document.getElementById('qris-img');
        if (qf) qf.addEventListener('change', e => {
          const file = e.target.files[0];
          if (!file) return;
          if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return App.ui.toast('Format harus PNG/JPG/WebP.', 'err');
          if (file.size > 300 * 1024) return App.ui.toast('Ukuran gambar QRIS maksimal 300 KB.', 'err');
          const r = new FileReader();
          r.onload = () => {
            App.db.state.settings.qrisImage = r.result;
            App.auth.audit('qris_image_upload', 'Gambar QRIS statis diunggah (' + file.type + ', ' + file.size + ' B)');
            App.db.save();
            App.ui.toast('Gambar QRIS tersimpan — kini dipakai untuk pembayaran pelanggan 📱');
            App.router.render();
          };
          r.readAsDataURL(file);
        });
        const f = document.getElementById('bk-file');
        if (f) f.addEventListener('change', async e => {
          const file = e.target.files[0];
          if (!file) return;
          const ok = await App.ui.confirm({ title: 'Pulihkan backup?', danger: true,
            message: 'Data saat ini akan <b>ditimpa</b> oleh isi file backup. Lanjutkan?', okLabel: 'Ya, pulihkan' });
          if (!ok) return;
          try{
            App.db.importJson(await file.text());
            App.auth.audit('restore', 'Data dipulihkan dari file backup');
            App.brands.apply();
            App.ui.toast('Data dipulihkan ✅');
            App.router.render();
          }catch(err){ App.ui.toast('Gagal: ' + err.message, 'err'); }
        });
      }
    },
    setTab(t){ tab = t; App.router.render(); },
    saveBranding, applyPreset, saveTheme, clearLogo, saveBiz, backup, resetData,
    bankForm, bankSave, bankDelete, slotAdd, slotDelete, clearQrisImage,
    syncEnable, syncOff, doSyncOff, syncSaveDevice, syncCopyCode, syncShowPair,
    syncCopyLink, syncCopyCodeB, syncPush, syncPull, queuePull, saveWaN, testWaN, syncBackups, syncRestoreUI
  };
})();
App.adminSettings = App.views.adminSettings;

/* admin/audit.js — halaman log aktivitas lengkap */
App.views.adminAudit = (function(){
  const U = App.util;
  return {
    render(){
      const logs = App.db.state.auditLogs.slice(0, 80);
      const ico = { login: '🔑', logout: '🚪', register: '🌱', product_create: '➕', product_update: '✏️', product_deactivate: '⏸', product_activate: '▶', product_delete: '🗑️',
        stock_adjust: '📦', order_status: '🔄', settings: '⚙️', export: '📤', coupon_create: '🎟️', coupon_toggle: '🎟️', coupon_update: '🎟️', coupon_delete: '🗑️', init: '🌱', reset: '♻️', restore: '📥',
        user_create: '👤', user_update: '👤', user_deactivate: '⏸', user_activate: '▶', user_resetpw: '🔑', user_delete: '🗑️', category_create: '📂', category_update: '📂', category_delete: '📂',
        customer_create: '👤', customer_update: '👤', customer_delete: '🗑️',
        vendor_create: '🤝', vendor_update: '🤝', vendor_status: '🤝', vendor_delete: '🗑️',
        package_create: '🧺', package_update: '🧺', package_activate: '▶', package_deactivate: '⏸', package_delete: '🗑️', subscription_delete: '🗑️',
        order_delete: '🗑️', settlement_generate: '💰', settlement_paid: '💸', settlement_delete: '🗑️',
        payment_verify: '💳', payment_confirm_customer: '💬', pos_sale: '🧾', product_quickedit: '⚡',
        bank_create: '🏦', bank_update: '🏦', bank_delete: '🏦', slot_add: '🕒', slot_delete: '🕒', qris_image_upload: '📱', qris_image_clear: '📱',
        supabase_test: '🔌', supabase_save: '🔌', supabase_import: '📥',
        sync_enable: '☁️', sync_disable: '☁️', sync_pairing: '📲', queue_merge: '📥',
        recipe_create: '🍳', recipe_update: '🍳', recipe_activate: '▶', recipe_deactivate: '⏸', recipe_delete: '🗑️',
        wa_notify: '📲' };
      return App.admin.layout.shell(`
        <h1 style="font-size:20px;margin-bottom:14px">Log Aktivitas (Audit Trail)</h1>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th>Waktu</th><th>Petugas</th><th>Aktivitas</th><th>Detail</th></tr></thead>
          <tbody>${logs.map(l => `<tr>
            <td class="small">${U.dt(l.at)}</td><td class="small">${U.esc(l.by)}</td>
            <td><span class="badge b-gray">${ico[l.action] || '•'} ${U.esc(l.action)}</span></td>
            <td class="small">${U.esc(l.detail)}</td></tr>`).join('')}</tbody></table></div>
        <p class="tiny muted mt8">Setiap aksi penting (login, ubah produk/stok/harga, transisi pesanan, POS, pengelola, pengaturan, integrasi, ekspor) dicatat untuk jejak audit (§32 master prompt).</p>`, 'Log Aktivitas');
    }
  };
})();
