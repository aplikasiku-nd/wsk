/* qr.js — generator kode QR mandiri (ISO/IEC 18004, byte mode, ECC level L,
   versi 1–6, mask tetap 0). Tanpa dependensi — diverifikasi silang terhadap
   pustaka referensi python-qrcode + decode cv2 (tests/qr-verify.py).
   Dipakai untuk kode QRIS pembayaran. */
App.qr = (function(){
  /* kapasitas data codewords, jumlah blok, EC per blok (ECC L, v1–6) */
  /* tabel diverifikasi terhadap python-qrcode rs_blocks (ECC L, v1–6) */
  const CAP = { 1: 19, 2: 34, 3: 55, 4: 80, 5: 108, 6: 136 };
  const NBLK = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 2 };
  const ECPB = { 1: 7, 2: 10, 3: 15, 4: 20, 5: 26, 6: 18 };
  const DBLK = { 6: 68 };                       /* data per blok (v6 saja) */
  const ALGN = { 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34] };

  /* ---- GF(256), polinomial primitif 0x11D ---- */
  const EXP = new Array(256), LOG = new Array(256);
  (function(){ let x = 1;
    for (let i = 0; i < 255; i++){ EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11D; }
    for (let i = 255; i < 256; i++) EXP[i] = EXP[i - 255];
  })();
  const gmul = (a, b) => (a && b) ? EXP[(LOG[a] + LOG[b]) % 255] : 0;

  /* polinomial generator RS (low→high), deg = jumlah EC */
  function rsGenPoly(deg){
    let g = [1];
    for (let i = 0; i < deg; i++){
      const a = EXP[i];
      const n = new Array(g.length + 1).fill(0);
      for (let k = 0; k < g.length; k++){ n[k] ^= gmul(a, g[k]); n[k + 1] ^= g[k]; }
      g = n;
    }
    return g; /* panjang deg+1; g[deg]=1 (koef. x^deg) */
  }
  /* sisa pembagian ( Reed–Solomon ) — data high→low, keluar deg byte EC */
  function rsEc(data, deg){
    const g = rsGenPoly(deg);                       /* low→high */
    const genH = g.slice().reverse();               /* high→low, genH[0]=1 */
    const work = data.concat(new Array(deg).fill(0));
    for (let i = 0; i < data.length; i++){
      const f = work[i];
      if (f === 0) continue;
      for (let j = 0; j < genH.length; j++) work[i + j] ^= gmul(genH[j], f);
    }
    return work.slice(data.length);
  }

  /* ---- pilih versi terkecil yang muat ---- */
  function pickVersion(nBytes){
    for (let v = 1; v <= 6; v++) if (CAP[v] >= nBytes + 2) return v; /* +2: mode+count */
    throw new Error('Payload QR terlalu panjang (maks ±134 byte)');
  }

  /* ---- bitstream byte-mode + padding ---- */
  function dataCodewords(bytes, ver){
    const cap = CAP[ver];
    const bits = [];
    const push = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    push(0b0100, 4);                /* mode: byte */
    push(bytes.length, 8);           /* char count (v1–9) */
    for (const b of bytes) push(b, 8);
    const rem = cap * 8 - bits.length;
    for (let i = 0; i < Math.min(4, rem); i++) bits.push(0);   /* terminator */
    while (bits.length % 8) bits.push(0);
    const out = [];
    for (let i = 0; i < bits.length; i += 8){
      let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      out.push(b);
    }
    /* pad 0xEC / 0x11 bergantian hingga kapasitas */
    let p = true;
    while (out.length < cap){ out.push(p ? 0xEC : 0x11); p = !p; }
    return out;
  }

  /* ---- matriks ---- */
  function make(text){
    const enc = new TextEncoder ? new TextEncoder().encode(text) : utf8(text);
    const ver = pickVersion(enc.length);
    const size = ver * 4 + 17;
    const dataCw = dataCodewords(enc, ver);

    /* blok + interleave */
    let final = [];
    if (NBLK[ver] === 1){ final = dataCw.concat(rsEc(dataCw, ECPB[ver])); }
    else {
      const per = DBLK[ver];
      const blocks = [];
      for (let b = 0; b < NBLK[ver]; b++){
        const d = dataCw.slice(b * per, (b + 1) * per);
        blocks.push({ d, ec: rsEc(d, ECPB[ver]) });
      }
      for (let i = 0; i < per; i++) for (const bl of blocks) final.push(bl.d[i]);
      for (let i = 0; i < ECPB[ver]; i++) for (const bl of blocks) final.push(bl.ec[i]);
    }

    /* kanvas + penanda fungsi */
    const M = [], FN = [];
    for (let y = 0; y < size; y++){ M.push(new Array(size).fill(false)); FN.push(new Array(size).fill(false)); }
    const set = (x, y, v) => { M[y][x] = !!v; FN[y][x] = true; };

    const finder = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++){
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        set(x, y, dist !== 2 && dist !== 4);
      }
    };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);

    for (let i = 8; i < size - 8; i++){ set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }

    const aligns = ALGN[ver] ? ALGN[ver] : [];
    for (const cy of aligns) for (const cx of aligns){
      if (cx === 6 && cy === 6) continue;
      if (cx === 6 && cy === size - 7) continue;
      if (cx === size - 7 && cy === 6) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)
        set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }

    /* format info (ECC L + mask 0) — dua salinan + modul gelap */
    const fmt = formatBits(0);
    drawFormat(set, size, fmt);
    set(8, size - 8, true);

    /* penempatan data zig-zag */
    const bitAt = i => (final[i >> 3] >> (7 - (i & 7))) & 1;
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2){
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++){
        for (let j = 0; j < 2; j++){
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!FN[y][x] && i < final.length * 8){ M[y][x] = !!bitAt(i); i++; }
        }
      }
    }

    /* masking (mask 0) pada modul data */
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++)
      if (!FN[y][x] && ((x + y) % 2 === 0)) M[y][x] = !M[y][x];

    return { version: ver, size, modules: M };
  }

  function formatBits(mask){
    const data = (1 << 3) | mask;                  /* ECC L = 0b01 */
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  }
  const bit = (v, i) => ((v >>> i) & 1) !== 0;
  /* Layout mengikuti spesifikasi (diverifikasi terhadap python-qrcode):
     salinan vertikal di kolom 8 (rows 0–5, 7, 8, size-7…size-1) dan
     salinan horizontal di baris 8 (cols size-1…size-8, 7, 5…0). */
  function drawFormat(set, size, fmt){
    for (let i = 0; i <= 5; i++) set(8, i, bit(fmt, i));              /* col 8, rows 0..5 */
    set(8, 7, bit(fmt, 6));                                            /* col 8, row 7 */
    set(8, 8, bit(fmt, 7));                                            /* col 8, row 8 */
    for (let i = 8; i <= 14; i++) set(8, size - 15 + i, bit(fmt, i)); /* col 8, rows size-7..size-1 */
    for (let i = 0; i <= 7; i++) set(size - 1 - i, 8, bit(fmt, i));  /* row 8, cols size-1..size-8 */
    set(7, 8, bit(fmt, 8));                                            /* col 7, row 8 */
    for (let i = 9; i <= 14; i++) set(14 - i, 8, bit(fmt, i));        /* row 8, cols 5..0 */
  }

  /* ---- render ke canvas / SVG ---- */
  function toCanvas(canvas, text, scale = 8, border = 4){
    const q = make(text);
    const s = (q.size + border * 2) * scale;
    canvas.width = s; canvas.height = s;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#000';
    for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++)
      if (q.modules[y][x]) ctx.fillRect((x + border) * scale, (y + border) * scale, scale, scale);
    return q;
  }
  function toSvg(text, scale = 6, border = 4){
    const q = make(text);
    const s = (q.size + border * 2) * scale;
    let r = '';
    for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++)
      if (q.modules[y][x]) r += `M${(x + border) * scale},${(y + border) * scale}h${scale}v${scale}h-${scale}z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><rect width="${s}" height="${s}" fill="#fff"/><path d="${r}" fill="#000"/></svg>`;
  }
  function utf8(s){
    const out = [];
    for (const ch of unescape(encodeURIComponent(s))) out.push(ch.charCodeAt(0));
    return out;
  }
  return { make, toCanvas, toSvg };
})();

