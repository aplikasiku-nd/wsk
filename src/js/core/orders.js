/* orders.js — pembuatan pesanan, transisi status tervalidasi, invoice no */
App.orders = (function(){
  const U = App.util, CFG = App.cfg;
  const S = () => App.db.state;
  const ST = () => CFG.ORDER_STATUS;

  function nextNo(){
    const s = S();
    const d = new Date();
    const dstr = d.toISOString().slice(0, 10).replace(/-/g, '').slice(2);
    const today = s.orders.filter(o => o.orderNo.startsWith(s.settings.invoicePrefix + '-' + dstr)).length + 1;
    return `${s.settings.invoicePrefix}-${dstr}-${String(today).padStart(3, '0')}`;
  }
  /* ---- kuota slot pengiriman (v0.14.0) ----
     Kuota = maks pesanan per slot PER HARI (model kirim hari-yang-sama).
     Pemakaian dihitung dari pesanan TIDAK dibatalkan yang slot-nya sama
     dan tanggal kirimnya (deliveryDate; fallback createdAt pra-v0.14.0)
     adalah hari ini. Pembatalan otomatis membebaskan kuota. */
  const todayStr = () => new Date().toISOString().slice(0, 10);
  function slotQuotaOf(slot){
    const d = S().settings.delivery;
    if (!slot) return Infinity;
    return Math.max(1, (d.slotQuota && d.slotQuota[slot]) || d.slotQuotaDefault || 15);
  }
  function slotUsageToday(slot){
    const t = todayStr();
    return S().orders.filter(o => o.deliverySlot === slot && o.status !== 'dibatalkan' &&
      (o.deliveryDate || o.createdAt.slice(0, 10)) === t).length;
  }
  function create({ customerName, phone, email, address, note, deliveryMethod, deliverySlot, paymentMethod }){
    const s = S();
    const cart = App.cart.items();
    const t = App.cart.totals();
    if (!cart.length) return { ok: false, msg: 'Keranjang kosong.' };
    /* snapshot harga saat pemesanan (§10 master prompt) — termasuk harga
       seikhlasnya yang diketik pelanggan (cart customPrice, v0.9.3) */
    const items = cart.map(i => {
      const p = s.products.find(x => x.id === i.productId);
      const unitPrice = i.customPrice != null ? i.customPrice : (p.promoPrice || p.price);
      return { productId: p.id, name: p.name, emoji: p.emoji, imageUrl: p.imageUrl || null, unit: p.unit, qty: i.qty,
        price: unitPrice, cost: p.costPrice, subtotal: unitPrice * i.qty, note: i.note || '',
        pwyw: i.customPrice != null, vendorId: p.vendorId || null };
    });
    /* validasi stok terakhir — total lintas baris (harga normal + seikhlasnya) */
    const needBy = {};
    for (const it of items) needBy[it.productId] = (needBy[it.productId] || 0) + it.qty;
    for (const [pid, q] of Object.entries(needBy)){
      const p = s.products.find(x => x.id === pid);
      if (!p || p.stock < q) return { ok: false, msg: `Stok ${p ? p.name : pid} tidak mencukupi.` };
    }
    const c = App.cart.coupon();
    let discount = 0, freeShip = false;
    if (c && t.subtotal >= c.minBuy){
      if (c.type === 'percent') discount = Math.min(Math.round(t.subtotal * c.value / 100), c.max || Infinity);
      if (c.type === 'flat') discount = Math.min(c.value, t.subtotal);
      if (c.type === 'shipping') freeShip = true;
    }
    /* v0.14.0: kuota slot — tolak bila slot hari ini penuh */
    if (deliveryMethod === 'kirim' && deliverySlot && slotUsageToday(deliverySlot) >= slotQuotaOf(deliverySlot)){
      return { ok: false, msg: `Slot ${deliverySlot} penuh hari ini — pilih slot lain atau ambil di toko ya 🙏` };
    }
    const deliveryFee = deliveryMethod === 'pickup' ? 0 : ((t.subtotal >= s.settings.delivery.freeOngkirMin || freeShip) ? 0 : s.settings.delivery.flatFee);
    const total = t.subtotal - discount + deliveryFee;
    /* catat / temukan pelanggan */
    let cust = s.customers.find(x => x.phone === phone);
    const me = App.auth.user();
    if (!cust){
      cust = { id: U.uid(), userId: me ? me.id : null, name: customerName, phone, email: email || null,
        address, createdAt: new Date().toISOString(), points: 0, orders: 0, spend: 0 };
      s.customers.push(cust);
    } else {
      cust.name = customerName; cust.address = address || cust.address; if (email) cust.email = email;
      if (me) cust.userId = me.id;
    }
    const orderNo = nextNo();
    const status = (paymentMethod === 'transfer' || paymentMethod === 'qris') ? 'menunggu_pembayaran' : 'menunggu_konfirmasi';
    const order = {
      id: U.uid(), orderNo, customerId: cust.id, customerName, phone, address, note,
      deliveryMethod, deliverySlot, deliveryDate: deliveryMethod === 'kirim' ? todayStr() : null,
      items, subtotal: t.subtotal, discountTotal: discount,
      couponCode: c ? c.code : null, deliveryFee, serviceFee: 0, total,
      paymentMethod, paymentStatus: 'menunggu', status, source: 'online',
      statusHistory: [{ status: 'draft', at: new Date().toISOString(), by: customerName, note: 'Dibuat dari keranjang' },
                     { status, at: new Date().toISOString(), by: customerName, note: 'Pesanan dibuat' }],
      createdAt: new Date().toISOString(), pointsEarned: Math.floor(total / CFG.LOYALTY_DIVISOR)
    };
    s.orders.push(order);
    /* stok keluar + movement (atomik dalam satu save()) */
    for (const it of items){
      const p = s.products.find(x => x.id === it.productId);
      p.stock -= it.qty;
      s.movements.unshift({ id: U.uid(), productId: p.id, delta: -it.qty, type: 'order', ref: orderNo, note: 'Penjualan online', by: me ? me.name : customerName, at: new Date().toISOString() });
    }
    if (c){ c.used++; }
    App.auth.notify('admin', 'Pesanan baru ' + orderNo, `${customerName} • ${U.rp(total)} • ${paymentMethod === 'cod' ? 'COD' : 'Transfer'}`, '📦');
    if (me) App.auth.notify(me.id, 'Pesanan ' + orderNo + ' diterima', 'Pesanan sedang diproses. Pantau statusnya di menu Pesanan.', '🧺');
    App.cart.clear();
    App.db.save();
    /* v0.9.7 — kirim pesanan ke ANTREAN cloud agar sampai ke akun Owner/Admin
       (toko online). Perangkat pelanggan tidak menimpa snapshot toko.
       v0.10.0 — mode lokal (tanpa cloud): notifikasi WA Owner dikirim langsung
       dari perangkat ini; mode cloud: dikirim dari enqueueOrder (sebelum push
       antrean, agar flag waNotified ikut payload). */
    try{
      const enq = App.sync && App.sync.enqueueOrder &&
        App.sync.enqueueOrder({ order, customer: s.customers.find(x => x.id === cust.id) || null, user: me });
      if (!enq && App.wa) App.wa.notifyNewOrder(order).catch(() => {});
    }catch(e){ console.warn('[sync] enqueue order', e); }
    return { ok: true, orderNo };
  }
  function byNo(no){ return S().orders.find(o => o.orderNo === no); }
  function canNext(o){ return ST()[o.status].next.filter(s2 => s2 !== 'dibatalkan'); }

  /* Penjualan kasir (POS): tunai langsung di toko — selesai saat itu juga.
     Sama seperti online: harga dihitung dari master, stok diveralidasi &
     dikurangi, movement tercatat. §16 master prompt. */
  function createPosSale(items, paymentMethod){
    const s = S();
    const me = App.auth.user();
    for (const it of items){
      const p = s.products.find(x => x.id === it.productId);
      if (!p || !p.active || p.stock < it.qty) return { ok: false, msg: `Stok ${it.name || 'produk'} tidak mencukupi.` };
    }
    const orderItems = items.map(it => {
      const p = s.products.find(x => x.id === it.productId);
      const unitPrice = p.promoPrice || p.price;
      return { productId: p.id, name: p.name, emoji: p.emoji, imageUrl: p.imageUrl || null, unit: p.unit, qty: it.qty,
        price: unitPrice, cost: p.costPrice, subtotal: unitPrice * it.qty, note: 'POS',
        vendorId: p.vendorId || null };
    });
    const subtotal = orderItems.reduce((t, i) => t + i.subtotal, 0);
    let cust = s.customers.find(c => c.phone === '0000');
    if (!cust){
      cust = { id: U.uid(), userId: null, name: 'Pelanggan Umum', phone: '0000', email: null,
        address: '—', createdAt: new Date().toISOString(), points: 0, orders: 0, spend: 0 };
      s.customers.push(cust);
    }
    const orderNo = nextNo();
    const now = new Date().toISOString();
    const order = {
      id: U.uid(), orderNo, customerId: cust.id, customerName: 'Pelanggan Umum (POS)', phone: '—',
      address: 'Di toko — penjualan kasir', note: 'Penjualan kasir (POS)',
      deliveryMethod: 'pickup', deliverySlot: 'langsung', items, subtotal, discountTotal: 0,
      couponCode: null, deliveryFee: 0, serviceFee: 0, total: subtotal,
      paymentMethod, paymentStatus: 'diterima', status: 'selesai', source: 'pos',
      statusHistory: [{ status: 'draft', at: now, by: me ? me.name : 'kasir', note: 'Dibuat di kasir POS' },
                      { status: 'selesai', at: now, by: me ? me.name : 'kasir', note: 'Penjualan langsung selesai' }],
      createdAt: now, pointsEarned: 0
    };
    s.orders.push(order);
    logCashIn(order, 'pos');   /* v0.13.0: kas masuk otomatis — POS langsung selesai */
    for (const it of orderItems){
      const p = s.products.find(x => x.id === it.productId);
      p.stock -= it.qty;
      s.movements.unshift({ id: U.uid(), productId: p.id, delta: -it.qty, type: 'order', ref: orderNo,
        note: 'Penjualan POS', by: me ? me.name : 'kasir', at: now });
    }
    cust.orders++; cust.spend += subtotal;
    App.auth.audit('pos_sale', `${orderNo} — ${U.rp(subtotal)} (${paymentMethod})`);
    App.db.save();
    return { ok: true, orderNo, total: subtotal };
  }
  function transition(orderNo, to, note=''){
    const o = byNo(orderNo);
    if (!o) return { ok: false, msg: 'Pesanan tidak ditemukan.' };
    const allowed = ST()[o.status].next;
    if (!allowed.includes(to)) return { ok: false, msg: `Transisi ${o.status} → ${to} tidak valid.` };
    o.status = to;
    const me = App.auth.user();
    const hist = { status: to, at: new Date().toISOString(), by: me ? me.name : 'pelanggan', note };
    o.statusHistory.push(hist);
    if (to === 'dibayar') o.paymentStatus = 'diterima';
    if (to === 'selesai') logCashIn(o, o.source === 'pos' ? 'pos' : 'order');   /* v0.13.0: kas masuk otomatis */
    if (to === 'dibatalkan'){
      /* kembalikan stok + movement retur */
      const s = S();
      for (const it of o.items){
        const p = s.products.find(x => x.id === it.productId);
        if (p){ p.stock += it.qty;
          s.movements.unshift({ id: U.uid(), productId: p.id, delta: it.qty, type: 'return', ref: o.orderNo, note: 'Pembatalan pesanan', by: me ? me.name : 'sistem', at: new Date().toISOString() });
        }
      }
    }
    const custUser = S().customers.find(c => c.id === o.customerId);
    if (custUser && (to === 'dikirim' || to === 'selesai' || to === 'dibatalkan')){
      const label = CFG.statusView(o.deliveryMethod, to).label;
      const uid2 = S().users.find(u => u.id === custUser.userId);
      if (uid2) App.auth.notify(uid2.id, 'Pesanan ' + o.orderNo + ': ' + label,
        to === 'dibatalkan' ? 'Pesanan dibatalkan, dana dikembalikan sesuai kebijakan.' : 'Status pesanan kamu kini: ' + label, ST()[to].ico);
    }
    App.db.save();
    /* v0.13.0: WA otomatis ke pelanggan saat status berubah (Fonnte — bila
       aktif di Pengaturan → Bisnis). 'diterima' tidak dikirim (pelanggan
       yang menekan tombolnya sendiri). Flag waCustomer di entri riwayat
       mencegah dobel kirim saat snapshot di-merge antar perangkat. */
    if (CFG.WA_STATUS_NOTIFY.includes(to)){
      try{ if (App.wa) App.wa.notifyCustomerStatus(o, to, hist).catch(() => {}); }catch(e){ /* abaikan */ }
    }
    return { ok: true };
  }
  /* Konfirmasi pembayaran oleh pelanggan (QRIS/transfer) — §12: bukti opsional,
     status pembayaran menjadi 'menunggu_verifikasi' untuk diverifikasi admin. */
  function confirmPayment(orderNo, proofDataUrl, note){
    const o = byNo(orderNo);
    if (!o) return { ok: false, msg: 'Pesanan tidak ditemukan.' };
    if (o.paymentStatus !== 'menunggu') return { ok: false, msg: 'Pembayaran pesanan ini sudah dikonfirmasi.' };
    o.paymentStatus = 'menunggu_verifikasi';
    o.paymentProof = proofDataUrl || null;
    o.paymentProofNote = (note || '').slice(0, 160);
    o.paymentConfirmAt = new Date().toISOString();
    const s = S();
    const custUser = s.customers.find(c => c.id === o.customerId);
    const uid2 = custUser && s.users.find(u => u.id === custUser.userId);
    App.auth.notify('admin', 'Konfirmasi pembayaran ' + orderNo,
      `${o.customerName} menyatakan sudah bayar ${U.rp(o.total)} via ${o.paymentMethod === 'qris' ? 'QRIS' : 'transfer'}${proofDataUrl ? ' + bukti terlampir' : ' (tanpa bukti)'}.`, '💸');
    if (uid2) App.auth.notify(uid2.id, 'Konfirmasi diterima', 'Pembayaran sedang diverifikasi admin — pesananmu diproses setelah diverifikasi.', '⏳');
    App.auth.audit('payment_confirm_customer', `${orderNo}: pelanggan konfirmasi ${o.paymentMethod} ${U.rp(o.total)}${proofDataUrl ? ' + bukti' : ''}`);
    App.db.save();
    return { ok: true };
  }
  /* Verifikasi admin → pembayaran diterima (status pesanan → dibayar) */
  function verifyPayment(orderNo){
    const o = byNo(orderNo);
    if (!o) return { ok: false, msg: 'Pesanan tidak ditemukan.' };
    if (o.paymentStatus !== 'menunggu_verifikasi') return { ok: false, msg: 'Tidak ada konfirmasi pembayaran menunggu verifikasi.' };
    o.paymentStatus = 'diterima';
    o.paymentVerifiedAt = new Date().toISOString();
    const res = transition(orderNo, 'dibayar', 'Pembayaran diverifikasi admin');
    if (!res.ok) return res;
    App.auth.audit('payment_verify', `${orderNo}: pembayaran diverifikasi (${U.rp(o.total)})`);
    return { ok: true };
  }
  function timeline(o){
    /* susun entri timeline utk tampilan pelacakan */
    const hist = [...o.statusHistory];
    const shown = CFG.TRACK_ORDER.filter(x => x !== (o.paymentMethod === 'cod' ? 'menunggu_pembayaran' : 'menunggu_konfirmasi') && x !== (o.paymentMethod === 'transfer' ? 'menunggu_konfirmasi' : 'menunggu_pembayaran'));
    const doneIdx = shown.indexOf(o.status);
    return shown.map((st, i) => {
      const h = hist.find(x => x.status === st);
      const v = CFG.statusView(o.deliveryMethod, st);
      return { status: st, label: v.label, ico: v.ico,
        done: i <= doneIdx || o.status === 'dibatalkan', cur: i === doneIdx,
        at: h ? U.dt(h.at) : null };
    });
  }

  /* ============================================================
     🥬 MODUL PRODUK SEGAR (v0.12.0) — berat aktual, substitusi &
     pembatalan item saat pengemasan (sebelum pesanan dikirim).
     - Timbang: harga mengikuti berat aktual, maks = qty pesanan
       (kelebihan timbangan jadi bonus, tidak ditagih — F-13).
     - Substitusi: toko mengusulkan pengganti → pelanggan menyetujui
       di halaman pelacakan; ditolak → item di-refund.
     - Batal item: stok kembali, item di-refund.
     Semua aksi tercatat di o.adjustLog + audit trail, total dihitung
     ulang (diskon kupon dievaluasi ulang; ongkir TIDAK dikenakan
     ulang — tetap seperti perhitungan awal). */
  const ADJUSTABLE = ['menunggu_pembayaran', 'menunggu_konfirmasi', 'dibayar', 'diproses', 'dikemas'];
  const DECIDABLE = ['menunggu_pembayaran', 'menunggu_konfirmasi', 'dibayar', 'diproses', 'dikemas'];
  function freshOn(){ const f = S().settings.features; return f ? f.freshAdjust !== false : true; }
  function canAdjust(o){ return freshOn() && ADJUSTABLE.includes(o.status); }
  function canDecide(o){ return DECIDABLE.includes(o.status); }   /* pelanggan masih bisa memutus usulan */
  function isWeighable(it){ return (CFG.WEIGHT_UNITS || []).includes(it.unit); }
  function now(){ return new Date().toISOString(); }
  function log(o, kind, it, detail, by){
    (o.adjustLog = o.adjustLog || []).push({ at: now(), by: by || 'sistem', kind, item: it ? it.name : '', detail });
  }
  /* subtotal efektif per item setelah penyesuaian (laporan & pembayaran) */
  function effSubtotal(it){
    if (it.cancelled) return 0;
    if (it.adjusted && it.actualQty != null) return it.price * Math.min(it.actualQty, it.qty);
    return it.subtotal;
  }
  /* ringkasan tagihan & konsumsi fisik utk laporan (revenue vs COGS) */
  function itemCharge(it){
    if (it.cancelled) return { qty: 0, billQty: 0, price: it.price, cost: 0, subtotal: 0 };
    const weighed = it.adjusted && it.actualQty != null;
    return { qty: weighed ? it.actualQty : it.qty,          /* keluar gudang */
             billQty: weighed ? Math.min(it.actualQty, it.qty) : it.qty,  /* ditagih */
             price: it.price, cost: it.cost,
             subtotal: it.price * (weighed ? Math.min(it.actualQty, it.qty) : it.qty) };
  }
  /* hitung ulang total pesanan (dipanggil setelah tiap penyesuaian item) */
  function recalc(o){
    const s = S();
    const subtotal = o.items.reduce((t, it) => t + effSubtotal(it), 0);
    let discount = 0;
    const c = o.couponCode ? (s.settings.coupons || []).find(x => x.code === o.couponCode && x.active !== false) : null;
    if (c && subtotal >= (c.minBuy || 0)){
      if (c.type === 'percent') discount = Math.min(Math.round(subtotal * c.value / 100), c.max || Infinity);
      else if (c.type === 'flat') discount = Math.min(c.value, subtotal);
      /* shipping: ongkir tidak berubah — tetap perhitungan awal */
    }
    o.subtotal = subtotal;
    o.discountTotal = discount;
    o.total = subtotal - discount + (o.deliveryFee || 0) + (o.serviceFee || 0);
  }
  /* konsumsi fisik tercatat saat ini (stok sudah dipotong sejumlah ini) */
  const consumedOf = it => (it.adjusted && it.actualQty != null) ? it.actualQty : it.qty;
  function returnStock(o, it, qty, note, by){
    const s = S();
    const p = s.products.find(x => x.id === it.productId);
    if (!p || !qty) return;
    p.stock += qty;
    s.movements.unshift({ id: U.uid(), productId: p.id, delta: qty, type: 'return', ref: o.orderNo, note, by: by || 'sistem', at: now() });
  }

  /* ⚖ Timbang aktual — stok disesuaikan selisih fisik, tagihan maks = pesanan */
  function weighItem(orderNo, idx, actualQty, by){
    const o = byNo(orderNo);
    if (!o) return { ok: false, msg: 'Pesanan tidak ditemukan.' };
    if (!canAdjust(o)) return { ok: false, msg: 'Pesanan sudah dikirim/selesai — tidak bisa disesuaikan lagi.' };
    const it = o.items[idx];
    if (!it) return { ok: false, msg: 'Item tidak ditemukan.' };
    if (it.cancelled) return { ok: false, msg: 'Item sudah dibatalkan (refund).' };
    if (it.subState === 'pending') return { ok: false, msg: 'Selesaikan dulu usulan penggantian untuk item ini.' };
    const q = Math.round(parseFloat(actualQty) * 1000) / 1000;
    if (!isFinite(q) || q <= 0) return { ok: false, msg: 'Masukkan berat aktual (lebih dari 0).' };
    const s = S();
    const p = s.products.find(x => x.id === it.productId);
    if (p){
      const delta = Math.round((q - consumedOf(it)) * 1000) / 1000;   /* + = ambil stok tambahan, − = kembalikan sisa */
      p.stock = Math.round((p.stock - delta) * 1000) / 1000;
      s.movements.unshift({ id: U.uid(), productId: p.id, delta: -delta, type: 'adjust', ref: orderNo,
        note: `Timbangan aktual ${q} ${it.unit} (pesan ${it.qty})`, by: by || 'sistem', at: now() });
    }
    it.actualQty = q; it.adjusted = true; it.adjustAt = now();
    o.adjusted = true;
    log(o, 'weigh', it, `Berat aktual ${q} ${it.unit} (pesan ${it.qty}) — ditagih ${U.rp(it.price * Math.min(q, it.qty))}`, by);
    recalc(o);
    App.db.save();
    return { ok: true, item: it, total: o.total };
  }

  /* 🔁 Usulkan pengganti — menunggu keputusan pelanggan (subState: pending) */
  function proposeSub(orderNo, idx, productId, subQty, note, by){
    const o = byNo(orderNo);
    if (!o) return { ok: false, msg: 'Pesanan tidak ditemukan.' };
    if (!canAdjust(o)) return { ok: false, msg: 'Pesanan sudah dikirim/selesai — tidak bisa disesuaikan lagi.' };
    const it = o.items[idx];
    if (!it) return { ok: false, msg: 'Item tidak ditemukan.' };
    if (it.cancelled) return { ok: false, msg: 'Item sudah dibatalkan (refund).' };
    if (it.subState === 'pending') return { ok: false, msg: 'Item ini sudah ada usulan pengganti — tarik dulu bila ingin mengubah.' };
    const s = S();
    const p = s.products.find(x => x.id === productId);
    if (!p || p.active === false) return { ok: false, msg: 'Produk pengganti tidak ditemukan / nonaktif.' };
    if (p.id === it.productId) return { ok: false, msg: 'Pilih produk yang BERBEDA sebagai pengganti.' };
    const qty = Math.max(1, parseInt(subQty, 10) || it.qty);
    if (p.stock < qty) return { ok: false, msg: `Stok pengganti tidak cukup (sisa ${p.stock}).` };
    it.sub = { productId: p.id, name: p.name, emoji: p.emoji, unit: p.unit,
      price: p.promoPrice || p.price, cost: p.costPrice, qty, note: (note || '').trim() || null };
    it.subState = 'pending'; it.subProposedAt = now();
    log(o, 'sub_propose', it, `Usulan pengganti: ${p.name} ×${qty} (${U.rp((p.promoPrice || p.price) * qty)}) — menunggu pelanggan`, by);
    App.db.save();
    return { ok: true, item: it };
  }
  /* tarik usulan (belum diputuskan pelanggan) */
  function withdrawSub(orderNo, idx, by){
    const o = byNo(orderNo);
    if (!o) return { ok: false, msg: 'Pesanan tidak ditemukan.' };
    const it = o.items[idx];
    if (!it || it.subState !== 'pending') return { ok: false, msg: 'Tidak ada usulan pengganti yang menunggu.' };
    log(o, 'sub_withdraw', it, `Usulan pengganti ${it.sub.name} ditarik`, by);
    delete it.sub; delete it.subState; delete it.subProposedAt;
    App.db.save();
    return { ok: true };
  }

  /* Keputusan pelanggan atas usulan pengganti (via halaman pelacakan) */
  function subDecision(orderNo, idx, decision, by){
    const o = byNo(orderNo);
    if (!o) return { ok: false, msg: 'Pesanan tidak ditemukan.' };
    const it = o.items[idx];
    if (!it || it.subState !== 'pending' || !it.sub) return { ok: false, msg: 'Tidak ada usulan yang menunggu keputusan.' };
    if (!canDecide(o)) return { ok: false, msg: 'Pesanan sudah dikirim — hubungi toko via WhatsApp.' };
    const s = S();
    const sub = it.sub;
    if (decision === 'approve'){
      const p2 = s.products.find(x => x.id === sub.productId);
      if (!p2 || p2.active === false) return { ok: false, msg: 'Produk pengganti sudah tidak tersedia — hubungi toko.' };
      if (p2.stock < sub.qty) return { ok: false, msg: `Stok pengganti tinggal ${p2.stock} — hubungi toko.` };
      /* stok: item asli kembali, pengganti keluar */
      returnStock(o, it, consumedOf(it), 'Diganti produk lain (disetujui pelanggan)', by);
      p2.stock -= sub.qty;
      s.movements.unshift({ id: U.uid(), productId: p2.id, delta: -sub.qty, type: 'order', ref: orderNo,
        note: `Substitusi dari ${it.name}`, by: by || 'pelanggan', at: now() });
      /* tukar item in-place; simpan snapshot item asli */
      it.subOriginal = { productId: it.productId, name: it.name, emoji: it.emoji, unit: it.unit, price: it.price, qty: it.qty };
      it.productId = sub.productId; it.name = sub.name; it.emoji = sub.emoji; it.unit = sub.unit;
      it.price = sub.price; it.cost = sub.cost; it.qty = sub.qty; it.subtotal = sub.price * sub.qty;
      it.substituteNote = sub.note;
      it.adjusted = false; delete it.actualQty; delete it.adjustAt;
      it.substituted = true; it.subApprovedAt = now();
      delete it.sub; delete it.subState; delete it.subProposedAt;
      o.adjusted = true;
      log(o, 'sub_approve', it, `Pelanggan menyetujui penggantian: ${it.subOriginal.name} → ${it.name} ×${it.qty}`, by);
      recalc(o);
      App.db.save();
      return { ok: true, item: it, total: o.total };
    }
    /* reject → item asli di-refund */
    returnStock(o, it, consumedOf(it), 'Pengganti ditolak pelanggan — item di-refund', by);
    it.cancelled = true;
    it.cancelReason = 'Pengganti ditolak — dana item dikembalikan';
    it.cancelAt = now();
    o.adjusted = true;
    log(o, 'sub_reject', it, `Pelanggan menolak pengganti ${sub.name} — item ${it.name} di-refund`, by);
    delete it.sub; delete it.subState; delete it.subProposedAt;
    recalc(o);
    App.db.save();
    return { ok: true, item: it, total: o.total };
  }

  /* ✖ Batalkan item (toko tidak bisa sediakan) — stok kembali, item refund */
  function cancelItem(orderNo, idx, by, reason){
    const o = byNo(orderNo);
    if (!o) return { ok: false, msg: 'Pesanan tidak ditemukan.' };
    if (!canAdjust(o)) return { ok: false, msg: 'Pesanan sudah dikirim/selesai — tidak bisa disesuaikan lagi.' };
    const it = o.items[idx];
    if (!it) return { ok: false, msg: 'Item tidak ditemukan.' };
    if (it.cancelled) return { ok: false, msg: 'Item sudah dibatalkan.' };
    returnStock(o, it, consumedOf(it), 'Item dibatalkan toko — refund', by);
    it.cancelled = true;
    it.cancelReason = (reason || '').trim() || 'Dibatalkan toko — dana item dikembalikan';
    it.cancelAt = now();
    if (it.subState === 'pending'){ delete it.sub; delete it.subState; delete it.subProposedAt; }
    o.adjusted = true;
    log(o, 'cancel_item', it, `Item dibatalkan: ${it.name} ×${it.qty} — ${it.cancelReason}`, by);
    recalc(o);
    App.db.save();
    return { ok: true, item: it, total: o.total };
  }

  /* ============================================================
     💰 KAS & LABA-RUGI (v0.13.0)
     Kas masuk otomatis dicatat SEKALI saat pesanan mencapai 'selesai'
     (semua metode pembayaran — total final setelah penyesuaian; POS
     langsung selesai saat dibuat). Pembatalan tidak mungkin setelah
     selesai (state machine) → tidak ada jalur kas dobel.
     Entri otomatis: source 'order'|'pos', kategori virtual 'penjualan',
     tidak bisa diedit/dihapus. Entri manual (CRUD di Admin → Keuangan)
     memakai kategori App.cfg.CASH_CATS. */
  function logCashIn(o, source){
    const s = S();
    if (!Array.isArray(s.cashflow)) s.cashflow = [];
    if (!o || o.cashLogged) return;
    o.cashLogged = true;
    s.cashflow.unshift({
      id: U.uid(), at: new Date().toISOString(), type: 'in', amount: o.total,
      category: 'penjualan', auto: true, source: source || 'order', ref: o.orderNo,
      note: `${o.orderNo} — ${o.customerName}${o.source === 'pos' ? ' (POS)' : o.source === 'subscription' ? ' (langganan)' : ''}`,
      by: 'sistem'
    });
  }
  /* waktu pesanan mencapai 'selesai' — dasar periode pendapatan laba-rugi */
  function settledAt(o){
    const h = (o.statusHistory || []).find(x => x.status === 'selesai');
    return h ? h.at : null;
  }

  return { create, createPosSale, byNo, canNext, transition, timeline, nextNo, confirmPayment, verifyPayment,
    /* modul produk segar (v0.12.0) */
    canAdjust, canDecide, isWeighable, effSubtotal, itemCharge, recalc,
    weighItem, proposeSub, withdrawSub, subDecision, cancelItem,
    /* kas & laba-rugi (v0.13.0) */
    logCashIn, settledAt,
    /* kuota slot pengiriman (v0.14.0) */
    slotQuotaOf, slotUsageToday };
})();
