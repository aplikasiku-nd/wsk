/* config.js — konstanta aplikasi & default branding (Dynamic Branding) */
App.cfg = {
  APP_CODE: 'AND-MKT-001',
  VERSION: 'v0.11.0-alpha.1',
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
    url: '',        // 'https://namaprojek-anda.supabase.co'
    anonKey: '',    // 'sb_publishable_…' atau 'eyJhbGciOi…'
    code: ''        // 'WSK-XXXXX-XXXXX-XXXXX'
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

  /* Menu Hari Ini & Resep Masak (v0.10.0, bahan eceran v0.10.1) — resep =
     konten pemasaran yang BAHAN-BAHANNYA terhubung ke produk toko (productId
     + qty). Pelanggan menonton video (URL YouTube — tinggal tempel, tidak
     upload file) lalu satu klik "Beli Semua Bahan" memasukkan seluruh bahan
     ke keranjang.
     - v0.10.1: bahan resep memakai produk ECERAN (bumbu/minyak/gula Serba
       Rp2.000) agar total belanja masakan realistis ala warung — mis.
       Tumis Kangkung Pedas ±Rp10.000, bukan ratusan ribu karena tidak perlu
       beli cabai & bawang per kg.
     - Rotasi harian DETERMINISTIK: 1 resep unggulan per hari (bergilir dari
       daftar resep aktif, prioritas yang bahannya tersedia/stok cukup).
     - Owner mengelola (tambah/edit/hapus/aktif) di Admin → Menu & Resep.
     - videoUrl: URL YouTube apa pun (watch / youtu.be / shorts / embed) —
       ID-nya diurai otomatis untuk embed; selain YouTube tetap bisa disimpan
       (tampil sebagai tombol tautan eksternal). */
  DEFAULT_RECIPES: [
    { id: 'r1', emoji: '🥬', title: 'Sayur Bayam Bening', servings: 4, timeMinutes: 20,
      videoUrl: 'https://www.youtube.com/watch?v=B1fSVcCkzWg',
      description: 'Kuah bening segar khas rumahan — total bahan cuma ±Rp13 ribu.',
      steps: ['Rebus air dengan bumbu rebus eceran (bawang + jahe) dan garam sampai mendidih.', 'Masukkan tomat potong, masak 2 menit.', 'Tambahkan bayam, masak 1–2 menit saja agar tetap hijau.', 'Koreksi rasa, matikan api, sajikan hangat.'],
      items: [{ productId: 'p1', qty: 2 }, { productId: 'p72', qty: 1 }, { productId: 'p67', qty: 1 }], active: true },
    { id: 'r2', emoji: '🌿', title: 'Tumis Kangkung Pedas', servings: 3, timeMinutes: 15,
      videoUrl: 'https://www.youtube.com/watch?v=HvdjV-tNNJ8',
      description: 'Kangkung renyah pedas gurih — pakai bumbu eceran Serba Rp2.000, total bahan cuma ±Rp10 ribu!',
      steps: ['Panaskan minyak eceran, tumis setengah bumbu tumis eceran sampai wangi.', 'Masukkan sisa cabai dari bumbu eceran sesuai selera pedas.', 'Masukkan kangkung, aduk cepat api besar.', 'Bumbui garam + sedikit gula, aduk 1 menit, angkat.'],
      items: [{ productId: 'p2', qty: 2 }, { productId: 'p66', qty: 1 }, { productId: 'p68', qty: 1 }], active: true },
    { id: 'r3', emoji: '🍲', title: 'Sop Ayam Sayuran', servings: 4, timeMinutes: 45,
      videoUrl: 'https://www.youtube.com/watch?v=UzwoP0v2tnU',
      description: 'Sop bening ayam dengan sayuran segar — hangat dan bergizi.',
      steps: ['Rebus ayam potong dengan air secukupnya, buang kotoran yang mengapung.', 'Tambahkan bumbu rebus eceran, garam, merica — kecilkan api, masak 20 menit.', 'Masukkan wortel dan kubis, masak 10 menit.', 'Tambahkan sawi dan daun bawang, masak 5 menit, koreksi rasa.'],
      items: [{ productId: 'p37', qty: 1 }, { productId: 'p4', qty: 1 }, { productId: 'p3', qty: 1 }, { productId: 'p16', qty: 1 }, { productId: 'p18', qty: 1 }, { productId: 'p67', qty: 1 }], active: true },
    { id: 'r4', emoji: '🥔', title: 'Perkedel Kentang', servings: 4, timeMinutes: 40,
      videoUrl: 'https://www.youtube.com/watch?v=hEEMYwcNSow',
      description: 'Perkedel gurih renyah di luar, lembut di dalam — lauk Universal.',
      steps: ['Kukus / rebus kentang sampai lunak, haluskan selagi hangat.', 'Campur bumbu tumis eceran ke kentang halus.', 'Tambahkan telur, garam, merica, tepung eceran — aduk rata, bentuk bulat pipih.', 'Goreng dalam minyak eceran sampai keemasan, tiriskan.'],
      items: [{ productId: 'p5', qty: 1 }, { productId: 'p69', qty: 1 }, { productId: 'p66', qty: 1 }, { productId: 'p73', qty: 1 }, { productId: 'p68', qty: 1 }], active: true },
    { id: 'r5', emoji: '🥦', title: 'Capcay Kuah', servings: 3, timeMinutes: 25,
      videoUrl: 'https://www.youtube.com/watch?v=XeagIcUepgI',
      description: 'Aneka sayur dalam kuah kental gurih — sekaligus banyak sayur.',
      steps: ['Tumis bumbu tumis eceran sampai wangi.', 'Masukkan brokoli, aduk 2 menit.', 'Tuang air, bumbui garam + sedikit gula, masak sampai mendidih.', 'Masukkan sawi dan tauge, larutkan sedikit tepung — masak 2 menit.'],
      items: [{ productId: 'p3', qty: 1 }, { productId: 'p11', qty: 1 }, { productId: 'p19', qty: 1 }, { productId: 'p66', qty: 1 }, { productId: 'p68', qty: 1 }], active: true },
    { id: 'r6', emoji: '🐟', title: 'Nila Bakar Sambal', servings: 2, timeMinutes: 35,
      videoUrl: 'https://www.youtube.com/watch?v=Q0ydnZ17sbc',
      description: 'Ikan nila bakar bumbu sambal — pedas menggugah selera.',
      steps: ['Bersihkan ikan, lumuri air jeruk + garam, diamkan 10 menit.', 'Haluskan bumbu tumis eceran + bumbu rebus eceran, tumis sebentar.', 'Olesi ikan dengan setengah sambal, bakar/panggang sambil diolesi sisa sambal sampai matang.'],
      items: [{ productId: 'p39', qty: 1 }, { productId: 'p66', qty: 1 }, { productId: 'p67', qty: 1 }], active: true },
    { id: 'r7', emoji: '🍤', title: 'Udang Saus Tomat', servings: 3, timeMinutes: 20,
      videoUrl: 'https://www.youtube.com/watch?v=Pe2gjY-Ls4U',
      description: 'Udang manis-asam segar dengan saus tomat rumahan (seafood premium).',
      steps: ['Tumis setengah bumbu tumis eceran sampai wangi.', 'Masukkan tomat eceran yang dipotong, masak sampai lembek.', 'Tambahkan gula eceran, garam, sedikit air — masak sampai mengental.', 'Masukkan udang, masak 3–4 menit sampai berubah warna, angkat.'],
      items: [{ productId: 'p40', qty: 1 }, { productId: 'p72', qty: 1 }, { productId: 'p66', qty: 1 }, { productId: 'p71', qty: 1 }], active: true },
    { id: 'r8', emoji: '🥚', title: 'Telur Dadar Sayur', servings: 2, timeMinutes: 10,
      videoUrl: 'https://www.youtube.com/watch?v=e18MTfGry-8',
      description: 'Dadar lembut isi bayam — sarapan kilat, total bahan ±Rp13 ribu.',
      steps: ['Kocok telur eceran dengan garam dan sedikit kaldu.', 'Masukkan bayam cincang.', 'Tuang ke wajan datar berminyak eceran panas sedang.', 'Bolak-balik sekali, masak sampai matang, sajikan.'],
      items: [{ productId: 'p69', qty: 1 }, { productId: 'p1', qty: 1 }, { productId: 'p66', qty: 1 }, { productId: 'p68', qty: 1 }], active: true },
    { id: 'r9', emoji: '🍚', title: 'Nasi Goreng Kampung', servings: 2, timeMinutes: 15,
      videoUrl: 'https://www.youtube.com/watch?v=oyF-9otkSy0',
      description: 'Nasi goreng wangi dengan telur mata sapi — klasik yang tak pernah salah.',
      steps: ['Tumis bumbu tumis eceran dan daun bawang sampai wangi.', 'Masukkan nasi dari beras eceran (masak dulu), aduk cepat api besar.', 'Sisihkan, buat telur mata sapi di tepi wajan.', 'Campur semuanya, sajikan.'],
      items: [{ productId: 'p70', qty: 1 }, { productId: 'p69', qty: 1 }, { productId: 'p66', qty: 1 }, { productId: 'p18', qty: 1 }, { productId: 'p68', qty: 1 }], active: true },
    { id: 'r10', emoji: '🥗', title: 'Gado-Gado', servings: 3, timeMinutes: 30,
      videoUrl: 'https://www.youtube.com/watch?v=ctY8Mzuejuw',
      description: 'Salad Indonesia dengan bumbu kacang santan yang gurih.',
      steps: ['Rebus tauge dan kubis sebentar — jangan terlalu matang.', 'Buat bumbu: haluskan kacang + gula eceran + air panas + santan kara, didihkan sebentar.', 'Tata sayuran dan timun segar, siram bumbu kacang.', 'Tambahkan pelengkap (kerupuk/kentang rebus), sajikan.'],
      items: [{ productId: 'p19', qty: 1 }, { productId: 'p16', qty: 1 }, { productId: 'p14', qty: 1 }, { productId: 'p34', qty: 1 }, { productId: 'p71', qty: 1 }], active: true },
    { id: 'r11', emoji: '🥜', title: 'Sayur Asem', servings: 4, timeMinutes: 30,
      videoUrl: 'https://www.youtube.com/watch?v=vDEiQ2iEggw',
      description: 'Segarnya asam jawa dengan labu siam dan sayuran — khas Sunda.',
      steps: ['Didihkan air dengan asam jawa + gula eceran + garam.', 'Masukkan bumbu rebus eceran dan labu siam — masak 10 menit.', 'Tambahkan tomat eceran, masak 5 menit.', 'Koreksi rasa asam-manisnya, sajikan hangat.'],
      items: [{ productId: 'p17', qty: 1 }, { productId: 'p72', qty: 1 }, { productId: 'p36', qty: 1 }, { productId: 'p71', qty: 1 }, { productId: 'p67', qty: 1 }], active: true },
    { id: 'r12', emoji: '🍓', title: 'Smoothie Stroberi', servings: 2, timeMinutes: 5,
      videoUrl: 'https://www.youtube.com/watch?v=Cg3CfAKTT5g',
      description: 'Minuman segar manis-asam — camilan sehat anak-anak.',
      steps: ['Cuci stroberi, buang kelopaknya.', 'Blender stroberi + gula eceran + susu kedelai sampai halus.', 'Tuang ke gelas, sajikan dingin.'],
      items: [{ productId: 'p28', qty: 1 }, { productId: 'p45', qty: 1 }, { productId: 'p71', qty: 1 }], active: true }
  ],

  /* Produk ECERAN "Serba Rp2.000" (v0.10.1) — bumbu & kebutuhan sekali masak
     dalam kemasan kecil ala warung: porsi realistis untuk 1 kali masak,
     sehingga total bahan resep jadi murah meriah (tidak perlu beli cabai /
     bawang / minyak per kg). Dipakai oleh DEFAULT_RECIPES; tersedia juga
     sebagai produk biasa + paket "Paket Rp2.000" (priceBundles pb0).
     vendor & createdAt diisi otomatis saat seed/migrasi. */
  DEFAULT_ECARAN_PRODUCTS: [
    { id: 'p66', sku: 'WSK-ECR-066', barcode: '8991000066', name: 'Bumbu Tumis Ecer (1× Masak)', categoryId: 'c3',
      unit: 'bungkus', price: 2000, promoPrice: null, costPrice: 1200, stock: 60, minStock: 12, step: 1, weightGram: 100,
      description: 'Cabai rawit + bawang merah + bawang putih secukupnya untuk 1 kali tumis — praktis, pedasnya bisa diatur, tidak boros.',
      emoji: '🌶️', vendor: null, vendorId: null, grade: 'A', harvestDate: null, expiryDate: null,
      active: true, isFlash: false, isNew: true, isBest: true, flashEndsAt: null, createdAt: null, sold: 0 },
    { id: 'p67', sku: 'WSK-ECR-067', barcode: '8991000067', name: 'Bumbu Rebus Ecer (1× Masak)', categoryId: 'c3',
      unit: 'bungkus', price: 2000, promoPrice: null, costPrice: 1200, stock: 60, minStock: 12, step: 1, weightGram: 100,
      description: 'Bawang merah + jahe + lengkuas secukupnya untuk sayur bening / sop 1 kali masak.',
      emoji: '🧅', vendor: null, vendorId: null, grade: 'A', harvestDate: null, expiryDate: null,
      active: true, isFlash: false, isNew: true, isBest: false, flashEndsAt: null, createdAt: null, sold: 0 },
    { id: 'p68', sku: 'WSK-ECR-068', barcode: '8991000068', name: 'Minyak Goreng Ecer 100ml', categoryId: 'c6',
      unit: 'botol', price: 2000, promoPrice: null, costPrice: 1400, stock: 80, minStock: 15, step: 1, weightGram: 100,
      description: 'Minyak goreng eceran 100 ml — pas untuk sekali menggoreng / menumis.',
      emoji: '🫙', vendor: null, vendorId: null, grade: 'A', harvestDate: null, expiryDate: null,
      active: true, isFlash: false, isNew: true, isBest: true, flashEndsAt: null, createdAt: null, sold: 0 },
    { id: 'p69', sku: 'WSK-ECR-069', barcode: '8991000069', name: 'Telur Ayam 2 Butir', categoryId: 'c5',
      unit: 'pack', price: 6000, promoPrice: null, costPrice: 5200, stock: 40, minStock: 8, step: 1, weightGram: 120,
      description: 'Telur ayam negeri segar 2 butir — pas untuk dadar / nasi goreng.',
      emoji: '🥚', vendor: null, vendorId: null, grade: 'A', harvestDate: null, expiryDate: null,
      active: true, isFlash: false, isNew: true, isBest: false, flashEndsAt: null, createdAt: null, sold: 0 },
    { id: 'p70', sku: 'WSK-ECR-070', barcode: '8991000070', name: 'Beras Ecer 250g', categoryId: 'c6',
      unit: 'pack', price: 4000, promoPrice: null, costPrice: 3300, stock: 50, minStock: 10, step: 1, weightGram: 250,
      description: 'Beras premium eceran 250 g — jadi ±1 porsi nasi besar.',
      emoji: '🍚', vendor: null, vendorId: null, grade: 'A', harvestDate: null, expiryDate: null,
      active: true, isFlash: false, isNew: true, isBest: false, flashEndsAt: null, createdAt: null, sold: 0 },
    { id: 'p71', sku: 'WSK-ECR-071', barcode: '8991000071', name: 'Gula Pasir Ecer 100g', categoryId: 'c6',
      unit: 'pack', price: 2000, promoPrice: null, costPrice: 1400, stock: 60, minStock: 12, step: 1, weightGram: 100,
      description: 'Gula pasir eceran 100 g — pas untuk sekali masak / minuman.',
      emoji: '🧂', vendor: null, vendorId: null, grade: 'A', harvestDate: null, expiryDate: null,
      active: true, isFlash: false, isNew: true, isBest: false, flashEndsAt: null, createdAt: null, sold: 0 },
    { id: 'p72', sku: 'WSK-ECR-072', barcode: '8991000072', name: 'Tomat Ecer 3 Buah', categoryId: 'c1',
      unit: 'bungkus', price: 4000, promoPrice: null, costPrice: 3000, stock: 40, minStock: 8, step: 1, weightGram: 300,
      description: 'Tomat merah matang pilihan 3 buah — untuk sayur bening & sambal.',
      emoji: '🍅', vendor: null, vendorId: null, grade: 'A', harvestDate: null, expiryDate: null,
      active: true, isFlash: false, isNew: true, isBest: false, flashEndsAt: null, createdAt: null, sold: 0 },
    { id: 'p73', sku: 'WSK-ECR-073', barcode: '8991000073', name: 'Tepung Terigu Ecer 100g', categoryId: 'c6',
      unit: 'pack', price: 2000, promoPrice: null, costPrice: 1400, stock: 50, minStock: 10, step: 1, weightGram: 100,
      description: 'Tepung terigu eceran 100 g — pas untuk balutan / perkedel.',
      emoji: '🌾', vendor: null, vendorId: null, grade: 'A', harvestDate: null, expiryDate: null,
      active: true, isFlash: false, isNew: true, isBest: false, flashEndsAt: null, createdAt: null, sold: 0 }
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
    { id: 'pb0', label: 'Paket Rp2.000',  emoji: '🪙', mode: 'auto', productIds: [], minPrice: 2000,  maxPrice: 2000,  active: true },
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
    '/admin/resep':      ['owner','admin'],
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