/* ---------- payload QRIS (EMV-style + CRC16-CCITT) ---------- */
App.qris = (function(){
  const tlv = (id, v) => id + String(v.length).padStart(2, '0') + v;
  function crc16(s){
    let crc = 0xFFFF;
    for (let i = 0; i < s.length; i++){
      crc ^= s.charCodeAt(i) << 8;
      for (let b = 0; b < 8; b++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }
  /* payload QRIS statis-demo: identitas toko + jumlah + ID transaksi.
     CATATAN JUJUR: tanpa NMID/akun merchant nyata, pemindaian menampilkan
     data pembayaran; penyelesaian otomatis oleh e-wallet memerlukan akun
     merchant QRIS yang dibuat Owner (lihat docs/08-deployment). */
  function payload({ storeName, city, amount, txid }){
    const cityU = (city || 'ID').split(',')[0].trim().slice(0, 15).toUpperCase() || 'JAKARTA';
    let s = '000201'                              /* QRIS + statis */
      + tlv('52', '5411')                         /* MCC toko bahan makanan */
      + tlv('53', '360')                          /* mata uang IDR */
      + tlv('54', String(Math.round(amount)))     /* jumlah */
      + tlv('58', 'ID')
      + tlv('59', (storeName || 'TOKO').slice(0, 25))
      + tlv('60', cityU)
      + tlv('62', tlv('05', String(txid).slice(0, 20)));
    return s + '6304' + crc16(s + '6304');
  }
  return { payload, crc16 };
})();
