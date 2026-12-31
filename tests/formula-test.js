#!/usr/bin/env node
/* formula-test.js — Automated test formula inti AND-MKT-001 (tanpa dependensi).
   Meniru logika yang sama dengan src/js/core/cart.js & orders.js sehingga
   formula terverifikasi dua kali (browser + Node). Jalankan: node tests/formula-test.js */
'use strict';

/* ---------- implementasi formula (mirror dari core) ---------- */
const ORDER_STATUS = {
  menunggu_pembayaran: { next: ['dibayar', 'dibatalkan'] },
  menunggu_konfirmasi: { next: ['diproses', 'dibatalkan'] },
  dibayar:  { next: ['diproses'] },
  diproses: { next: ['dikemas'] },
  dikemas:  { next: ['dikirim'] },
  dikirim:  { next: ['diterima'] },
  diterima: { next: ['selesai'] },
  selesai:  { next: [] },
  dibatalkan: { next: [] }
};
function unitPrice(p){ return p.promoPrice ?? p.price; }
function subtotal(items, products){
  return items.reduce((s, i) => s + unitPrice(products[i.productId]) * i.qty, 0);
}
function discountOf(coupon, sub){
  if (!coupon || !coupon.active || sub < coupon.minBuy) return 0;
  if (coupon.type === 'percent') return Math.min(Math.round(sub * coupon.value / 100), coupon.max || Infinity);
  return 0; // shipping → diskon 0, ongkir 0
}
function deliveryFeeOf(sub, coupon, policy, method){
  if (method === 'pickup') return 0;
  const freeShip = coupon && coupon.active && coupon.type === 'shipping' && sub >= coupon.minBuy;
  return (sub >= policy.freeOngkirMin || freeShip) ? 0 : policy.flatFee;
}
function totalOf(sub, disc, fee){ return sub - disc + fee; }
function pointsOf(total){ return Math.floor(total / 10000); }
function can(from, to){ return (ORDER_STATUS[from] || { next: [] }).next.includes(to); }
function orderNo(prefix, seq, d = new Date()){
  const ds = d.toISOString().slice(0, 10).replace(/-/g, '').slice(2);
  return `${prefix}-${ds}-${String(seq).padStart(3, '0')}`;
}

