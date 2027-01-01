/* config.js — konstanta aplikasi & default branding (Dynamic Branding) */
App.cfg = {
  APP_CODE: 'AND-MKT-001',
  VERSION: 'v0.9.8-alpha.1',
  STATUS: 'DRAFT',
  STORE_KEY: 'and_mkt_001_state_v1',

  /* ============================================================
     ☁️ CLOUD STOREFRONT (v0.9.7) — KRENSIAL TERTANAM DI APLIKASI.
     Isi TIGA nilai di bawah agar SEMUA pengunjung (termasuk mode
     samar/incognito & browser baru) otomatis melihat data toko
     Anda yang sama dan pesanannya sampai ke akun Owner/Admin.

     Ambil nilainya dari Supabase (http://supabase.com/dashboard):
       url     → Project Settings → API → Project URL
                 (contoh: https://abcd1234.supabase.co)
       anonKey → Project Settings → API Keys → Publishable key
                 (sb_publishable_…) atau anon key lama (eyJhbGci…).
                 INI MEMANG PUBLIK BY DESIGN — yang menjaga data
                 adalah RLS. JANGAN PERNAH menaruh sb_secret_… /
                 service_role key di sini!
       code    → Kode toko dari aplikasi: login sebagai Owner →
                 Admin → Pengaturan → Sinkronisasi → "Salin Kode"
                 (contoh: WSK-ABCDE-FGHIJ-KLMNO). Kode ini harus
                 SAMA dengan yang dipakai di perangkat Owner.

     Panduan lengkap: docs/17-deploy-cloud.md
     Jika ketiganya kosong → aplikasi berjalan seperti v0.9.6
     (data lokal per-browser, pairing manual). */
  CLOUD: {
    url: 'https://elnfanovowptcnclbosm.supabase.co',        // 'https://namaprojek-anda.supabase.co'
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVsbmZhbm92b3dwdGNuY2xib3NtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg2MzYzMDksImV4cCI6MjExNDIxMjMwOX0.fpBO-CWIIySrF_QpS-TBnA3397G9E2ShSzmJP1Dr5Mk',    // 'sb_publishable_…' atau 'eyJhbGciOi…'
    code: 'WSK-2NGKZ-SFV3A-PDPJ7'        // 'WSK-XXXXX-XXXXX-XXXXX'
  },

  /* Identitas PENGEMBANG — permanen, tidak berubah saat rebrand merek (§3) */
  DEVELOPER: {
    name: 'Aplikasiku.ND',
    website: 'aplikasikund.com',
    url: 'https://aplikasikund.com',
    framework: 'ND-SDF v1.0.0 & MPU-AND v1.0.0',
    copyright: '© 2026 Aplikasiku.ND'
  },

  /* Paket langganan belanja default (§17 master prompt) */
  DEFAULT_PACKAGES: [
    { id: 'pk1', name: 'Paket Sayur Mingguan', emoji: '🥬', frequency: 'mingguan', price: 59000,
      description: 'Campuran sayur segar pilihan untuk masak sepekan (harga paket hemat).',
      items: [{ productId: 'p1', qty: 2 }, { productId: 'p4', qty: 1 }, { productId: 'p6', qty: 1 }, { productId: 'p11', qty: 1 }, { productId: 'p15', qty: 2 }],
      active: true },
    { id: 'pk2', name: 'Paket Buah Keluarga', emoji: '🍎', frequency: 'mingguan', price: 79000,
      description: 'Buah keluarga: pisang, apel, jeruk — pas untuk sepekan.',
      items: [{ productId: 'p20', qty: 2 }, { productId: 'p21', qty: 1 }, { productId: 'p22', qty: 1 }],
      active: true },
    { id: 'pk3', name: 'Paket Dapur Harian', emoji: '🍳', frequency: 'harian', price: 29000,
      description: 'Bumbu & sayuran harian: tomat, daun bawang, bayam, kangkung.',
      items: [{ productId: 'p6', qty: 1 }, { productId: 'p18', qty: 2 }, { productId: 'p1', qty: 2 }, { productId: 'p2', qty: 2 }],
      active: true }
  ],

  /* Tukar poin loyalti (F-12): rate poin → kupon */
  LOYALTY_REDEEM: [
    { points: 20, label: 'Kupon Rp10.000', value: 10000 },
    { points: 50, label: 'Kupon Rp25.000', value: 25000 },
    { points: 100, label: 'Kupon Rp60.000', value: 60000 }
  ],

  /* Paket Serba Harga (v0.9.0) — "menu paketan" toko: klik → tampil produk
     sesuai MODE isi paket:
     - mode 'auto' (rentang harga, minPrice..maxPrice):
         minPrice = maxPrice → "serba tepat" (mis. serba 5 ribu);
         minPrice kosong/0  → "hingga" (semua di bawah batas);
         minPrice < maxPrice → rentang khusus.
     - mode 'custom' (v0.9.2): isi paket dipilih MANUAL oleh Owner
       (productIds) — produk macam-macam, boleh beda harga, sesuai
       yang dipaketkan (kurasi), tidak terikat batas harga.
     - mode 'pwyw' (v0.9.3, "Paket Bayar Seikhlasnya"): isi paket juga
       dikurasi Owner (productIds), tetapi PELANGGAN yang menentukan
       harganya — ketik manual berapa pun (harga tertera hanya referensi;
       0 = gratis). Item keranjang menyimpan customPrice per baris.
     Owner dapat menambah/mengubah/menghapus di menu Promosi. */
  DEFAULT_PRICE_BUNDLES: [
    { id: 'pb1', label: 'Paket Rp5.000',  emoji: '🎁', mode: 'auto', productIds: [], minPrice: 5000,  maxPrice: 5000,  active: true },
    { id: 'pb2', label: 'Paket Rp10.000', emoji: '🛍️', mode: 'auto', productIds: [], minPrice: 0,     maxPrice: 10000, active: true },
    { id: 'pb3', label: 'Paket Rp25.000', emoji: '💰', mode: 'auto', productIds: [], minPrice: 0,     maxPrice: 25000, active: true },
    { id: 'pb4', label: 'Paket Seikhlasnya', emoji: '💝', mode: 'pwyw', productIds: ['p2', 'p19', 'p50', 'p52'], minPrice: 0, maxPrice: 0, active: true }
  ],

  /* Default branding — "Warung Sayur Kita" HANYALAH seed, dapat diganti di
     Pengaturan > Branding tanpa mengubah kode (lihat docs/06-branding). */
  DEFAULT_BRAND: {
    appName: 'Warung Sayur Kita',
    storeName: 'Warung Sayur Kita',
    companyName: 'CV Segar Nusantara (contoh)',
    tagline: 'Segar setiap hari, dari kebun ke meja Anda',
    logoEmoji: '🥬',
    logoUrl: null,                 /* logo gambar (data URL) — null = pakai emoji */
    themeMode: 'system',           /* 'light' | 'dark' | 'system' */
    primaryColor: '#2E7D32',
    secondaryColor: '#81C784',
    accentColor: '#FFB300',
    whatsapp: '6281234567890',
    email: 'hello@warungsayurkita.id',
    address: 'Jl. Pasar Segar No. 12, Kec. Sukamaju, Jakarta Selatan',
    website: 'https://warungsayurkita.id',
    social: { instagram: '@warungsayurkita', facebook: 'warungsayurkita' },
    invoicePrefix: 'WSK',
    terms: 'Produk segar yang telah diterima dalam kondisi baik tidak dapat dikembalikan. Komplain maksimal 2×24 jam sejak barang diterima.',
    refundPolicy: 'Pengembalian dana diproses 1–3 hari kerja setelah komplain diverifikasi.'
  },

  /* Business Configuration Engine — feature flags & kebijakan */
  DEFAULT_BIZ: {
    features: {
      multiVendor: true,       // Multi Vendor Mode AKTIF (§14) — portal mitra, komisi, settlement
      guestCheckout: true,
      codPayment: true,
      transferPayment: true,
      qrisPayment: true,
      flashSale: true,
      wishlist: true,
      loyalty: true,
      posModule: false        // modul kasir: roadmap Phase 3
    },
    delivery: {
      flatFee: 15000,
      freeOngkirMin: 100000,
      minOrder: 0,
      cutoffNote: 'Pesan sebelum pukul 15.00 WIB, dikirim hari yang sama.',
      slots: ['07.00–10.00', '10.00–13.00', '13.00–16.00', '16.00–19.00']
    },
    bankAccounts: [
      { bank: 'BCA', no: '1234567890', name: 'CV Segar Nusantara' },
      { bank: 'BRI', no: '0987654321', name: 'CV Segar Nusantara' }
    ]
  },
  DEFAULT_COUPONS: [
    { code: 'SEGAR10',  type: 'percent',  value: 10, max: 20000, minBuy: 50000, active: true, used: 0, note: 'Diskon 10% (maks Rp20.000), min. belanja Rp50.000' },
    { code: 'ONGKIR0',  type: 'shipping', value: 100, max: 0,    minBuy: 30000, active: true, used: 0, note: 'Gratis ongkir, min. belanja Rp30.000' },
    { code: 'BARU15',   type: 'percent',  value: 15, max: 15000, minBuy: 25000, active: true, used: 0, note: 'Diskon 15% (maks Rp15.000), min. belanja Rp25.000' }
  ],

  /* Default konten website — dapat diganti via Manajemen Website (admin/website.js) */
  DEFAULT_WEBSITE: {
    heroTitle: 'Belanja sayur & kebutuhan dapur, fresh sampai rumah 🥬',
    heroSubtitle: 'Segar setiap hari, dari kebun ke meja Anda',
    heroCta: '🛒 Mulai Belanja',
    heroCtaLink: '#/katalog',
    heroCta2: 'Lihat Sayuran Segar',
    heroCta2Link: '#/katalog?cat=c1',
    heroBadge: null,           /* null = otomatis "Gratis ongkir belanja Rp…" */
    deco1: '🥕', deco2: '🍅',
    announcement: 'Promo hari ini: pakai kupon SEGAR10 untuk diskon 10% (min. belanja Rp50.000)!',
    announcementActive: true,
    features: [
      { emoji: '🥬', title: 'Segar Tiap Hari', desc: 'Panen pagi, kirim hari yang sama' },
      { emoji: '🚚', title: 'Pengiriman Cepat', desc: '4 slot pengiriman per hari' },
      { emoji: '💵', title: 'COD & Transfer', desc: 'Bayar saat barang tiba atau transfer' },
      { emoji: '💚', title: 'Garansi Segar', desc: 'Komplain 2×24 jam, uang kembali' }
    ],
    about: 'Warung Sayur Kita adalah toko online sayur, buah, dan kebutuhan dapur yang bekerja sama dengan petani dan supplier lokal untuk mengantar hasil segar ke rumah Anda setiap hari.',
    metaDescription: 'Marketplace sayur, buah, sembako, dan kebutuhan harian. Segar setiap hari, dari kebun ke meja Anda. COD, transfer, gratis ongkir.'
  },

  /* Alur status pesanan — transisi tervalidasi (§11 master prompt) */
  ORDER_STATUS: {
    menunggu_pembayaran: { label: 'Menunggu Pembayaran', ico: '⏳', next: ['dibayar', 'dibatalkan'], kind: 'wait' },
    menunggu_konfirmasi: { label: 'Menunggu Konfirmasi', ico: '🕐', next: ['diproses', 'dibatalkan'], kind: 'wait' },
    dibayar:            { label: 'Pembayaran Diterima', ico: '💳', next: ['diproses'], kind: 'paid' },
    diproses:           { label: 'Sedang Diproses',     ico: '🧺', next: ['dikemas'], kind: 'run' },
    dikemas:            { label: 'Sedang Dikemas',      ico: '📦', next: ['dikirim'], kind: 'run' },
    dikirim:            { label: 'Dalam Pengiriman',    ico: '🛵', next: ['diterima'], kind: 'run' },
    diterima:           { label: 'Pesanan Diterima',    ico: '🤝', next: ['selesai'], kind: 'run' },
    selesai:            { label: 'Selesai',             ico: '✅', next: [], kind: 'done' },
    dibatalkan:         { label: 'Dibatalkan',          ico: '✖️', next: [], kind: 'bad' }
  },
  /* urutan visual timeline */
  TRACK_ORDER: ['menunggu_pembayaran', 'menunggu_konfirmasi', 'dibayar', 'diproses', 'dikemas', 'dikirim', 'diterima', 'selesai'],

  /* Label status menyesuaikan metode pengiriman: pesanan "Ambil di Toko"
     (pickup) tidak melalui kurir — "Dalam Pengiriman" tampil sebagai
     "Siap Diambil di Toko", dst. Alur transisi state machine TETAP SAMA. */
  ORDER_STATUS_PICKUP: {
    dikemas:  { label: 'Sedang Disiapkan',      ico: '📦' },
    dikirim:  { label: 'Siap Diambil di Toko', ico: '🏬' },
    diterima: { label: 'Sudah Diambil',         ico: '🤝' }
  },
  /* helper tampilan status per pesanan: App.cfg.statusView(deliveryMethod, status) */
  statusView(deliveryMethod, status){
    const base = this.ORDER_STATUS[status] || { label: status, ico: '•', kind: 'run', next: [] };
    const ov = deliveryMethod === 'pickup' ? this.ORDER_STATUS_PICKUP[status] : null;
    return ov ? Object.assign({}, base, { label: ov.label, ico: ov.ico }) : base;
  },

  UNITS: ['ikat','kg','buah','butir','liter','bungkus','pack','pcs','dus','botol','kaleng','karung'],

  ROLE_LABEL: {
    owner: 'Owner', admin: 'Administrator', kasir: 'Kasir', gudang: 'Gudang',
    vendor: 'Vendor / Mitra', customer: 'Pelanggan'
  },
  /* status & transisi vendor (§14 master prompt) */
  VENDOR_STATUS: {
    pending:   { label: 'Menunggu Verifikasi', ico: '⏳', badge: 'b-amber', next: ['verified', 'ditolak'] },
    verified:  { label: 'Terverifikasi',       ico: '✅', badge: 'b-brand', next: ['active'] },
    active:    { label: 'Aktif Berjualan',      ico: '🟢', badge: 'b-green', next: ['suspended'] },
    suspended: { label: 'Ditangguhkan',        ico: '⛔', badge: 'b-red',   next: ['active'] },
    ditolak:   { label: 'Ditolak',             ico: '✖️', badge: 'b-gray',  next: [] }
  },
  /* matrix akses admin — deny by default (§5 master prompt) */
  ADMIN_ROLES: ['owner', 'admin', 'kasir', 'gudang', 'vendor'],
  ADMIN_PAGES: {
    '/admin':            ['owner','admin','kasir','gudang','vendor'],
    '/admin/pesanan':    ['owner','admin','kasir','vendor'],
    '/admin/kasir':      ['owner','admin','kasir'],
    '/admin/produk':     ['owner','admin','gudang','vendor'],
    '/admin/inventori':  ['owner','admin','gudang'],
    '/admin/pelanggan':  ['owner','admin'],
    '/admin/promosi':    ['owner','admin'],
    '/admin/laporan':    ['owner','admin'],
    '/admin/vendor':     ['owner','admin'],
    '/admin/langganan':  ['owner','admin'],
    '/admin/settlement': ['owner','admin','vendor'],
    '/admin/pengelola':  ['owner'],
    '/admin/pengaturan': ['owner'],
    '/admin/integrasi':  ['owner'],
    '/admin/website':    ['owner','admin'],
    '/admin/audit':      ['owner','admin']
  },

  /* preset warna (Pengaturan → Tampilan) */
  COLOR_PRESETS: [
    { id: 'sayuran', name: 'Sayuran Segar', p: '#2E7D32', s: '#81C784', a: '#FFB300' },
    { id: 'samudra', name: 'Samudra',       p: '#1565C0', s: '#64B5F6', a: '#FFB300' },
    { id: 'senja',   name: 'Senja Pasar',   p: '#E65100', s: '#FFB74D', a: '#2E7D32' },
    { id: 'anggur',  name: 'Anggur',        p: '#7B1FA2', s: '#BA68C8', a: '#FFC107' },
    { id: 'stroberi',name: 'Stroberi',     p: '#C62828', s: '#EF9A9A', a: '#2E7D32' },
    { id: 'monokrom',name: 'Monokrom',      p: '#37474F', s: '#78909C', a: '#FF7043' }
  ],

  LOYALTY_DIVISOR: 10000, /* 1 poin per Rp10.000 */
  DEMO_ACCOUNTS: [
    { role: 'Owner',  email: 'owner@warungsayurkita.id',  pw: 'sayur123' },
    { role: 'Pelanggan', email: 'budi@contoh.id',         pw: 'sayur123' }
  ]
};
