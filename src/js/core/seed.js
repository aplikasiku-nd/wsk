/* seed.js — data sintetis awal (bukan data produksi). Format produk:
   [nama, katIdx, satuan, hargaJual, hargaModal, stok, stokMin, emoji, deskripsi, flag]
   flag: {p:promo?, f:flash?, n:baru?, b:terlaris?} */
App.seed = (function(){
  const U = App.util, CFG = App.cfg;
  const CATS = [
    { name: 'Sayuran',       emoji: '🥬', slug: 'sayuran', imageUrl: null, active: true },
    { name: 'Buah',          emoji: '🍎', slug: 'buah',    imageUrl: null, active: true },
    { name: 'Bumbu Dapur',  emoji: '🧄', slug: 'bumbu',   imageUrl: null, active: true },
    { name: 'Daging & Ikan', emoji: '🥩', slug: 'daging',  imageUrl: null, active: true },
    { name: 'Telur & Susu', emoji: '🥚', slug: 'telur',   imageUrl: null, active: true },
    { name: 'Sembako',       emoji: '🍚', slug: 'sembako',  imageUrl: null, active: true },
    { name: 'Makanan & Minuman', emoji: '🍞', slug: 'makanan', imageUrl: null, active: true },
    { name: 'Rumah Tangga',  emoji: '🧼', slug: 'rumah',   imageUrl: null, active: true }
  ];
  /* [nama, kat, satuan, jual, modal, stok, min, emoji, desc, {p:promoHarga, f:flash, n:baru, b:terlaris, h:panenHariLalu}] */
  const P = [
    ['Bayam Hijau',0,'ikat',3500,2700,42,8,'🥬','Bayam segar dipetik pagi, cocok untuk sayur bening dan tumis.',{b:1,h:0}],
    ['Kangkung',0,'ikat',3000,2300,36,8,'🌿','Kangkung hidroponik renyah, favorit untuk tumis kangkung.',{h:0}],
    ['Sawi Hijau',0,'ikat',4000,3100,30,8,'🥬','Sawi hijau segar untuk capcay dan sup.',{h:0}],
    ['Wortel',0,'kg',14000,10500,26,6,'🥕','Wortel Berastagi manis dan renyah, kaya vitamin A.',{p:11000,f:1,h:1}],
    ['Kentang',0,'kg',18000,13500,40,6,'🥔','Kentang Dieng cocok untuk perkedel dan sup.',{h:2}],
    ['Tomat Merah',0,'kg',13000,9800,30,6,'🍅','Tomat matang pohon, cocok untuk sambal dan jus.',{p:10500,h:0}],
    ['Cabai Rawit Merah',0,'kg',52000,45000,12,4,'🌶️','Cabai rawit merah pedas, panen Kabupaten.',{h:1}],
    ['Cabai Merah Keriting',0,'kg',45000,38000,15,4,'🌶️','Cabai merah keriting segar untuk masakan harian.',{h:1}],
    ['Bawang Merah',0,'kg',38000,32000,28,6,'🧅','Bawang merah Brebes kualitas super.',{h:3}],
    ['Bawang Putih',0,'kg',42000,36000,25,6,'🧄','Bawang putih tunggal siung besar.',{h:4}],
    ['Brokoli',0,'kg',25000,20000,18,4,'🥦','Brokoli hijau padat nutrisi, panen pagi.',{n:1,h:0}],
    ['Kembang Kol',0,'kg',23000,18500,15,4,'🥦','Kembang kol putih bersih untuk sup dan gorengan.',{h:0}],
    ['Terong Ungu',0,'kg',12000,9000,20,5,'🍆','Terong ungu mengkilap cocok dibakar atau digoreng.',{h:1}],
    ['Mentimun',0,'kg',10000,7800,25,5,'🥒','Mentimun segar untuk lalapan dan salad.',{h:0}],
    ['Jagung Manis',0,'buah',4000,3000,30,6,'🌽','Jagung manis pipih, enak direbus atau dibakar.',{h:1}],
    ['Kubis / Petsai',0,'kg',9000,6800,22,5,'🥬','Kubis petsai rapat untuk capcay dan bakso.',{h:1}],
    ['Labu Siam',0,'kg',8000,6000,18,5,'🥔','Labu siam segar untuk sayur bening.',{h:2}],
    ['Daun Bawang',0,'ikat',5000,3800,20,5,'🌿','Daun bawang segar untuk taburan dan sup.',{h:0}],
    ['Tauge',0,'bungkus',3000,2200,20,5,'🌱','Tauge segar putih untuk capcay dan gado-gado.',{h:0}],
    ['Pisang Cavendish',1,'kg',18000,14500,30,6,'🍌','Pisang cavendish manis, matang optimal.',{b:1}],
    ['Apel Fuji',1,'kg',32000,27000,22,5,'🍎','Apel Fuji crunchy imported, grade A.',{}],
    ['Jeruk Baby Pacitan',1,'kg',26000,21000,24,5,'🍊','Jeruk baby manis asam segar dari Pacitan.',{b:1}],
    ['Semangka Merah',1,'buah',25000,20000,15,4,'🍉','Semangka merah manis, siap potong.',{h:1}],
    ['Melon Hijau',1,'buah',28000,23000,12,4,'🍈','Melon hijau legit dan berair.',{h:1}],
    ['Mangga Harum Manis',1,'kg',24000,19000,18,4,'🥭','Mangga harum manis aromatis.',{n:1,h:1}],
    ['Pepaya California',1,'kg',12000,9000,16,4,'🍈','Pepaya california orange flesh manis.',{h:0}],
    ['Avokad Mentik',1,'kg',35000,29500,10,3,'🥑','Avokad mentik kremi untuk jus dan salad.',{h:2}],
    ['Stroberi Fresh',1,'pack',28000,23500,10,3,'🍓','Stroberi segar 250g, panen dataran tinggi.',{p:23000,f:1,n:1,h:0}],
    ['Jahe Merah',2,'kg',25000,20000,12,3,'🫚','Jahe merah tua, rimpak segar untuk jamu dan masakan.',{h:2}],
    ['Kunyit',2,'kg',15000,11500,10,3,'🫚','Kunyit segar untuk kunyit asam dan bumbu kuning.',{h:1}],
    ['Lengkuas',2,'kg',14000,10800,10,3,'🫚','Lengkuas (laos) segar untuk rendang dan sambal.',{h:1}],
    ['Sereh',2,'ikat',5000,3700,18,5,'🌿','Sereh wangi untuk soto, tom yum, dan teh.',{h:0}],
    ['Kemangi',2,'ikat',4000,3000,15,4,'🌿','Daun kemangi wangi untuk lalapan.',{h:0}],
    ['Santan Kara 200ml',2,'bungkus',7000,5300,24,6,'🥥','Santan kara instan untuk masakan santan.',{}],
    ['Kemiri 100g',2,'bungkus',8000,6100,12,3,'🌰','Kemiri utuh untuk bumbu kental.',{}],
    ['Asam Jawa 100g',2,'bungkus',6000,4500,10,3,'🌰','Asam jawa paket untuk sayur asem.',{}],
    ['Ayam Potong Segar',3,'kg',38000,33000,18,4,'🍗','Ayam broiler segar potong 8–10, tanpa kulit opsional.',{b:1}],
    ['Daging Sapi Giling',3,'kg',135000,118000,8,2,'🥩','Daging sapi giling segar, tanpa tulang.',{h:0}],
    ['Ikan Nila Segar',3,'kg',38000,31000,12,3,'🐟','Ikan nila hidup-kan hidupan, ditangkap pagi.',{h:0}],
    ['Udang Vaname',3,'kg',95000,82000,8,2,'🦐','Udang vaname size 60 segar.',{n:1,h:0}],
    ['Cumi Segar',3,'kg',78000,67000,8,2,'🦑','Cumi segar ukuran sedang untuk cumi hitam pedas.',{h:0}],
    ['Telur Ayam Negeri',4,'kg',29500,26200,60,10,'🥚','Telur ayam negeri segar, kadar 10 butir/kg.',{b:1}],
    ['Telur Bebek 10 Butir',4,'pack',26000,22800,15,3,'🥚','Telur bebek segar untuk telur asin dan kue.',{}],
    ['Susu Cair UHT 1L',4,'liter',21000,17800,20,5,'🥛','Susu UHT full cream, tanpa gula.',{}],
    ['Susu Kedelai 1L',4,'liter',16000,13000,15,4,'🥛','Susu kedelai murni tanpa pemanis.',{n:1}],
    ['Beras Premium 5kg',5,'karung',68000,60000,25,5,'🍚','Beras premium pulen, beras wangi lokal.',{b:1,p:64000}],
    ['Gula Pasir 1kg',5,'kg',16500,14000,40,8,'🧂','Gula pasir kristal putih.',{}],
    ['Minyak Goreng 1L',5,'liter',18500,16300,36,8,'🫙','Minyak goreng kelapa sawit 2× penyaringan.',{p:16900,b:1}],
    ['Tepung Terigu 1kg',5,'kg',13000,10400,25,6,'🌾','Tepung serbaguna untuk gorengan dan kue.',{}],
    ['Mie Instan Goreng',5,'pcs',3500,2800,96,12,'🍜','Mie instan goreng rasa ayam bawang.',{b:1}],
    ['Garam 1kg',5,'kg',6000,4700,30,6,'🧂','Garam beryodium halus.',{}],
    ['Kopi Sachet 10g',5,'pcs',2500,1900,60,10,'☕','Kopi sachet hitam manis.',{}],
    ['Teh Celup 25s',5,'pack',9000,7100,20,5,'🍵','Teh celup melati isi 25 kantong.',{}],
    ['Sardin Kaleng 155g',5,'kaleng',12000,9600,15,4,'🐟','Sardin saus tomat siap makan.',{}],
    ['Roti Tawar',6,'pack',15000,12200,18,4,'🍞','Roti tawar lembut isi 10 lembar.',{}],
    ['Margarin 200g',6,'bungkus',14000,11500,14,4,'🧈','Margarin untuk roti dan memasak.',{}],
    ['Biskuit Kelapa 130g',6,'pack',8500,6700,24,6,'🍪','Biskuit kelapa renyah.',{}],
    ['Keripik Singkong 100g',6,'pack',9000,6900,20,5,'🍠','Keripik singkong balado pedas gurih.',{p:7300}],
    ['Air Mineral 600ml',6,'botol',4000,3100,48,12,'💧','Air mineral 600ml, kemasan botol.',{}],
    ['Sabun Cuci Piring 780ml',7,'botol',18000,14600,18,4,'🧼','Sabun cuci piring ekstrak jeruk nipis.',{}],
    ['Deterjen Bubuk 800g',7,'pack',22000,18000,16,4,'🧺','Deterjen bubuk wangi tahan lama.',{p:19000}],
    ['Tissue Wajah 270s',7,'pack',16000,13000,15,4,'🧻','Tissue wajah 3 ply lembut.',{}],
    ['Sabun Mandi Batang',7,'pcs',5500,4200,30,8,'🧼','Sabun mandi batang ekstrak bengkoang.',{}],
    ['Pasta Gigi 190g',7,'pcs',17500,14200,20,5,'🪥','Pasta gigi ber Fluoride, rasa mint.',{n:1}],
    ['Sampo 170ml',7,'botol',28000,23400,14,3,'🧴','Sampo anti ketombe, rasa dingin segar.',{}]
  ];

  const BUYERS = [
    { name: 'Budi Santoso',  userId: 'u-budi', phone: '081298765432', addr: 'Jl. Melati No. 4, Sukamaju, Jaksel' },
    { name: 'Siti Aminah',   userId: null, phone: '081312345678', addr: 'Jl. Kenanga 12, Depok' },
    { name: 'Agus Pratama',  userId: null, phone: '085712345699', addr: 'Perum Griya Asri B2, Bekasi' },
    { name: 'Dewi Lestari',  userId: null, phone: '082198765432', addr: 'Jl. Anggrek 9, Jakut' },
    { name: 'Rina Kartika',  userId: null, phone: '0813777888990', addr: 'Jl. Dahlia 5, Tangerang' },
    { name: 'Joko Susilo',   userId: null, phone: '0815111222333', addr: 'Jl. Cempaka 8, Bogor' }
  ];

  /* PRNG deterministik agar hasil seed konsisten */
  function rng(seed){ let s = seed; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; }

  async function run(){
    const now = new Date();
    const state = {
      _v: 5, _code: App.cfg.APP_CODE, createdAt: now.toISOString(),
      settings: { ...structuredClone(App.cfg.DEFAULT_BRAND), ...structuredClone(App.cfg.DEFAULT_BIZ), coupons: structuredClone(App.cfg.DEFAULT_COUPONS),
        website: structuredClone(App.cfg.DEFAULT_WEBSITE),
        priceBundles: structuredClone(App.cfg.DEFAULT_PRICE_BUNDLES),
        supabase: { url: '', anonKey: '', status: 'not_configured', lastTested: null },
        paymentGateway: { provider: 'none', merchantId: '', serverKeyHint: '', status: 'not_configured', note: '' } },
      categories: CATS.map((c, i) => ({ id: 'c' + (i + 1), ...c })),
      products: [], users: [], customers: [], carts: {}, wishlist: {},
      orders: [], movements: [], notifications: [], auditLogs: [], session: {},
      /* v0.9.7: antrean per-perangkat — pesanan/akun yang dibuat di perangkat
         ini dan belum tentu sudah ada di snapshot cloud (dipush ke antrean
         cloud & dimerge ulang setelah pull agar tidak hilang). TIDAK ikut
         disinkronkan sebagai bagian snapshot. */
      pendingSync: { orders: [], accounts: [] },
      vendors: [
        { id: 'v1', name: 'Kebun Pak Slamet', ownerName: 'Slamet Riyadi', phone: '081322223333',
          email: 'slamet@mitra.id', address: 'Sawah Sumber Rejeki, Sleman, DIY',
          status: 'active', commissionRate: 10, rating: 4.8, joinedAt: U.daysAgo(30),
          userId: 'u-slamet', note: 'Mitra petani sayur — panen pagi.' },
        { id: 'v2', name: 'Maju Jaya Farm', ownerName: 'Andi Wijaya', phone: '081344445555',
          email: 'andi@mitra.id', address: 'Peternakan Blok C, Bogor, Jawa Barat',
          status: 'active', commissionRate: 12, rating: 4.6, joinedAt: U.daysAgo(25),
          userId: null, note: 'Pemasok daging & ikan segar.' },
        { id: 'v3', name: 'UMKM Dapur Bu Rina', ownerName: 'Rina Marlina', phone: '081366667777',
          email: 'rina@umkm.id', address: 'Dapur produksi rumahan, Depok',
          status: 'pending', commissionRate: 8, rating: null, joinedAt: U.daysAgo(2),
          userId: null, note: 'Pengajuan baru — menunggu verifikasi admin.' }
      ],
      settlements: [],
      packages: structuredClone(App.cfg.DEFAULT_PACKAGES),
      recipes: structuredClone(App.cfg.DEFAULT_RECIPES),   /* Menu Hari Ini (v0.10.0) */
      subscriptions: [],   /* langganan pelanggan aktif */
      /* v0.15.0 — pembelian & gudang */
      suppliers: structuredClone(App.cfg.DEFAULT_SUPPLIERS),
      purchases: [],        /* contoh PO diisi setelah products tersusun */
      locations: structuredClone(App.cfg.DEFAULT_LOCATIONS),
      opnames: []
    };
    const skuPref = ['SAY','BUH','BMB','DAG','TLR','SBC','MKN','RMH'];
    state.products = P.map((p, i) => {
      const [name, cat, unit, price, cost, stock, min, emoji, desc, fl] = p;
      return {
        id: 'p' + (i + 1), sku: `WSK-${skuPref[cat]}-${String(i + 1).padStart(3, '0')}`, barcode: '899' + String(1000000 + i * 7919).slice(0, 7),
        name, categoryId: 'c' + (cat + 1), unit, price, promoPrice: fl.p || null, costPrice: cost,
        stock, minStock: min, step: 1, weightGram: unit === 'kg' ? 1000 : (unit === 'liter' ? 1000 : 250),
        description: desc, emoji, vendor: cat === 0 ? 'Kebun Pak Slamet' : cat === 3 ? 'Maju Jaya Farm' : state.settings.storeName, grade: 'A',
        vendorId: (cat === 0 ? 'v1' : cat === 3 ? 'v2' : null),
        harvestDate: fl.h != null ? U.daysAgo(fl.h + 1) : null,
        expiryDate: (cat === 3 || cat === 4) ? U.daysAhead(cat === 4 ? 14 : 2) : null,
        active: true, isFlash: !!fl.f, isNew: !!fl.n, isBest: !!fl.b,
        flashEndsAt: fl.f ? U.daysAhead(1) : null, createdAt: U.daysAgo(fl.n ? 1 : 12), sold: 0
      };
    });
    /* produk eceran "Serba Rp2.000" (v0.10.1) — bahan resek murah meriah */
    state.products = state.products.concat(structuredClone(CFG.DEFAULT_ECARAN_PRODUCTS).map(ep => ({
      ...ep, vendor: ep.vendor || state.settings.storeName, createdAt: ep.createdAt || now.toISOString()
    })));

    /* --- contoh Purchase Order (v0.15.0): 1 draft + 1 diterima-hutang --- */
    const mkPoItem = (pid, qty, cost) => { const p = state.products.find(x => x.id === pid);
      return { productId: pid, name: p.name, emoji: p.emoji, unit: p.unit, qty, unitCost: cost }; };
    state.purchases.push({
      id: 'po1', poNo: 'PO-261231-001', supplierId: 'sp2',
      items: [mkPoItem('p46', 10, 62000), mkPoItem('p47', 20, 15500)],
      total: 10 * 62000 + 20 * 15500, status: 'diterima', paid: false, paidAt: null,
      note: 'sembako pekanan — tempo 7 hari', createdAt: U.daysAgo(1), receivedAt: U.daysAgo(1)
    });
    state.purchases.push({
      id: 'po2', poNo: 'PO-270101-001', supplierId: 'sp1',
      items: [mkPoItem('p6', 20, 9000), mkPoItem('p9', 10, 32000)],
      total: 20 * 9000 + 10 * 32000, status: 'draft', paid: false, paidAt: null,
      note: 'belanja subuh besok', createdAt: now.toISOString(), receivedAt: null
    });

    /* --- users (password: lihat cfg.DEMO_ACCOUNTS) --- */
    const mkUser = async (id, name, email, role) => ({ id, name, email, phone: '0812' + String(8000000 + Math.abs(id.length * 7717)).slice(0, 7),
      role, active: true, createdAt: U.daysAgo(20), pwHash: await U.sha256('sayur123:' + email.toLowerCase()) });
    state.users.push(await mkUser('u-owner', 'Ibu Sari Wulandari', 'owner@warungsayurkita.id', 'owner'));
    state.users.push(await mkUser('u-admin', 'Rudi Hartono', 'admin@warungsayurkita.id', 'admin'));
    state.users.push(await mkUser('u-kasir', 'Melati Putri', 'kasir@warungsayurkita.id', 'kasir'));
    state.users.push(await mkUser('u-gudang', 'Joko Susilo', 'gudang@warungsayurkita.id', 'gudang'));
    state.users.push(await mkUser('u-budi', 'Budi Santoso', 'budi@contoh.id', 'customer'));
    state.users.push(await mkUser('u-slamet', 'Slamet Riyadi', 'slamet@mitra.id', 'vendor'));
    state.users.find(u => u.id === 'u-slamet').vendorId = 'v1';

    /* --- customers --- */
    const cust = (i) => ({ id: 'cs' + (i + 1), userId: BUYERS[i].userId, name: BUYERS[i].name, phone: BUYERS[i].phone,
      email: BUYERS[i].userId ? 'budi@contoh.id' : null, address: BUYERS[i].addr, createdAt: U.daysAgo(18 - i), points: 0, orders: 0, spend: 0 });
    state.customers = BUYERS.map((_, i) => cust(i));

    /* --- pesanan sintetis 7 hari terakhir --- */
    const rnd = rng(20261230);
    const activeProducts = state.products.filter(p => p.active);
    let seq = 0;
    const mkOrder = (dayAgo, hour) => {
      const at = new Date(Date.now() - dayAgo * 864e5); at.setHours(hour, Math.floor(rnd() * 59), 0, 0);
      const b = BUYERS[Math.floor(rnd() * BUYERS.length)];
      const nItems = 2 + Math.floor(rnd() * 3);
      const items = []; const used = new Set();
      while (items.length < nItems){
        const p = activeProducts[Math.floor(rnd() * activeProducts.length)];
        if (used.has(p.id)) continue; used.add(p.id);
        const qty = 1 + Math.floor(rnd() * 2);
        const unitPrice = p.promoPrice || p.price;
        items.push({ productId: p.id, name: p.name, emoji: p.emoji, unit: p.unit, qty,
          price: unitPrice, cost: p.costPrice, subtotal: unitPrice * qty, note: '', vendorId: p.vendorId || null });
      }
      const subtotal = items.reduce((s, i) => s + i.subtotal, 0);
      const deliveryMethod = rnd() < 0.82 ? 'kirim' : 'pickup';
      const paymentMethod = rnd() < 0.7 ? 'cod' : 'transfer';
      const deliveryFee = deliveryMethod === 'pickup' ? 0 : (subtotal >= state.settings.delivery.freeOngkirMin ? 0 : state.settings.delivery.flatFee);
      const total = subtotal + deliveryFee;
      let status;
      if (dayAgo === 0){ status = rnd() < 0.5 ? 'menunggu_pembayaran' : 'menunggu_konfirmasi'; }
      else if (dayAgo === 1){ status = rnd() < 0.5 ? 'dikirim' : 'diproses'; }
      else { status = rnd() < 0.9 ? 'selesai' : 'dibatalkan'; }
      const dstr = at.toISOString().slice(0, 10).replace(/-/g, '').slice(2);
      seq++;
      const custRef = state.customers.find(c => c.name === b.name);
      const orderNo = `${state.settings.invoicePrefix}-${dstr}-${String(seq).padStart(3, '0')}`;
      const hist = [{ status: 'draft', at: at.toISOString(), by: b.name, note: '' },
                    { status: status === 'menunggu_pembayaran' ? 'menunggu_pembayaran' : 'menunggu_konfirmasi', at: at.toISOString(), by: b.name, note: 'Pesanan dibuat' }];
      const flow = [];
      if (paymentMethod === 'transfer' && status !== 'menunggu_pembayaran') flow.push('dibayar');
      if (['diproses','dikemas','dikirim','diterima','selesai'].includes(status)) flow.push('diproses');
      if (['dikemas','dikirim','diterima','selesai'].includes(status)) flow.push('dikemas');
      if (['dikirim','diterima','selesai'].includes(status)) flow.push('dikirim');
      if (['diterima','selesai'].includes(status)) flow.push('diterima');
      if (status === 'selesai') flow.push('selesai');
      if (status === 'dibatalkan') flow.push('dibatalkan');
      let t = at.getTime();
      for (const st of flow){ t += (0.4 + rnd()) * 36e5; hist.push({ status: st, at: new Date(t).toISOString(), by: 'Ibu Sari Wulandari (Owner)', note: '' }); }
      return {
        id: 'o' + (seq), orderNo, customerId: custRef.id, customerName: b.name, phone: b.phone, address: b.addr,
        deliveryMethod, deliverySlot: '10.00–13.00', note: '', items, subtotal, discountTotal: 0, couponCode: null,
        deliveryFee, serviceFee: 0, total, paymentMethod, paymentStatus: (paymentMethod === 'cod' || status === 'dibatalkan') ? 'menunggu' : (status === 'menunggu_pembayaran' ? 'menunggu' : 'diterima'),
        status, statusHistory: hist, createdAt: at.toISOString(), pointsEarned: Math.floor(total / CFG.LOYALTY_DIVISOR)
      };
    };
    const plan = [];
    for (let d = 7; d >= 2; d--){ const n = 2 + Math.floor(rnd() * 3); for (let j = 0; j < n; j++) plan.push([d, 7 + Math.floor(rnd() * 12)]); }
    plan.push([1, 9], [1, 13], [1, 16], [0, 8], [0, 10]);
    state.orders = plan.map(([d, h]) => mkOrder(d, h));

    /* agregat pelanggan + sold produk dari pesanan valid */
    for (const o of state.orders){
      if (o.status === 'dibatalkan') continue;
      const c = state.customers.find(x => x.id === o.customerId);
      if (c){ c.orders++; c.spend += o.total; c.points += o.pointsEarned; }
      for (const it of o.items){ const p = state.products.find(x => x.id === it.productId); if (p) p.sold += it.qty; }
    }

    /* --- movements: stok awal + keluar dari pesanan valid --- */
    let mv = 0;
    for (const p of state.products){
      state.movements.push({ id: 'm' + (++mv), productId: p.id, delta: p.stock, type: 'in', ref: 'STOK-AWAL',
        note: 'Stok awal (seed)', by: 'seed', at: U.daysAgo(7) });
    }
    for (const o of state.orders){
      if (o.status === 'dibatalkan') continue;
      for (const it of o.items){
        state.movements.push({ id: 'm' + (++mv), productId: it.productId, delta: -it.qty, type: 'order', ref: o.orderNo,
          note: 'Penjualan', by: 'sistem', at: o.createdAt });
      }
    }

    /* settlement seed: periode 7 hari untuk vendor aktif (dihitung dari pesanan seed) */
    for (const v of state.vendors.filter(x => x.status === 'active')){
      let gross = 0, refund = 0, nOrders = 0;
      for (const o of state.orders){
        const mine = o.items.filter(i => i.vendorId === v.id);
        if (!mine.length) continue;
        if (o.status === 'dibatalkan'){ refund += mine.reduce((s2, i) => s2 + i.subtotal, 0); continue; }
        gross += mine.reduce((s2, i) => s2 + i.subtotal, 0); nOrders++;
      }
      const commission = Math.round(gross * v.commissionRate / 100);
      state.settlements.push({
        id: U.uid(), vendorId: v.id, periodDays: 7,
        from: U.daysAgo(7), to: now.toISOString(),
        gross, refund, commission, net: gross - commission - refund, orders: nOrders,
        status: gross > 0 ? 'paid' : 'draft', createdAt: now.toISOString(),
        paidAt: gross > 0 ? now.toISOString() : null
      });
    }

    /* notifikasi awal */
    state.notifications.push(
      { id: U.uid(), at: new Date().toISOString(), forRole: 'admin', title: '2 pesanan menunggu tindakan', body: 'Terdapat pesanan baru yang perlu dikonfirmasi.', read: false, ico: '📦' },
      { id: U.uid(), at: U.daysAgo(0), forUser: 'u-budi', title: 'Pesanan kamu sedang dikirim', body: 'Kurir sudah berangkat, mohon siapkan uang kembalian.', read: false, ico: '🛵' }
    );
    state.auditLogs.push({ id: U.uid(), at: now.toISOString(), by: 'sistem', action: 'init', detail: 'Inisialisasi data & seed sintetis AND-MKT-001 v0.1.0-alpha.1' });
    return state;
  }
  return { run };
})();