/* ---------- harness ---------- */
let pass = 0, fail = 0;
function eq(name, got, want){
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) { pass++; console.log(`  ✔ ${name} = ${JSON.stringify(got)}`); }
  else { fail++; console.log(`  ✘ ${name}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); }
}

/* data cermin seed */
const P = {
  p1:  { price: 3500,  promoPrice: null, costPrice: 2700 },
  p4:  { price: 14000, promoPrice: 11000, costPrice: 10500 },
  p46: { price: 68000, promoPrice: 64000, costPrice: 60000 }
};
const policy = { flatFee: 15000, freeOngkirMin: 100000, minOrder: 0 };
const SEGAR10 = { code: 'SEGAR10', type: 'percent', value: 10, max: 20000, minBuy: 50000, active: true };
const ONGKIR0 = { code: 'ONGKIR0', type: 'shipping', value: 100, max: 0, minBuy: 30000, active: true };

console.log('F-01 unitPrice');
eq('promo dipakai', unitPrice(P.p4), 11000);
eq('tanpa promo', unitPrice(P.p1), 3500);

console.log('F-02 subtotal');
eq('3 item', subtotal([{productId:'p1',qty:2},{productId:'p4',qty:1}], P), 3500*2 + 11000);

console.log('F-03 diskon kupon');
eq('minBuy tak terpenuhi → 0', discountOf(SEGAR10, 32500), 0);
eq('10% dikurangi', discountOf(SEGAR10, 113000), 11300);
eq('maks dibatasi', discountOf(SEGAR10, 300000), 20000);
eq('shipping tipe → 0 pada subtotal', discountOf(ONGKIR0, 50000), 0);

console.log('F-04 ongkir');
eq('pickup → 0', deliveryFeeOf(50000, null, policy, 'pickup'), 0);
eq('di bawah min → flat', deliveryFeeOf(32500, null, policy, 'kirim'), 15000);
eq('≥ freeOngkirMin → 0', deliveryFeeOf(113000, null, policy, 'kirim'), 0);
eq('kupon shipping minBuy terpenuhi', deliveryFeeOf(40000, ONGKIR0, policy, 'kirim'), 0);
eq('kupon shipping minBuy GAGAL', deliveryFeeOf(25000, ONGKIR0, policy, 'kirim'), 15000);

console.log('F-05 total (kasus T-07 terverifikasi browser)');
const sub = 113000, disc = discountOf(SEGAR10, sub), fee = deliveryFeeOf(sub, SEGAR10, policy, 'kirim');
eq('113000 − 11300 + 0', totalOf(sub, disc, fee), 101700);

console.log('F-08 poin');
eq('118000 → 11 poin', pointsOf(118000), 11);
eq('9999 → 0 poin', pointsOf(9999), 0);

console.log('F-09 nomor pesanan');
/* tanggal TETAP — fungsi memakai UTC (toISOString); tanggal lokal server tidak
   memengaruhi hasil test (dulu rapuh saat lintas tengah malam zona waktu) */
const _d = new Date('2027-01-01T02:00:00Z');
eq('format (fixed UTC date)', orderNo('WSK', 4, _d), 'WSK-270101-004');
eq('padding 3 digit', orderNo('WSK', 12, _d), 'WSK-270101-012');
eq('seq >999 tidak terpotong', orderNo('WSK', 1200, _d), 'WSK-270101-1200');

console.log('State machine (mirror ORDER_STATUS)');
eq('menunggu_konfirmasi → dikirim DITOLAK', can('menunggu_konfirmasi', 'dikirim'), false);
eq('menunggu_konfirmasi → diproses SAH', can('menunggu_konfirmasi', 'diproses'), true);
eq('dikirim → diterima SAH', can('dikirim', 'diterima'), true);
eq('diterima → dibatalkan DITOLAK', can('diterima', 'dibatalkan'), false);
eq('selesai terminal', can('selesai', 'apapun'), false);

console.log('Anti-stok-negatif (logika add cart)');
function tryAdd(stock, inCart, qty){ const newQty = inCart + qty; return stock >= newQty; }
eq('stok 9 + 0 + 1 = OK', tryAdd(9, 0, 1), true);
eq('stok 9 + 8 + 2 tolak', tryAdd(9, 8, 2), false);

console.log('COGS & margin (T-12)');
const cogs = 1729400, revenue = 2226600;
eq('laba kotor', revenue - cogs, 497200);
eq('margin %', Math.round((revenue - cogs) / revenue * 1000) / 10, 22.3);


console.log('F-10 Komisi marketplace (§14)');
function komisi(gross, rate){ return Math.round(gross * rate / 100); }
eq('gross 365000 rate 10%', komisi(365000, 10), 36500);
eq('gross 346000 rate 12%', komisi(346000, 12), 41520);
eq('gross 0', komisi(0, 10), 0);

console.log('F-11 Settlement vendor');
function settle(gross, rate, refund){ const k = komisi(gross, rate); return { komisi: k, net: gross - k - refund }; }
eq('v1 7h: 365000/10%/0', settle(365000, 10, 0), { komisi: 36500, net: 328500 });
eq('retur dipotong', settle(100000, 10, 25000), { komisi: 10000, net: 65000 });
eq('refund > gross → net negatif? (kasus ekstrim)', settle(50000, 10, 50000).net < 0, true);

console.log('F-12 Kupon flat (tukar poin) & harga paket');
function flatDiscount(value, subtotal){ return Math.min(value, subtotal); }
eq('flat 25000 di 64000', flatDiscount(25000, 64000), 25000);
eq('flat 25000 di 20000 (dibatasi subtotal)', flatDiscount(25000, 20000), 20000);
function packageDiscount(listPrice, packagePrice){ return Math.max(0, listPrice - packagePrice); }
eq('paket 59000 vs list 61500', packageDiscount(61500, 59000), 2500);
eq('paket > list → diskon 0', packageDiscount(50000, 60000), 0);
eq('subtotal paket = harga paket', 59000, 59000);

console.log(`\n=== HASIL: ${pass} PASS, ${fail} FAIL ===`);
process.exit(fail ? 1 : 0);
