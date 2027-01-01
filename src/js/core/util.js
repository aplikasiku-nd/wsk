/* util.js — helper umum (format, DOM, csv, ikon SVG) */
window.App = window.App || {};
App.util = (function(){
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2, 9));
  const rp = n => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');
  const rpPlain = n => Math.round(n || 0).toLocaleString('id-ID');
  const dt = iso => new Date(iso).toLocaleString('id-ID', {day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'}).replace('.', ':');
  const dtDate = iso => new Date(iso).toLocaleDateString('id-ID', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
  const dtShort = iso => new Date(iso).toLocaleDateString('id-ID', {day:'numeric', month:'short'});
  const dtTime = iso => new Date(iso).toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'});
  const daysAgo = n => new Date(Date.now() - n * 864e5).toISOString();
  const daysAhead = n => new Date(Date.now() + n * 864e5).toISOString();
  const dkey = d => (typeof d === 'string' ? d : d.toISOString()).slice(0, 10);
  const dayLabel = k => new Date(k + 'T00:00:00').toLocaleDateString('id-ID', {weekday:'short'});
  async function sha256(str){
    try{
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2,'0')).join('');
    }catch(e){ /* fallback non-crypto utk konteks non-secure (demo-grade) */
      let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
      for(let i=0;i<str.length;i++){ const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
      h1 = Math.imul(h1 ^ (h1>>>16), 2246822507) ^ Math.imul(h2 ^ (h2>>>13), 3266489909);
      h2 = Math.imul(h2 ^ (h2>>>16), 2246822507) ^ Math.imul(h1 ^ (h1>>>13), 3266489909);
      return ('000' + (h2>>>0).toString(16)).slice(-8) + ('000' + (h1>>>0).toString(16)).slice(-8);
    }
  }
  /* warna: mix hex dengan putih (tint) atau hitam (shade) */
  function mix(hex, hex2, ratio){
    const p = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
    const a = p(hex), b = p(hex2);
    const c = a.map((v,i) => Math.round(v + (b[i]-v)*ratio));
    return '#' + c.map(v => v.toString(16).padStart(2,'0')).join('');
  }
  function downloadFile(name, content, mime='text/plain;charset=utf-8'){
    const blob = new Blob([content], {type: mime});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 400);
  }
  function toCsv(rows){
    const escv = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g,'""') + '"' : s; };
    return rows.map(r => r.map(escv).join(';')).join('\n');
  }
  function debounce(fn, ms=250){ let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
  /* Baca file gambar → data URL terkompresi (canvas, maks dimensi, JPEG).
     GIF/SVG dikembalikan apa adanya (tidak bisa dikompresi lossless di canvas).
     Dipakai: upload gambar produk, logo, QRIS. */
  function readImageFile(file, opts={}){
    const { maxDim = 900, quality = .82, maxSize = 5 * 1024 * 1024 } = opts;
    return new Promise(resolve => {
      if (!file) return resolve({ ok: false, msg: 'Tidak ada file dipilih.' });
      const kind = (file.type || '').replace('image/', '');
      if (!['png', 'jpeg', 'webp', 'gif', 'svg+xml'].includes(kind))
        return resolve({ ok: false, msg: 'Format tidak didukung (PNG/JPG/WebP/GIF/SVG).' });
      if (file.size > maxSize)
        return resolve({ ok: false, msg: 'Ukuran file maksimal ' + Math.round(maxSize / 1024 / 1024) + ' MB.' });
      const r = new FileReader();
      r.onerror = () => resolve({ ok: false, msg: 'Gagal membaca file.' });
      r.onload = () => {
        if (kind === 'gif' || kind === 'svg+xml'){
          if (r.result.length > 400 * 1024) return resolve({ ok: false, msg: 'File GIF/SVG terlalu besar (maks ±400 KB).' });
          return resolve({ ok: true, dataUrl: r.result });
        }
        const img = new Image();
        img.onerror = () => resolve({ ok: false, msg: 'Gambar tidak dapat dibaca.' });
        img.onload = () => {
          try{
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
            const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
            const ctx = cv.getContext('2d');
            ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); /* PNG transparan → latar putih */
            ctx.drawImage(img, 0, 0, w, h);
            let out = cv.toDataURL('image/jpeg', quality);
            if (out.length >= r.result.length && r.result.length < 250 * 1024) out = r.result; /* sudah kecil → pakai asli */
            resolve({ ok: true, dataUrl: out });
          }catch(e){ resolve({ ok: false, msg: 'Gagal memproses gambar.' }); }
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
  /* thumbnail produk: gambar bila ada, jatuh ke emoji — dipakai tabel/list admin */
  const thumb = (p, size) => `<span class="pthumb"${size ? ` style="width:${size}px;height:${size}px"` : ''}>${p && p.imageUrl ? `<img src="${p.imageUrl}" alt="${esc(p.name || '')}">` : esc(p ? p.emoji : '🛒')}</span>`;
  /* ikon KATEGORI: gambar upload bila ada, jatuh ke emoji (v0.9.2) —
     dipakai chip katalog, kartu kategori beranda, dan list admin.
     Ukuran bentuk diatur CSS per konteks (.cico img, .cc img, .pthumb img). */
  const catArt = (c, imgCls='') => (c && c.imageUrl)
    ? `<img class="${imgCls}" src="${c.imageUrl}" alt="${esc(c.name || '')}" loading="lazy">`
    : esc(c ? (c.emoji || '🛒') : '🛒');

  const waLink = (phone, text) => `https://wa.me/${String(phone).replace(/[^0-9]/g,'')}?text=${encodeURIComponent(text)}`;

  /* Ikon SVG (stroke 24px grid) */
  const P = {
    home:'M3 10.5 12 3l9 7.5M5 9.5V21h5v-6h4v6h5V9.5', grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    cart:'M3 4h2l2.6 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 8H6M9 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm8 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
    box:'M21 8 12 3 3 8v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8', user:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    bell:'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
    search:'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm10 2-4.35-4.35', plus:'M12 5v14M5 12h14', minus:'M5 12h14',
    trash:'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6', edit:'M11 4H4v16h16v-7M18.5 1.5l4 4L11 17l-5 1 1-5 11.5-11.5z',
    print:'M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
    dl:'M12 3v12m0 0 4-4m-4 4-4-4M4 19h16', up:'M12 21V9m0 0 4 4M12 9 8 13M4 5h16',
    truck:'M1 6h13v10H1zM14 9h4l3 3v4h-7M5.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm12 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
    store:'M3 9 4 3h16l1 6M3 9v11h18V9M3 9c0 1.5 2 3 4.5 3S12 10.5 12 9c0 1.5 2 3 4.5 3S21 10.5 21 9M9 20v-6h6v6',
    x:'M18 6 6 18M6 6l12 12', check:'M20 6 9 17l-5-5', chl:'M15 18l-6-6 6-6', chr:'M9 6l6 6-6 6',
    logout:'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
    gear:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.6 1.6 0 0 0 .33 1.76l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.6 1.6 0 0 0 15 19.4a1.6 1.6 0 0 0-1 1.47V21a2 2 0 1 1-4 0v-.13A1.6 1.6 0 0 0 8.6 19.4a1.6 1.6 0 0 0-1.76.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.6 1.6 0 0 0 4.6 15a1.6 1.6 0 0 0-1.47-1H3a2 2 0 1 1 0-4h.13A1.6 1.6 0 0 0 4.6 8.6a1.6 1.6 0 0 0-.33-1.76l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.6 1.6 0 0 0 9 4.6 1.6 1.6 0 0 0 10 3.13V3a2 2 0 1 1 4 0v.13a1.6 1.6 0 0 0 1 1.47 1.6 1.6 0 0 0 1.76-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.6 1.6 0 0 0 19.4 9c.1.63.63 1.1 1.27 1.13H21a2 2 0 1 1 0 4h-.13a1.6 1.6 0 0 0-1.47 1z',
    chart:'M3 3v18h18M7 15v3M12 9v9M17 5v13', alert:'M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4m0 4h.01',
    money:'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6', heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.6a5.5 5.5 0 0 0 0-8z',
    refresh:'M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6', file:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zM14 2v6h6M9 13h6M9 17h6',
    flame:'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z',
    coupon:'M20 12l-8-8-1.4 1.4L12 6.8 9.8 4.6 2 12l8 8 8-8zM4 12c2 0 2-2 2-2',
    plug:'M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-6 6 6 6 0 0 1-6-6V8zM12 17v5', users:'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
    phone:'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7a2 2 0 0 1 1.7 2z'
  };
  const icon = (name, cls='') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[name] || P.box}"/></svg>`;
  const waIcon = () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0a12 12 0 0 0-10.3 18.1L0 24l6-1.6A12 12 0 1 0 12 0zm0 2.2a9.8 9.8 0 0 1 0 19.6 9.8 9.8 0 0 1-5-1.4l-.3-.2-3 .8.8-2.9-.2-.3A9.8 9.8 0 0 1 12 2.2zM8.6 6.4c-.2 0-.5 0-.7.3-.2.3-.9.9-.9 2.1s.9 2.4 1 2.6c.1.2 1.8 2.9 4.5 3.9 2.2.9 2.7.7 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.1-.2-.2-.5-.3l-1.7-.8c-.2-.1-.4-.1-.5.1l-.8 1c-.1.1-.3.2-.5.1-.7-.3-1.4-.6-2-1.1a7.7 7.7 0 0 1-1.4-1.7c-.1-.3 0-.4.1-.5l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5L9.9 6.9c-.2-.4-.4-.5-.6-.5h-.7z"/></svg>`;

  return {$, $$, esc, uid, rp, rpPlain, dt, dtDate, dtShort, dtTime, daysAgo, daysAhead, dkey, dayLabel, sha256, mix,
    downloadFile, toCsv, debounce, waLink, icon, waIcon, readImageFile, thumb, catArt};
})();
