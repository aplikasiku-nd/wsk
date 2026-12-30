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
    const note = type === 'shipping'
      ? `Gratis ongkir${min ? ', min. belanja ' + U.rp(min) : ''}`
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
  return {
    render(){ return App.admin.layout.shell(content(), 'Promosi'); },
    after(){}, toggleCoupon, couponForm, couponSave, couponDelete
  };
})();
App.adminPromotions = App.views.adminPromotions;
