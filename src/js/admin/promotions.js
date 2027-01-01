/* admin/promotions.js — kupon/voucher (CRUD: tambah/edit/hapus/aktif-nonaktif)
   + promo produk (flash/badge) */
App.views.adminPromotions = (function(){
  const U = App.util;
  function content(){
    const s = App.db.state;
    const flash = s.products.filter(p => p.isFlash && p.active);
    const promo = s.products.filter(p => p.promoPrice && p.active);
    return `
    <h1 style="font-size:20px;margin-bottom:14px">Promosi</h1>
    <div class="set-tabs">
      <span class="chip active">🎟️ Kupon</span>
      <span class="chip" style="cursor:default">⚡ Flash Sale (${flash.length})</span>
      <span class="chip" style="cursor:default">🏷️ Produk Promo (${promo.length})</span>
    </div>
    <div class="panel">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
        <h3 style="font-size:15px">Kelola Kupon</h3>
        <button class="btn btn-primary btn-sm" onclick="App.adminPromotions.couponForm()">${U.icon('plus')} Kupon Baru</button>
      </div>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>Kode</th><th>Aturan</th><th class="num">Min. Belanja</th><th class="num">Terpakai</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>${s.settings.coupons.map((c, i) => `<tr style="${c.active ? '' : 'opacity:.55'}">
          <td><b>${U.esc(c.code)}</b></td>
          <td class="small">${U.esc(c.note)}</td>
          <td class="num">${U.rp(c.minBuy)}</td>
          <td class="num">${c.used}</td>
          <td>${c.active ? '<span class="badge b-green">Aktif</span>' : '<span class="badge b-gray">Nonaktif</span>'}</td>
          <td><div style="display:flex;gap:5px">
            <button class="btn btn-ghost btn-sm" title="Edit kupon" onclick="App.adminPromotions.couponForm(${i})">${U.icon('edit')}</button>
            <button class="btn btn-ghost btn-sm" title="${c.active ? 'Matikan' : 'Aktifkan'}" onclick="App.adminPromotions.toggleCoupon(${i})">${c.active ? '⏸' : '▶'}</button>
            <button class="btn btn-ghost btn-sm" title="Hapus kupon" onclick="App.adminPromotions.couponDelete(${i})">${U.icon('trash')}</button>
          </div></td>
        </tr>`).join('') || '<tr><td colspan="6" class="center muted small" style="padding:14px">Belum ada kupon.</td></tr>'}</tbody></table></div>
      <p class="tiny muted mt8">Kupon nonaktif tidak bisa dipakai pelanggan di keranjang, tetapi riwayat pemakaian tetap tersimpan.</p>
    </div>

    <div class="panel mt16">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
        <h3 style="font-size:15px">🎁 Paket Serba Harga (menu paketan toko)</h3>
        <button class="btn btn-primary btn-sm" onclick="App.adminPromotions.bundleForm()">${U.icon('plus')} Paket Baru</button>
      </div>
      <p class="tiny muted mb8">Menu paketan untuk pelanggan — mis. <b>“Paket Rp5.000”</b>. <b>Jenis isi paket</b>: <b>Sesuai harga</b> (otomatis — tepat/hingga/rentang), <b>Pilihan manual</b> (pilih sendiri produk macam-macam yang dipaketkan), atau <b>Bayar seikhlasnya</b> (v0.9.3 — pelanggan menentukan sendiri harganya dengan mengetik manual). Tampil di beranda &amp; katalog; di dalam paket, pelanggan masih bisa memilih kategori. Atur, tambah, matikan kapan pun sesuai kondisi.</p>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>Paket</th><th>Jenis Isi</th><th class="num">Produk</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>${bundleList().map((b, i) => {
          const isCustom = b.mode === 'custom' || b.mode === 'pwyw';
          const min = b.minPrice || 0;
          const n = isCustom
            ? s.products.filter(p => p.active !== false && (b.productIds || []).includes(p.id)).length
            : s.products.filter(p => { const pr = p.promoPrice || p.price; return p.active !== false && pr >= min && pr <= b.maxPrice; }).length;
          const modeTxt = b.mode === 'pwyw' ? `<span class="badge b-accent">💝 Seikhlasnya</span>`
            : b.mode === 'custom' ? `<span class="badge b-brand">🧺 Pilihan manual</span>`
            : min === b.maxPrice ? `<span class="badge b-brand">Tepat ${U.rp(b.maxPrice)}</span>`
            : min > 0 ? `<span class="badge b-accent">${U.rp(min)} – ${U.rp(b.maxPrice)}</span>`
            : `<span class="badge b-gray">Hingga ${U.rp(b.maxPrice)}</span>`;
          return `<tr style="${b.active ? '' : 'opacity:.55'}">
          <td><span style="font-size:20px">${b.emoji}</span> <b>${U.esc(b.label)}</b></td>
          <td>${modeTxt}</td>
          <td class="num">${n}${isCustom ? '<br><span class="tiny muted">kurasi</span>' : ''}</td>
          <td>${b.active ? '<span class="badge b-green">Tampil</span>' : '<span class="badge b-gray">Disembunyikan</span>'}</td>
          <td><div style="display:flex;gap:5px">
            <button class="btn btn-ghost btn-sm" title="Edit paket" onclick="App.adminPromotions.bundleForm(${i})">${U.icon('edit')}</button>
            <button class="btn btn-ghost btn-sm" title="${b.active ? 'Sembunyikan' : 'Tampilkan'}" onclick="App.adminPromotions.bundleToggle(${i})">${b.active ? '⏸' : '▶'}</button>
            <button class="btn btn-ghost btn-sm" title="Hapus paket" onclick="App.adminPromotions.bundleDelete(${i})">${U.icon('trash')}</button>
          </div></td></tr>`;
        }).join('') || '<tr><td colspan="5" class="center muted small" style="padding:14px">Belum ada paket — tambah mis. “Paket Rp5.000”.</td></tr>'}
        </tbody></table></div>
    </div>
    <div class="panel mt16">
      <h3 style="font-size:15px;margin-bottom:10px">Produk Flash Sale &amp; Promo Aktif</h3>
      ${flash.concat(promo.filter(p => !p.isFlash)).slice(0, 10).map(p => `
        <div class="low-item"><span class="li-art cgrad-${parseInt(p.categoryId.slice(1), 10) || 0}">${p.imageUrl ? `<img src="${p.imageUrl}" alt="">` : p.emoji}</span>
          <span style="flex:1">${U.esc(p.name)}</span>
          ${p.promoPrice ? `<span class="badge b-red">${U.rp(p.price)} → <b>${U.rp(p.promoPrice)}</b></span>` : ''}
          ${p.isFlash ? '<span class="badge b-accent">⚡ Flash</span>' : ''}
          <a class="btn btn-ghost btn-sm" href="#/admin/produk">Atur →</a></div>`).join('') || '<p class="muted small">Belum ada promo aktif.</p>'}
      <p class="tiny muted mt8">Flash sale berakhir besok pukul 23.59. Banner/landing page & email marketing: pengembangan berikutnya.</p>
    </div>`;
  }
  function toggleCoupon(i){
    const c = App.db.state.settings.coupons[i];
    c.active = !c.active;
    App.auth.audit('coupon_toggle', `Kupon ${c.code} → ${c.active ? 'aktif' : 'nonaktif'}`);
    App.db.save();
    App.router.render();
  }
  /* ---------- form kupon (tambah & edit) ---------- */
  function couponForm(i){
    const s = App.db.state;
    const c = (i !== undefined && i !== null && i !== '') ? s.settings.coupons[i] : null;
    App.ui.open(c ? 'Edit Kupon — ' + U.esc(c.code) : 'Kupon Baru', `
      <div class="frow">
        <div class="field"><label>Kode <span class="req">*</span></label>
          <input class="input" id="cp-code" value="${c ? U.esc(c.code) : ''}" placeholder="PROMO20" style="text-transform:uppercase" maxlength="12"></div>
        <div class="field"><label>Tipe diskon</label><select class="input" id="cp-type">
          <option value="percent" ${c && c.type === 'percent' ? 'selected' : ''}>Persen (%)</option>
          <option value="flat" ${c && c.type === 'flat' ? 'selected' : ''}>Nominal (Rp)</option>
          <option value="shipping" ${c && c.type === 'shipping' ? 'selected' : ''}>Gratis Ongkir</option></select></div>
      </div>
      <div class="frow3">
        <div class="field"><label>Nilai <span class="req">*</span></label><input class="input" type="number" id="cp-value" min="1" value="${c ? c.value : ''}" placeholder="10"></div>
        <div class="field"><label>Maks diskon (Rp)</label><input class="input" type="number" id="cp-max" min="0" value="${c ? c.max : ''}" placeholder="20000"></div>
        <div class="field"><label>Min. belanja (Rp)</label><input class="input" type="number" id="cp-min" min="0" value="${c ? c.minBuy : ''}" placeholder="50000"></div>
      </div>
      <label class="check"><input type="checkbox" id="cp-active" ${!c || c.active ? 'checked' : ''}> Kupon aktif (bisa dipakai pelanggan)</label>
      <p class="tiny muted mt8">Aturan ringkas otomatis ditampilkan pada baris kupon &amp; di halaman keranjang pelanggan.</p>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminPromotions.couponSave(${c ? i : 'null'})">${c ? 'Simpan' : '+ Tambah Kupon'}</button>`);
  }
  function couponSave(i){
    const s = App.db.state;
    const code = document.getElementById('cp-code').value.trim().toUpperCase();
    const type = document.getElementById('cp-type').value;
    const value = parseInt(document.getElementById('cp-value').value, 10) || 0;
    const max = parseInt(document.getElementById('cp-max').value, 10) || 0;
    const min = parseInt(document.getElementById('cp-min').value, 10) || 0;
    const active = document.getElementById('cp-active').checked;
    if (!/^[A-Z0-9]{4,12}$/.test(code)) return App.ui.toast('Kode kupon 4–12 karakter huruf/angka.', 'err');
    if (s.settings.coupons.some((c, idx) => c.code === code && idx !== i)) return App.ui.toast('Kode sudah dipakai.', 'err');
    if (type === 'percent' && (!value || value <= 0 || value > 90)) return App.ui.toast('Persen harus 1–90.', 'err');
    if (type === 'flat' && (!value || value < 500 || value > 10000000)) return App.ui.toast('Nominal potongan harus Rp500 – Rp10.000.000.', 'err');
    const note = type === 'shipping'
      ? `Gratis ongkir${min ? ', min. belanja ' + U.rp(min) : ''}`
      : type === 'flat'
      ? `Potongan ${U.rp(value)}${min ? ', min. belanja ' + U.rp(min) : ''}`
      : `Diskon ${value}% (maks ${U.rp(max)})${min ? ', min. ' + U.rp(min) : ''}`;
    if (i !== null && i !== undefined && i !== ''){
      const c = s.settings.coupons[i];
      Object.assign(c, { code, type, value, max: type === 'percent' ? max : 0, minBuy: min, note, active });
      App.auth.audit('coupon_update', `Kupon diperbarui: ${code} — ${note}`);
    } else {
      s.settings.coupons.push({ code, type, value, max: type === 'percent' ? max : 0, minBuy: min, active, used: 0, note });
      App.auth.audit('coupon_create', `Kupon baru: ${code}`);
    }
    App.db.save();
    App.ui.close();
    App.ui.toast('Kupon disimpan 🎟️');
    App.router.render();
  }
  async function couponDelete(i){
    const s = App.db.state;
    const c = s.settings.coupons[i];
    const ok = await App.ui.confirm({ title: 'Hapus kupon?', danger: true,
      message: `Hapus kupon <b>${U.esc(c.code)}</b>?${c.used ? `<br><br>Sudah terpakai <b>${c.used}×</b> — riwayat pesanan lama tidak terpengaruh.` : ''}`,
      okLabel: 'Ya, hapus' });
    if (!ok) return;
    s.settings.coupons.splice(i, 1);
    App.auth.audit('coupon_delete', `Kupon dihapus: ${c.code}`);
    App.db.save();
    App.ui.toast('Kupon dihapus.', 'warn');
    App.router.render();
  }

  /* ---------- Paket Serba Harga (menu paketan, v0.9.0; pilihan manual v0.9.2) ---------- */
  function bundleList(){ return App.db.state.settings.priceBundles || (App.db.state.settings.priceBundles = []); }
  let bundlePickQ = '';          /* kata pencarian di pemilih produk */
  let bundlePickSel = new Set(); /* id produk terpilih (mode pilihan manual) */
  function bundleForm(i){
    const b = (i !== undefined && i !== null && i !== '') ? bundleList()[i] : null;
    const kind = b ? (b.mode === 'custom' || b.mode === 'pwyw' ? b.mode : 'auto') : 'auto';
    const minP = b ? (b.minPrice || 0) : 0;
    const mode = !b || !minP ? 'lte' : (minP === b.maxPrice ? 'eq' : 'range');
    bundlePickQ = '';
    bundlePickSel = new Set(b && Array.isArray(b.productIds) ? b.productIds : []);
    App.ui.open(b ? 'Edit Paket — ' + U.esc(b.label) : 'Paket Serba Harga Baru', `
      <div class="frow">
        <div class="field"><label>Nama paket <span class="req">*</span></label>
          <input class="input" id="bd-label" value="${b ? U.esc(b.label) : ''}" placeholder="mis. Paket Rp5.000"></div>
        <div class="field"><label>Emoji</label>
          <div class="emoji-pick-row">
            <input class="input" id="bd-emoji" value="${b ? U.esc(b.emoji) : '🎁'}" maxlength="4">
            <button type="button" class="btn btn-outline" onclick="App.ui.emojiPicker('bd-emoji')">😊 Pilih</button>
          </div></div>
      </div>
      <div class="field"><label>Jenis isi paket <span class="req">*</span></label>
        <select class="input" id="bd-kind" onchange="App.adminPromotions.bundleKindChange()">
          <option value="auto" ${kind === 'auto' ? 'selected' : ''}>Sesuai harga — otomatis (tepat / hingga / rentang)</option>
          <option value="custom" ${kind === 'custom' ? 'selected' : ''}>Pilihan manual — kurasi sendiri isi paket (harga bebas)</option>
          <option value="pwyw" ${kind === 'pwyw' ? 'selected' : ''}>Bayar seikhlasnya — pelanggan menentukan harga sendiri (ketik manual)</option>
        </select></div>
      <div id="bd-price-wrap" style="${kind !== 'auto' ? 'display:none' : ''}">
        <div class="field"><label>Mode harga produk dalam paket <span class="req">*</span></label>
          <select class="input" id="bd-mode" onchange="App.adminPromotions.bundleModeChange()">
            <option value="eq" ${mode === 'eq' ? 'selected' : ''}>Tepat — hanya harga PAS (mis. serba 5 ribu: semua Rp5.000)</option>
            <option value="lte" ${mode === 'lte' ? 'selected' : ''}>Hingga — semua produk di bawah batas (≤)</option>
            <option value="range" ${mode === 'range' ? 'selected' : ''}>Rentang khusus (isi batas bawah)</option>
          </select></div>
        <div class="frow">
          <div class="field"><label>Harga bawah (Rp) ${mode === 'lte' ? '(tidak dipakai)' : '<span class="req">*</span>'}</label>
            <input class="input" type="number" id="bd-min" min="0" step="500" value="${minP || ''}" placeholder="${mode === 'eq' ? '= otomatis sama dgn atas' : 'mis. 4000'}" ${mode === 'lte' ? 'disabled' : ''}></div>
          <div class="field"><label>Harga atas / batas (Rp) <span class="req">*</span></label>
            <input class="input" type="number" id="bd-max" min="100" step="500" value="${b ? b.maxPrice : ''}" placeholder="mis. 5000"></div>
        </div>
      </div>
      <div id="bd-items-wrap" style="${kind !== 'auto' ? '' : 'display:none'}">
        <div class="field"><label>Produk dalam paket <span class="req">*</span> — <span id="bd-pick-count" class="tiny"></span></label>
          <input class="input" id="bd-pick-q" placeholder="Cari nama produk… (ketik untuk menyaring)" value="" oninput="App.adminPromotions.bundlePickSearch(this.value)"></div>
        <div class="bd-pick-list" id="bd-pick-list">${bundlePickerHtml()}</div>
        <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-ghost btn-sm" onclick="App.adminPromotions.bundlePickAll()">☑ Pilih semua yang tampil</button>
          <button type="button" class="btn btn-ghost btn-sm" onclick="App.adminPromotions.bundlePickNone()">☐ Kosongkan pilihan</button>
        </div>
      </div>
      <div class="hint" id="bd-hint">${kindHint(kind)}</div>
      <label class="check mt8"><input type="checkbox" id="bd-active" ${!b || b.active ? 'checked' : ''}> Tampilkan paket di toko (beranda &amp; katalog)</label>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminPromotions.bundleSave(${b ? i : 'null'})">${b ? 'Simpan' : '+ Tambah Paket'}</button>`);
    bundlePickCount();
  }
  function kindHint(kind){
    if (kind === 'pwyw')
      return 'Mode <b>Bayar seikhlasnya</b>: centang produk yang ikut paket — harga tertera tetap ditampilkan sebagai <b>referensi</b>, tetapi pelanggan yang menentukan sendiri harganya (mengetik manual saat memesan; boleh lebih/kurang, bahkan 0 = gratis). Harga bebas, sesuai keikhlasan pembeli.';
    if (kind === 'custom')
      return 'Mode <b>Pilihan manual</b>: centang produk macam-macam yang mau dipaketkan — boleh beda-beda harga, sesuai isi paket yang kamu rancang. Produk yang dinonaktifkan otomatis disembunyikan dari pelanggan; produk SOLD OUT tetap tampil namun tidak bisa dipesan.';
    return 'Contoh “serba 5 ribu”: mode <b>Tepat</b> dengan harga atas 5000 → hanya produk Rp5.000 yang tampil (harga di bawahnya tidak ikut). Di dalam paket, pelanggan tetap bisa memilih kategori.';
  }
  /* daftar produk untuk dipilih — produk aktif; PLUS produk nonaktif yang sudah
     terpilih (agar tetap terlihat & bisa dilepas centangnya) */
  function bundlePickerHtml(){
    const s = App.db.state;
    const q = bundlePickQ.toLowerCase();
    const match = p => !q || p.name.toLowerCase().includes(q);
    const actives = s.products.filter(p => p.active && match(p));
    const inactiveSel = s.products.filter(p => !p.active && bundlePickSel.has(p.id) && match(p));
    const items = actives.concat(inactiveSel);
    return items.length ? items.map(p => `<label class="bd-pick-item${bundlePickSel.has(p.id) ? ' on' : ''}" data-pid="${p.id}" style="${p.active ? '' : 'opacity:.55'}">
      <input type="checkbox" ${bundlePickSel.has(p.id) ? 'checked' : ''} onchange="App.adminPromotions.bundlePickToggle('${p.id}', this.checked)">
      ${U.thumb(p)}<span class="bpi-name">${U.esc(p.name)}</span>
      ${p.active ? '' : '<span class="badge b-gray" style="flex:none">nonaktif</span>'}
      <span class="bpi-price">${U.rp(p.promoPrice || p.price)}</span></label>`).join('')
      : '<p class="tiny muted" style="padding:10px">Tidak ada produk yang cocok.</p>';
  }
  function bundlePickCount(){
    const el = document.getElementById('bd-pick-count');
    if (el) el.innerHTML = `<b>${bundlePickSel.size}</b> produk dipilih`;
  }
  function bundleKindChange(){
    const kind = document.getElementById('bd-kind').value;
    document.getElementById('bd-price-wrap').style.display = kind === 'auto' ? '' : 'none';
    document.getElementById('bd-items-wrap').style.display = kind === 'auto' ? 'none' : '';
    const hint = document.getElementById('bd-hint');
    if (hint) hint.innerHTML = kindHint(kind);
  }
  function bundlePickSearch(q){
    bundlePickQ = q || '';
    document.getElementById('bd-pick-list').innerHTML = bundlePickerHtml();
  }
  function bundlePickToggle(pid, checked){
    if (checked) bundlePickSel.add(pid); else bundlePickSel.delete(pid);
    const row = document.querySelector(`.bd-pick-item[data-pid="${pid}"]`);
    if (row) row.classList.toggle('on', checked);
    bundlePickCount();
  }
  function bundlePickAll(){
    const s = App.db.state;
    const q = bundlePickQ.toLowerCase();
    s.products.filter(p => p.active && (!q || p.name.toLowerCase().includes(q))).forEach(p => bundlePickSel.add(p.id));
    document.getElementById('bd-pick-list').innerHTML = bundlePickerHtml();
    bundlePickCount();
  }
  function bundlePickNone(){
    bundlePickSel.clear();
    document.getElementById('bd-pick-list').innerHTML = bundlePickerHtml();
    bundlePickCount();
  }
  function bundleModeChange(){
    const mode = document.getElementById('bd-mode').value;
    const minEl = document.getElementById('bd-min');
    const maxEl = document.getElementById('bd-max');
    minEl.disabled = (mode === 'lte');
    if (mode === 'eq'){ minEl.value = maxEl.value || ''; minEl.placeholder = '= otomatis sama dgn atas'; }
    else if (mode === 'lte'){ minEl.value = ''; minEl.placeholder = 'tidak dipakai'; }
    else { minEl.placeholder = 'mis. 4000'; }
  }
  function bundleSave(i){
    const list = bundleList();
    const s = App.db.state;
    const label = document.getElementById('bd-label').value.trim();
    const emoji = document.getElementById('bd-emoji').value.trim() || '🎁';
    const active = document.getElementById('bd-active').checked;
    const kind = document.getElementById('bd-kind').value;
    if (label.length < 3) return App.ui.toast('Nama paket minimal 3 karakter.', 'err');
    const data = { label, emoji, mode: kind, active };
    if (kind === 'custom' || kind === 'pwyw'){
      /* isi paket pilihan manual (v0.9.2) / bayar seikhlasnya (v0.9.3): produk dikurasi,
         harga bebas — mode pwyw: pelanggan bahkan menentukan harga sendiri */
      const productIds = s.products.filter(p => bundlePickSel.has(p.id)).map(p => p.id);
      if (!productIds.length) return App.ui.toast('Pilih minimal 1 produk untuk isi paket (centang di daftar).', 'err');
      data.productIds = productIds;
      const kindTxt = kind === 'pwyw' ? 'bayar seikhlasnya' : 'pilihan manual';
      if (i !== null && i !== undefined && i !== ''){
        const old = list[i];
        data.minPrice = old.minPrice || 0; data.maxPrice = old.maxPrice || 0;   /* simpan utk bila dikembalikan ke mode harga */
        Object.assign(old, data);
        App.auth.audit('bundle_update', `Paket "${label}" (${kindTxt}, ${productIds.length} produk) diperbarui`);
      } else {
        list.push(Object.assign({ id: U.uid(), minPrice: 0, maxPrice: 0 }, data));
        App.auth.audit('bundle_create', `Paket baru "${label}" (${kindTxt}, ${productIds.length} produk)`);
      }
    } else {
      const maxPrice = parseInt(document.getElementById('bd-max').value, 10);
      const mode = document.getElementById('bd-mode').value;
      let minPrice = 0;
      if (mode === 'eq') minPrice = maxPrice;
      else if (mode === 'range') minPrice = parseInt(document.getElementById('bd-min').value, 10) || 0;
      if (!maxPrice || maxPrice < 100) return App.ui.toast('Batas harga atas minimal Rp100.', 'err');
      if (mode === 'range' && (!minPrice || minPrice < 100)) return App.ui.toast('Mode rentang: isi harga bawah (minimal Rp100).', 'err');
      if (minPrice > maxPrice) return App.ui.toast('Harga bawah tidak boleh melebihi harga atas.', 'err');
      data.minPrice = minPrice; data.maxPrice = maxPrice;
      if (i !== null && i !== undefined && i !== ''){
        const old = list[i];
        data.productIds = Array.isArray(old.productIds) ? old.productIds : [];   /* simpan utk bila dikembalikan ke mode pilihan */
        Object.assign(old, data);
        App.auth.audit('bundle_update', `Paket "${label}" (${minPrice ? U.rp(minPrice) + '–' : '≤ '}${U.rp(maxPrice)}) diperbarui`);
      } else {
        list.push(Object.assign({ id: U.uid(), productIds: [] }, data));
        App.auth.audit('bundle_create', `Paket baru "${label}" (${minPrice ? U.rp(minPrice) + '–' : '≤ '}${U.rp(maxPrice)})`);
      }
    }
    App.db.save();
    App.ui.close();
    App.ui.toast('Paket disimpan 🎁');
    App.router.render();
  }
  function bundleToggle(i){
    const b = bundleList()[i];
    b.active = !b.active;
    App.auth.audit('bundle_toggle', `Paket "${b.label}" → ${b.active ? 'tampil' : 'disembunyikan'}`);
    App.db.save();
    App.ui.toast(b.active ? 'Paket ditampilkan di toko.' : 'Paket disembunyikan.', b.active ? 'ok' : 'warn');
    App.router.render();
  }
  async function bundleDelete(i){
    const b = bundleList()[i];
    const ok = await App.ui.confirm({ title: 'Hapus paket?', danger: true,
      message: `Hapus paket <b>${U.esc(b.label)}</b>? Tautan paket di beranda/katalog akan hilang — produk tidak terpengaruh.`, okLabel: 'Ya, hapus' });
    if (!ok) return;
    bundleList().splice(i, 1);
    App.auth.audit('bundle_delete', `Paket dihapus: ${b.label}`);
    App.db.save();
    App.ui.toast('Paket dihapus.', 'warn');
    App.router.render();
  }
  return {
    render(){ return App.admin.layout.shell(content(), 'Promosi'); },
    after(){}, toggleCoupon, couponForm, couponSave, couponDelete,
    bundleForm, bundleSave, bundleModeChange, bundleToggle, bundleDelete,
    bundleKindChange, bundlePickSearch, bundlePickToggle, bundlePickAll, bundlePickNone
  };
})();
App.adminPromotions = App.views.adminPromotions;
