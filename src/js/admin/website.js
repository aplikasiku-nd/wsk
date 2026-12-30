/* admin/website.js — Manajemen Website (mini-CMS): hero beranda, fitur unggulan,
   pengumuman, tentang, SEO. Konten tersimpan di settings.website dan langsung
   tampil di storefront (lihat storefront/home.js & chrome.js). */
App.views.adminWebsite = (function(){
  const U = App.util;
  let tab = 'hero';

  function W(){ return App.db.state.settings.website || {}; }

  function heroPreview(){
    const g = id => { const el = document.getElementById(id); return el ? el.value : ''; };
    const w = W();
    const st = App.db.state.settings;
    const title = g('wh-title'), sub = g('wh-sub'), cta = g('wh-cta'), cta2 = g('wh-cta2'), badge = g('wh-badge'), deco1 = g('wh-deco1');
    return `<div class="bpv">
      <div class="bpv-hero" style="background:linear-gradient(120deg,${st.primaryColor},#111);position:relative;overflow:hidden">
        <span style="position:absolute;right:-4px;top:-14px;font-size:54px;opacity:.16">${U.esc(deco1 || w.deco1 || '🥕')}</span>
        <div class="bph-name" style="font-size:14px;line-height:1.3">${U.esc(title || w.heroTitle)}</div>
        <div class="bph-tag" style="font-size:11px">${U.esc(sub || w.heroSubtitle)}</div>
        <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
          <span style="background:var(--accent);color:#3d2e00;font-size:11px;font-weight:700;padding:4px 10px;border-radius:99px">${U.esc(cta || w.heroCta)}</span>
          ${(cta2 || w.heroCta2) ? `<span style="background:rgba(255,255,255,.16);font-size:11px;padding:4px 10px;border-radius:99px">${U.esc(cta2 || w.heroCta2)}</span>` : ''}
        </div>
        <div style="margin-top:8px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25);font-size:10.5px;padding:3px 8px;border-radius:99px;width:fit-content">🚚 ${U.esc(badge || ('Gratis ongkir belanja ' + U.rp(st.delivery.freeOngkirMin)))}</div>
      </div>
    </div>`;
  }

  function heroTab(){
    const w = W();
    return `
    <div class="set-grid">
      <div class="panel">
        <h3 style="font-size:15px;margin-bottom:12px">Hero Beranda</h3>
        <div class="field"><label>Judul besar</label><input class="input" id="wh-title" value="${U.esc(w.heroTitle || '')}"></div>
        <div class="field"><label>Sub-judul</label><textarea class="input" id="wh-sub">${U.esc(w.heroSubtitle || '')}</textarea></div>
        <div class="frow">
          <div class="field"><label>Teks tombol utama</label><input class="input" id="wh-cta" value="${U.esc(w.heroCta || '')}"></div>
          <div class="field"><label>Link tombol utama</label><input class="input" id="wh-link" value="${U.esc(w.heroCtaLink || '#/katalog')}"></div>
        </div>
        <div class="frow">
          <div class="field"><label>Teks tombol kedua</label><input class="input" id="wh-cta2" value="${U.esc(w.heroCta2 || '')}"></div>
          <div class="field"><label>Link tombol kedua</label><input class="input" id="wh-link2" value="${U.esc(w.heroCta2Link || '#/katalog')}"></div>
        </div>
        <div class="frow3">
          <div class="field"><label>Teks lencana (kosong = otomatis gratis ongkir)</label><input class="input" id="wh-badge" value="${U.esc(w.heroBadge || '')}"></div>
          <div class="field"><label>Hiasan emoji 1</label><input class="input" id="wh-deco1" value="${U.esc(w.deco1 || '')}" maxlength="4"></div>
          <div class="field"><label>Hiasan emoji 2</label><input class="input" id="wh-deco2" value="${U.esc(w.deco2 || '')}" maxlength="4"></div>
        </div>
        <button class="btn btn-primary" onclick="App.adminWebsite.saveHero()">💾 Simpan Hero</button>
      </div>
      <div class="brand-preview"><h3 style="font-size:15px;margin-bottom:10px">Live Preview</h3>
        <div id="wprev">${heroPreview()}</div>
        <p class="tiny muted mt8">Tampilan hero beranda akan berubah setelah disimpan.</p>
      </div>
    </div>`;
  }

  function featRow(f = { emoji: '', title: '', desc: '' }){
    return `<div class="feat-row">
      <input class="input fe" value="${U.esc(f.emoji)}" maxlength="4" placeholder="🥬" aria-label="Emoji">
      <input class="input ft" value="${U.esc(f.title)}" placeholder="Judul fitur">
      <input class="input fdsc" value="${U.esc(f.desc)}" placeholder="Deskripsi singkat">
      <button class="btn btn-ghost btn-sm" title="Hapus baris" onclick="this.parentElement.remove()">🗑</button>
    </div>`;
  }
  function featuresTab(){
    const w = W();
    return `
    <div class="panel">
      <h3 style="font-size:15px;margin-bottom:4px">Fitur Unggulan Beranda</h3>
      <p class="tiny muted mb8">Kartu keunggulan yang tampil di bagian bawah beranda toko.</p>
      <div id="feat-list">${(w.features || []).map(f => featRow(f)).join('')}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">
        <button class="btn btn-outline btn-sm" onclick="App.adminWebsite.addFeatRow()">+ Tambah Baris</button>
        <button class="btn btn-primary btn-sm" onclick="App.adminWebsite.saveFeatures()">💾 Simpan Fitur</button>
      </div>
    </div>`;
  }
  function addFeatRow(){
    const el = document.getElementById('feat-list');
    el.insertAdjacentHTML('beforeend', featRow());
  }
  function saveFeatures(){
    const rows = [...document.querySelectorAll('#feat-list .feat-row')];
    const feats = rows.map(r => ({
      emoji: r.querySelector('.fe').value.trim() || '🛒',
      title: r.querySelector('.ft').value.trim(),
      desc: r.querySelector('.fdsc').value.trim()
    })).filter(f => f.title.length > 1);
    if (!feats.length) return App.ui.toast('Minimal satu baris fitur dengan judul terisi.', 'err');
    if (feats.length > 8) return App.ui.toast('Maksimal 8 baris fitur.', 'err');
    W2().features = feats;
    App.auth.audit('website_update', `Fitur beranda: ${feats.length} kartu`);
    App.db.save();
    App.ui.toast('Fitur beranda disimpan ✅');
    App.router.render();
  }
  function W2(){ const s = App.db.state.settings; s.website = s.website || {}; return s.website; }

  function announceTab(){
    const w = W();
    return `
    <div class="panel">
      <h3 style="font-size:15px;margin-bottom:4px">Pengumuman (banner atas toko)</h3>
      <p class="tiny muted mb8">Strip pengumuman tampil di seluruh halaman toko pelanggan.</p>
      <div class="field"><label>Teks pengumuman</label>
        <input class="input" id="an-text" value="${U.esc(w.announcement || '')}" placeholder="mis: Promo hari ini…"></div>
      <div class="flag-row">
        <div class="fi"><div class="fn">Tampilkan pengumuman</div><div class="fd">Nonaktif = strip disembunyikan</div></div>
        <label class="switch"><input type="checkbox" id="an-active" ${w.announcementActive ? 'checked' : ''}><span class="track"></span></label>
      </div>
      <button class="btn btn-primary" onclick="App.adminWebsite.saveAnnounce()">💾 Simpan Pengumuman</button>
    </div>`;
  }
  function saveAnnounce(){
    const w = W2();
    w.announcement = document.getElementById('an-text').value.trim();
    w.announcementActive = document.getElementById('an-active').checked;
    App.auth.audit('website_update', `Pengumuman ${w.announcementActive ? 'aktif' : 'nonaktif'}: "${w.announcement.slice(0, 40)}"`);
    App.db.save();
    App.ui.toast('Pengumuman disimpan ✅');
    App.router.render();
  }

  function aboutTab(){
    const w = W();
    return `
    <div class="panel">
      <h3 style="font-size:15px;margin-bottom:4px">Tentang &amp; SEO</h3>
      <div class="field"><label>Teks "Tentang Toko" (beranda)</label>
        <textarea class="input" id="ab-text" style="min-height:96px">${U.esc(w.about || '')}</textarea></div>
      <div class="field"><label>Meta description (SEO)</label>
        <textarea class="input" id="ab-meta" maxlength="160" placeholder="Maks. 160 karakter">${U.esc(w.metaDescription || '')}</textarea>
        <div class="hint">Tampil pada tag meta halaman — penting untuk mesin pencari.</div></div>
      <button class="btn btn-primary" onclick="App.adminWebsite.saveAbout()">💾 Simpan Tentang &amp; SEO</button>
    </div>`;
  }
  function saveAbout(){
    const w = W2();
    w.about = document.getElementById('ab-text').value.trim();
    w.metaDescription = document.getElementById('ab-meta').value.trim();
    App.auth.audit('website_update', 'Tentang & SEO diperbarui');
    App.db.save();
    App.brands.apply();
    App.ui.toast('Tentang & SEO disimpan ✅');
    App.router.render();
  }

  function saveHero(){
    const w = W2();
    const g = id => document.getElementById(id).value;
    if (g('wh-title').trim().length < 8) return App.ui.toast('Judul hero minimal 8 karakter.', 'err');
    w.heroTitle = g('wh-title').trim();
    w.heroSubtitle = g('wh-sub').trim();
    w.heroCta = g('wh-cta').trim();
    w.heroCtaLink = g('wh-link').trim() || '#/katalog';
    w.heroCta2 = g('wh-cta2').trim();
    w.heroCta2Link = g('wh-link2').trim() || '#/katalog';
    w.heroBadge = g('wh-badge').trim() || null;
    w.deco1 = g('wh-deco1').trim() || '🥕';
    w.deco2 = g('wh-deco2').trim() || '🍅';
    App.auth.audit('website_update', `Hero beranda: "${w.heroTitle.slice(0, 40)}"`);
    App.db.save();
    App.ui.toast('Hero beranda disimpan ✅');
    App.router.render();
  }

  function content(){
    return `
    <h1 style="font-size:20px;margin-bottom:14px">Manajemen Website</h1>
    <div class="set-tabs">
      <button class="chip ${tab === 'hero' ? 'active' : ''}" onclick="App.adminWebsite.setTab('hero')">🏠 Hero Beranda</button>
      <button class="chip ${tab === 'fitur' ? 'active' : ''}" onclick="App.adminWebsite.setTab('fitur')">✨ Fitur Unggulan</button>
      <button class="chip ${tab === 'umum' ? 'active' : ''}" onclick="App.adminWebsite.setTab('umum')">📣 Pengumuman</button>
      <button class="chip ${tab === 'tentang' ? 'active' : ''}" onclick="App.adminWebsite.setTab('tentang')">ℹ️ Tentang &amp; SEO</button>
    </div>
    ${tab === 'hero' ? heroTab() : tab === 'fitur' ? featuresTab() : tab === 'umum' ? announceTab() : aboutTab()}`;
  }

  return {
    render(){ return App.admin.layout.shell(content(), 'Manajemen Website'); },
    after(){
      if (tab === 'hero'){
        ['wh-title', 'wh-sub', 'wh-cta', 'wh-cta2', 'wh-badge', 'wh-deco1', 'wh-deco2'].forEach(id => {
          const el = document.getElementById(id);
          el && el.addEventListener('input', () => { document.getElementById('wprev').innerHTML = heroPreview(); });
        });
      }
    },
    setTab(t){ tab = t; App.router.render(); },
    saveHero, addFeatRow, saveFeatures, saveAnnounce, saveAbout
  };
})();
App.adminWebsite = App.views.adminWebsite;
