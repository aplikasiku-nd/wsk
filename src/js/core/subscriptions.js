/* subscriptions.js — Paket Langganan Belanja (§17 master prompt):
   pelanggan berlangganan paket (harian/mingguan), dapat menjeda/melanjutkan/
   membatalkan, dan membuat pesanan dari paket kapan pun.
   Tukar poin loyalti → kupon (F-12). */
App.subs = (function(){
  const U = App.util;
  const S = () => App.db.state;

  function nextDelivery(freq, from = new Date()){
    const d = new Date(from);
    if (freq === 'harian') d.setDate(d.getDate() + 1);
    else if (freq === 'bulanan') d.setMonth(d.getMonth() + 1);
    else d.setDate(d.getDate() + 7); /* mingguan (default) */
    return d.toISOString();
  }
  function subscribe(packageId, note=''){
    const s = S();
    const me = App.auth.user();
    if (!me) return { ok: false, msg: 'Masuk dulu untuk berlangganan.' };
    const pk = s.packages.find(p => p.id === packageId && p.active);
    if (!pk) return { ok: false, msg: 'Paket tidak tersedia.' };
    const cust = s.customers.find(c => c.userId === me.id);
    if (!cust) return { ok: false, msg: 'Profil pelanggan tidak ditemukan.' };
    if (s.subscriptions.some(x => x.customerId === cust.id && x.packageId === pk.id && x.status === 'aktif'))
      return { ok: false, msg: 'Kamu sudah berlangganan paket ini.' };
    s.subscriptions.push({ id: U.uid(), packageId: pk.id, customerId: cust.id,
      customerName: cust.name, address: cust.address || '', note: note.slice(0, 120),
      status: 'aktif', startedAt: new Date().toISOString(),
      nextDeliveryAt: nextDelivery(pk.frequency), ordersCreated: 0 });
    App.auth.notify('admin', 'Langganan baru 📅', `${cust.name} berlangganan ${pk.name} (${pk.frequency}).`, '📅');
    App.auth.audit('subscription_create', `${cust.name} → ${pk.name} (${pk.frequency})`);
    App.db.save();
    return { ok: true };
  }
  function setStatus(subId, status){
    const s = S();
    const sub = s.subscriptions.find(x => x.id === subId);
    if (!sub) return { ok: false, msg: 'Langganan tidak ditemukan.' };
    if (!['aktif', 'jeda', 'batal'].includes(status)) return { ok: false, msg: 'Status tidak valid.' };
    sub.status = status;
    if (status === 'batal') sub.cancelledAt = new Date().toISOString();
    if (status === 'aktif') sub.nextDeliveryAt = nextDelivery(s.packages.find(p => p.id === sub.packageId).frequency);
    App.auth.audit('subscription_' + status, `${sub.customerName}: langganan → ${status}`);
    App.db.save();
    return { ok: true };
  }
  function mine(){
    const me = App.auth.user();
    if (!me) return [];
    const s = S();
    const cust = s.customers.find(c => c.userId === me.id);
    if (!cust) return [];
    return s.subscriptions.filter(x => x.customerId === cust.id);
  }
  /* buat pesanan dari paket — item divalidasi stok & snapshot harga seperti biasa */
  function orderNow(subId, deliveryMethod, deliverySlot, paymentMethod){
    const s = S();
    const sub = s.subscriptions.find(x => x.id === subId);
    if (!sub || sub.status === 'batal') return { ok: false, msg: 'Langganan tidak aktif.' };
    const pk = s.packages.find(p => p.id === sub.packageId);
    if (!pk) return { ok: false, msg: 'Paket tidak ditemukan.' };
    const me = App.auth.user();
    const cust = s.customers.find(c => c.id === sub.customerId);
    /* validasi stok paket */
    for (const it of pk.items){
      const p = s.products.find(x => x.id === it.productId);
      if (!p || !p.active || p.stock < it.qty) return { ok: false, msg: 'Stok komponen paket tidak mencukupi.' };
    }
    const items = pk.items.map(it => {
      const p = s.products.find(x => x.id === it.productId);
      const unitPrice = p.promoPrice || p.price;
      return { productId: p.id, name: p.name, emoji: p.emoji, unit: p.unit, qty: it.qty,
        price: unitPrice, cost: p.costPrice, subtotal: unitPrice * it.qty, note: 'paket ' + pk.name, vendorId: p.vendorId || null };
    });
    /* harga paket ≤ total komponen (diskon paket) */
    const subtotal = pk.price;
    const listPrice = items.reduce((t, i) => t + i.subtotal, 0);
    const deliveryFee = deliveryMethod === 'pickup' ? 0 : (subtotal >= s.settings.delivery.freeOngkirMin ? 0 : s.settings.delivery.flatFee);
    const total = subtotal + deliveryFee;
    const orderNo = App.orders.nextNo();
    const now = new Date().toISOString();
    const order = {
      id: U.uid(), orderNo, customerId: cust.id, customerName: cust.name, phone: cust.phone || (me ? me.phone : ''),
      address: sub.address || (cust.address || ''), note: 'LANGGANAN: ' + pk.name + (sub.note ? ' — ' + sub.note : ''),
      deliveryMethod, deliverySlot: deliverySlot || '-', items, subtotal, discountTotal: Math.max(0, listPrice - subtotal),
      couponCode: null, deliveryFee, serviceFee: 0, total,
      paymentMethod, paymentStatus: paymentMethod === 'cod' ? 'menunggu' : 'menunggu',
      status: paymentMethod === 'transfer' ? 'menunggu_pembayaran' : 'menunggu_konfirmasi', source: 'subscription',
      statusHistory: [{ status: 'draft', at: now, by: cust.name, note: 'Dibuat dari langganan ' + pk.name },
                     { status: paymentMethod === 'transfer' ? 'menunggu_pembayaran' : 'menunggu_konfirmasi', at: now, by: cust.name, note: 'Pesanan paket' }],
      createdAt: now, pointsEarned: Math.floor(total / App.cfg.LOYALTY_DIVISOR)
    };
    s.orders.push(order);
    for (const it of items){
      const p = s.products.find(x => x.id === it.productId);
      p.stock -= it.qty;
      s.movements.unshift({ id: U.uid(), productId: p.id, delta: -it.qty, type: 'order', ref: orderNo, note: 'Pesanan langganan', by: cust.name, at: now });
    }
    sub.ordersCreated++;
    sub.nextDeliveryAt = nextDelivery(pk.frequency);
    cust.orders++; cust.spend += total; cust.points += order.pointsEarned;
    App.auth.notify('admin', 'Pesanan langganan ' + orderNo, `${cust.name} • ${pk.name} • ${U.rp(total)}`, '📅');
    App.db.save();
    return { ok: true, orderNo };
  }

  /* ---------- tukar poin loyalti → kupon (F-12) ---------- */
  function redeemPoints(choiceIdx){
    const s = S();
    const me = App.auth.user();
    if (!me) return { ok: false, msg: 'Masuk dulu.' };
    const cust = s.customers.find(c => c.userId === me.id);
    if (!cust) return { ok: false, msg: 'Profil pelanggan tidak ditemukan.' };
    const opt = App.cfg.LOYALTY_REDEEM[choiceIdx];
    if (!opt) return { ok: false, msg: 'Pilihan tidak valid.' };
    if (cust.points < opt.points) return { ok: false, msg: `Poin kamu ${cust.points} — butuh ${opt.points}.` };
    const code = 'POIN' + Math.random().toString(36).slice(2, 6).toUpperCase();
    s.settings.coupons.push({ code, type: 'flat', value: opt.value, max: 0, minBuy: 0, active: true, used: 0,
      note: `Tukar ${opt.points} poin — potongan ${U.rp(opt.value)}` });
    cust.points -= opt.points;
    App.db.save();
    App.auth.audit('loyalty_redeem', `${cust.name}: ${opt.points} poin → kupon ${code} (${U.rp(opt.value)})`);
    return { ok: true, code, sisaPoin: cust.points };
  }
  return { nextDelivery, subscribe, setStatus, mine, orderNow, redeemPoints };
})();
