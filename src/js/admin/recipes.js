/* admin/recipes.js — Menu Hari Ini & Resep Masak (v0.10.0; bahan sesuai video v0.11.1)
   Owner mengelola resep: judul, emoji, deskripsi, video (URL YouTube — cukup
   tempel), porsi, waktu, langkah, dan BAHAN PERSIS VIDEO:
   - tulis sebutan bahan di video (label, mis. "terasi bakar ½ sdt")
   - hubungkan ke produk toko (productId + qty) → harga & stok nyambung,
     sekali klik "Beli Semua Bahan" oleh pelanggan
   - bahan yang belum dijual di toko → cukup tulis namanya, tandai
     "belum dijual di toko" → tampil berlabel "belum tersedia" (v0.11.1).
   Resep aktif otomatis ikut rotasi "Menu Hari Ini" di beranda (deterministik
   per hari, prioritas bahan tersedia). */
App.views.adminResep = (function(){
  const U = App.util;
  let ing = [];          /* bahan pada form aktif: [{productId, qty, label?} | {name, note?}] */

  function content(){
    const s = App.db.state;
    const recs = s.recipes || [];
    const todays = App.recipes.ofTheDay();
    return `
    <h1 style="font-size:20px;margin-bottom:6px">Menu &amp; Resep 🍳</h1>
    <p class="small muted" style="margin-bottom:14px">Resep masakan dengan bahan <b>persis seperti di video</b> — bahan yang dijual toko terhubung stok &amp; harga (tombol Beli Bahan), bahan yang belum dijual cukup ditulis namanya dan otomatis tampil berlabel <span class="badge b-amber">belum tersedia</span>. Resep tampil di beranda sebagai <b>Menu Hari Ini</b> (bergilir otomatis setiap hari) + halaman <a href="#/resep"><b>Resep Masak</b></a> + strip <b>Video Masak Lainnya</b>. Video cukup tempel URL YouTube (tampilan otomatis).</p>
    <div class="tbl-tools">
      <span class="small muted">${recs.filter(r => r.active !== false).length} resep aktif dari ${recs.length} · unggulan hari ini: <b>${todays ? U.esc(todays.title) : '—'}</b></span>
      <span class="spacer"></span>
      <button class="btn btn-primary" onclick="App.adminResep.form()">+ Tambah Resep</button>
    </div>
    <div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>Resep</th><th>Video</th><th>Bahan</th><th>Perkiraan bahan</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>
      ${recs.map(r => {
        const y = App.recipes.ytId(r.videoUrl);
        const its = App.recipes.itemsOf(r);
        const linked = its.filter(it => it.productId && it.p);
        const nBelum = its.length - linked.length;
        const nAvail = App.recipes.availOf(r);
        const price = App.recipes.priceOf(r);
        const ready = App.recipes.isReady(r);
        return `<tr ${r.active === false ? 'style="opacity:.55"' : ''}>
          <td><b>${U.esc(r.emoji || '🍳')} ${U.esc(r.title)}</b><br><span class="tiny muted">⏱ ${r.timeMinutes || '—'} mnt · 🍽 ${r.servings || '—'} porsi${todays && todays.id === r.id && r.active !== false ? ' · <b style="color:var(--accent)">⭐ Menu Hari Ini</b>' : ''}</span></td>
          <td>${y ? `<a href="${U.esc(r.videoUrl)}" target="_blank" rel="noopener"><img src="${App.recipes.ytThumb(y)}" alt="video" style="width:64px;height:40px;object-fit:cover;border-radius:6px;border:1px solid var(--line)" onerror="this.replaceWith(document.createTextNode('🎬'))"></a>`
                   : r.videoUrl ? '<span class="badge b-gray">🔗 eksternal</span>' : '<span class="tiny muted">—</span>'}</td>
          <td class="small">${its.length} bahan — ${nAvail}/${linked.length} tersedia di toko
            ${!ready && linked.length ? '<br><span class="tiny" style="color:var(--warn)">⚠ ada bahan toko yang habis</span>' : ''}
            ${nBelum ? `<br><span class="tiny muted">ℹ️ ${nBelum} belum dijual di toko (tampil "belum tersedia")</span>` : ''}</td>
          <td class="num">${price ? U.rp(price) : '—'}</td>
          <td>${r.active === false ? '<span class="badge b-gray">Nonaktif</span>' : '<span class="badge b-green">Aktif</span>'}</td>
          <td><div style="display:flex;gap:5px">
            <button class="btn btn-ghost btn-sm" title="Edit" onclick="App.adminResep.form('${r.id}')">${U.icon('edit')}</button>
            <button class="btn btn-ghost btn-sm" title="${r.active === false ? 'Aktifkan' : 'Nonaktifkan'}" onclick="App.adminResep.toggle('${r.id}')">${r.active === false ? '▶' : '⏸'}</button>
            <button class="btn btn-ghost btn-sm" title="Hapus" onclick="App.adminResep.del('${r.id}')">${U.icon('trash')}</button>
          </div></td>
        </tr>`;
      }).join('') || '<tr><td colspan="6" class="center muted" style="padding:24px">Belum ada resep — tambahkan resep pertama Anda.</td></tr>'}
      </tbody></table></div>
    <p class="tiny muted mt8">Rotasi Menu Hari Ini bergilir deterministik setiap hari (berganti tiap pagi) dan otomatis memprioritaskan resep yang semua bahannya tersedia. Bahan "belum tersedia" tidak mengganggu rotasi — pelanggan tetap bisa membeli bahan yang dijual toko.</p>`;
  }

  /* ---------- form tambah/edit (modal) ---------- */
  function form(id){
    const r = id ? App.recipes.byId(id) : null;
    ing = r ? (r.items || []).map(it => ({ ...it })) : [];
    const prods = App.db.state.products;
    App.ui.open(r ? 'Edit Resep — ' + U.esc(r.title) : 'Resep Baru', `
      <div class="frow">
        <div class="field" style="flex:0 0 110px"><label>Emoji</label>
          <div class="emoji-pick-row">
            <input class="input" id="rc-emoji" value="${U.esc(r ? r.emoji || '🍳' : '🍳')}" style="text-align:center;font-size:19px" maxlength="8">
            <button type="button" class="btn btn-outline" onclick="App.ui.emojiPicker('rc-emoji')">😊</button>
          </div></div>
        <div class="field"><label>Judul resep <span class="req">*</span></label>
          <input class="input" id="rc-title" value="${U.esc(r ? r.title : '')}" placeholder="mis. Tumis Kangkung Terasi"></div>
      </div>
      <div class="field"><label>URL Video YouTube (opsional — tempel saja tautannya)</label>
        <input class="input" id="rc-video" value="${U.esc(r ? r.videoUrl || '' : '')}" placeholder="https://www.youtube.com/watch?v=… atau https://youtu.be/… / shorts" oninput="App.adminResep.videoPreview()">
        <div class="hint" id="rc-video-hint">Video TIDAK di-upload — cukup tempel URL dari YouTube (watch / youtu.be / shorts). Akan tampil otomatis di halaman resep.</div>
        <div id="rc-video-prev" class="mt8" style="margin-top:8px"></div>
      </div>
      <div class="field"><label>Deskripsi singkat</label>
        <input class="input" id="rc-desc" value="${U.esc(r ? r.description || '' : '')}" placeholder="1 kalimat menggugah selera" maxlength="140"></div>
      <div class="frow">
        <div class="field"><label>Porsi</label><input class="input" type="number" id="rc-serv" min="1" value="${r ? r.servings || 2 : 2}"></div>
        <div class="field"><label>Waktu masak (menit)</label><input class="input" type="number" id="rc-time" min="1" value="${r ? r.timeMinutes || 15 : 15}"></div>
      </div>
      <div class="field"><label>Langkah masak sesuai video (satu langkah per baris)</label>
        <textarea class="input" id="rc-steps" rows="5" placeholder="Rebus air sampai mendidih.&#10;Masukkan bumbu...">${U.esc(r ? (r.steps || []).join('\n') : '')}</textarea></div>
      <div class="field"><label>Bahan persis video <span class="req">*</span> — yang dijual toko terhubung stok &amp; harga; sisanya tampil <span class="badge b-amber">belum tersedia</span></label>
        <div class="coupon-row">
          <input class="input" id="rc-ing-name" style="flex:1.4;text-transform:none" placeholder="Sebutan bahan di video, mis. terasi bakar ½ sdt (kosongkan bila sama dengan nama produk)">
          <select class="input" id="rc-ing-prod" style="flex:1.6">
            <option value="">🧺 — belum dijual di toko (tampil "belum tersedia") —</option>
            ${prods.map(p => `<option value="${p.id}">${U.esc(p.emoji)} ${U.esc(p.name)} — ${U.rp(p.promoPrice || p.price)}/${U.esc(p.unit)}${p.active ? '' : ' (nonaktif)'}</option>`).join('')}
          </select>
          <input class="input" type="number" id="rc-ing-qty" min="1" value="1" style="width:76px" title="Jumlah">
          <button class="btn btn-outline" type="button" onclick="App.adminResep.addIng()">+ Bahan</button>
        </div>
        <div class="hint">Tulis bahan satu per satu persis daftar di video. Pilih produk toko bila bahannya dijual (nama boleh beda — pelanggan melihat keduanya); pilih "belum dijual di toko" bila tidak ada.</div>
        <div id="rc-ing-rows" class="mt8" style="margin-top:8px"></div>
      </div>`,
      `<button class="btn btn-ghost" onclick="App.ui.close()">Batal</button>
       <button class="btn btn-primary" onclick="App.adminResep.save('${id || ''}')">💾 Simpan Resep</button>`, true);
    renderIngs();
    videoPreview();
  }

  function videoPreview(){
    const url = (document.getElementById('rc-video').value || '').trim();
    const y = App.recipes.ytId(url);
    const hint = document.getElementById('rc-video-hint');
    const prev = document.getElementById('rc-video-prev');
    if (!url){ hint.textContent = 'Video TIDAK di-upload — cukup tempel URL dari YouTube (watch / youtu.be / shorts). Akan tampil otomatis di halaman resep.'; prev.innerHTML = ''; return; }
    if (y){
      hint.innerHTML = '✅ Tautan YouTube dikenali — tampilan video otomatis di halaman resep & strip Video Masak Lainnya.';
      prev.innerHTML = `<img src="${App.recipes.ytThumb(y)}" alt="" style="width:150px;border-radius:8px;border:1px solid var(--line)" onerror="this.style.display='none'">`;
    } else {
      hint.innerHTML = '🔗 Bukan YouTube — disimpan sebagai tombol "Tonton Video (tautan eksternal)" di halaman resep.';
      prev.innerHTML = '';
    }
  }

  function addIng(){
    const pid = document.getElementById('rc-ing-prod').value;
    const name = (document.getElementById('rc-ing-name').value || '').trim();
    const qty = Math.max(1, parseInt(document.getElementById('rc-ing-qty').value, 10) || 1);
    if (pid){
      const cur = ing.find(x => x.productId === pid);
      if (cur){ cur.qty += qty; if (name) cur.label = name; }
      else ing.push({ productId: pid, qty, label: name || null });
    } else {
      if (!name) return App.ui.toast('Tulis dulu nama bahannya (persis di video).', 'err');
      if (ing.some(x => !x.productId && (x.name || '').toLowerCase() === name.toLowerCase())) return App.ui.toast('Bahan itu sudah ada di daftar.', 'warn');
      ing.push({ name, note: null });
    }
    document.getElementById('rc-ing-name').value = '';
    renderIngs();
  }
  /* operasi per baris (index-based: baris terhubung & lepas campur) */
  function ingQty(i, d){
    const it = ing[i];
    if (!it || !it.productId) return;
    it.qty = Math.max(1, it.qty + d);
    renderIngs();
  }
  function ingDel(i){ ing.splice(i, 1); renderIngs(); }
  function renderIngs(){
    const el = document.getElementById('rc-ing-rows');
    if (!el) return;
    el.innerHTML = ing.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Bahan di video</th><th>Produk toko</th><th class="num">Qty</th><th class="num">Perkiraan</th><th></th></tr></thead><tbody>
      ${ing.map((it, i) => {
        if (it.productId){
          const p = App.db.state.products.find(x => x.id === it.productId);
          if (!p) return `<tr style="opacity:.55"><td colspan="4" class="tiny">❓ produk sudah dihapus — hapus baris ini</td>
            <td><button class="btn btn-ghost btn-sm" onclick="App.adminResep.ingDel(${i})">${U.icon('trash')}</button></td></tr>`;
          return `<tr>
            <td><input class="input input-sm" style="min-width:170px" value="${U.esc(it.label || '')}" placeholder="${U.esc(p.name)}" title="Sebutan bahan di video (kosong = nama produk)" oninput="App.adminResep._lbl(${i}, this.value)"></td>
            <td class="small">${p.emoji} ${U.esc(p.name)} <span class="tiny muted">${U.esc(p.unit)}</span></td>
            <td class="num"><div class="qty-step" style="display:inline-flex">
              <button onclick="App.adminResep.ingQty(${i},-1)">−</button><span class="qv">${it.qty}</span><button onclick="App.adminResep.ingQty(${i},1)">+</button></div></td>
            <td class="num">${U.rp((p.promoPrice || p.price) * it.qty)}</td>
            <td><button class="btn btn-ghost btn-sm" onclick="App.adminResep.ingDel(${i})">${U.icon('trash')}</button></td></tr>`;
        }
        return `<tr style="background:var(--warn-soft)">
          <td><input class="input input-sm" style="min-width:170px" value="${U.esc(it.name || '')}" title="Nama bahan di video" oninput="App.adminResep._nm(${i}, this.value)"></td>
          <td class="small"><span class="badge b-amber">belum tersedia</span><br><input class="input input-sm" style="min-width:150px;margin-top:4px" value="${U.esc(it.note || '')}" placeholder="keterangan, mis. bumbu dapur umum" title="Keterangan kecil untuk pelanggan" oninput="App.adminResep._nt(${i}, this.value)"></td>
          <td class="num tiny muted">—</td>
          <td class="num tiny muted">—</td>
          <td><button class="btn btn-ghost btn-sm" onclick="App.adminResep.ingDel(${i})">${U.icon('trash')}</button></td></tr>`;
      }).join('')}</tbody></table></div>` : '<div class="tiny muted">Belum ada bahan — tulis bahan dari video, pilih produknya (atau "belum dijual"), lalu tekan "+ Bahan".</div>';
  }
  /* buffer ketikan input label/nama/note → simpan saat render ulang */
  function _lbl(i, v){ ing[i] && (ing[i].label = v || null); }
  function _nm(i, v){ ing[i] && (ing[i].name = v || ''); }
  function _nt(i, v){ ing[i] && (ing[i].note = v || null); }

  function save(id){
    const s = App.db.state;
    const title = document.getElementById('rc-title').value.trim();
    if (title.length < 3) return App.ui.toast('Judul resep minimal 3 karakter.', 'err');
    const nLinked = ing.filter(it => it.productId).length;
    if (!ing.length) return App.ui.toast('Tambahkan minimal 1 bahan dari video.', 'err');
    if (!nLinked) return App.ui.toast('Hubungkan minimal 1 bahan ke produk toko (agar bisa dibeli pelanggan) — bahan lain boleh "belum dijual".', 'err');
    for (const it of ing){
      if (it.productId && !s.products.some(p => p.id === it.productId)) return App.ui.toast('Ada bahan yang produknya tidak ditemukan.', 'err');
      if (!it.productId && !(it.name || '').trim()) return App.ui.toast('Ada bahan video yang belum diberi nama.', 'err');
    }
    const steps = document.getElementById('rc-steps').value.split('\n').map(x => x.trim()).filter(Boolean);
    const rec = {
      id: id || U.uid(),
      emoji: document.getElementById('rc-emoji').value.trim() || '🍳',
      title,
      description: document.getElementById('rc-desc').value.trim(),
      videoUrl: document.getElementById('rc-video').value.trim() || null,
      servings: Math.max(1, parseInt(document.getElementById('rc-serv').value, 10) || 2),
      timeMinutes: Math.max(1, parseInt(document.getElementById('rc-time').value, 10) || 15),
      steps,
      items: ing.map(it => it.productId
        ? { productId: it.productId, qty: Math.max(1, it.qty), label: (it.label || '').trim() || null }
        : { name: (it.name || '').trim(), note: (it.note || '').trim() || null }),
      active: true,
      createdAt: new Date().toISOString()
    };
    if (id){
      const i = s.recipes.findIndex(x => x.id === id);
      const old = s.recipes[i];
      rec.active = old.active !== false;
      rec.createdAt = old.createdAt;
      s.recipes[i] = rec;
      App.auth.audit('recipe_update', `Resep diperbarui: ${rec.title} (${rec.items.length} bahan)`);
    } else {
      s.recipes.push(rec);
      App.auth.audit('recipe_create', `Resep baru: ${rec.title} (${rec.items.length} bahan)`);
    }
    App.db.save();
    App.ui.close();
    App.ui.toast('Resep tersimpan 🍳');
    App.router.render();
  }

  function toggle(id){
    const r = App.recipes.byId(id);
    if (!r) return;
    r.active = r.active === false ? true : false;
    App.auth.audit(r.active ? 'recipe_activate' : 'recipe_deactivate', `Resep ${r.active ? 'diaktifkan' : 'dinonaktifkan'}: ${r.title}`);
    App.db.save();
    App.ui.toast(r.active ? 'Resep aktif — ikut rotasi Menu Hari Ini.' : 'Resep nonaktif — tidak tampil di toko.', 'warn');
    App.router.render();
  }
  async function del(id){
    const r = App.recipes.byId(id);
    if (!r) return;
    const ok = await App.ui.confirm({ title: 'Hapus resep?', danger: true,
      message: `Resep <b>${U.esc(r.title)}</b> akan dihapus permanen dari daftar.`, okLabel: 'Ya, hapus' });
    if (!ok) return;
    App.db.state.recipes = App.db.state.recipes.filter(x => x.id !== id);
    App.auth.audit('recipe_delete', `Resep dihapus: ${r.title}`);
    App.db.save();
    App.ui.toast('Resep dihapus.', 'warn');
    App.router.render();
  }

  return {
    render(){ return App.admin.layout.shell(content(), 'Menu & Resep'); },
    after(){},
    form, save, toggle, del, addIng, ingQty, ingDel, videoPreview,
    _lbl, _nm, _nt
  };
})();
App.adminResep = App.views.adminResep;
