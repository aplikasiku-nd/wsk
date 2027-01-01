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
      deliveryMethod, deliverySlot, items, subtotal: t.subtotal, discountTotal: discount,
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
    o.statusHistory.push({ status: to, at: new Date().toISOString(), by: me ? me.name : 'pelanggan', note });
    if (to === 'dibayar') o.paymentStatus = 'diterima';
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
  return { create, createPosSale, byNo, canNext, transition, timeline, nextNo, confirmPayment, verifyPayment };
})();
