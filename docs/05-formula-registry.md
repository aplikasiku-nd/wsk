# Formula Registry — AND-MKT-001

> Status DRAFT — semua formula di bawah adalah rancangan awal yang memerlukan validasi Owner sebelum dipakai sebagai kebijakan produksi (master prompt §27). Implementasi ada di `src/js/core/cart.js` (fungsi `totals()`) dan `src/js/core/orders.js` (fungsi `create()`).

## F-01 — Harga satuan efektif
```
unitPrice = promoPrice ?? price
```
Promo menggantikan harga normal per unit. **Contoh**: Wortel `price=14000, promoPrice=11000` → unitPrice `11000`.

## F-02 — Subtotal
```
subtotal = Σ qtyᵢ × unitPriceᵢ
```

## F-03 — Diskon kupon
```
percent  : discount = min( round(subtotal × value/100), max )
shipping : discount = 0 pada subtotal; ongkir = 0
syarat   : subtotal ≥ minBuy (kupon aktif saja)
```
**Contoh**: subtotal 113.000, kupon SEGAR10 (10%, maks 20.000) → `min(11.300, 20.000) = 11.300`.

## F-04 — Ongkir
```
pickup                                  → 0
subtotal ≥ freeOngkirMin ATAU kupon shipping → 0
lainnya                                 → flatFee
```
**Contoh**: flatFee 15.000, freeOngkirMin 100.000, subtotal 113.000 → ongkir `0`.

## F-05 — Total bayar
```
total = subtotal − discount + deliveryFee + serviceFee
serviceFee = 0 (fase ini; belum ada biaya layanan)
```
**Contoh verifikasi aktual (T-07)**: 113.000 − 11.300 + 0 = `101.700` ✓

## F-06 — Laba kotor (dashboard/laporan)
```
COGS per order = Σ qtyᵢ × costᵢ (harga modal snapshot saat pesanan)
gross = revenue − COGS     |     gross margin = gross / revenue × 100%
```
**Contoh**: revenue 2.226.600, COGS 1.729.400 → gross 497.200, margin 22,5%.

## F-07 — AOV
```
AOV = revenue / jumlahPesananValid      (pesanan dibatalkan dikeluarkan)
```

## F-08 — Poin loyalti
```
points = floor(total / 10.000)
```
**Contoh**: total 118.000 → `11 poin`.

## F-09 — Nomor pesanan
```
orderNo = PREFIX-YYMMDD-NNN     (NNN = urutan pesanan hari itu, mulai 001)
```
**Contoh**: `WSK-261229-004`.

## Penanganan kasus khusus (sudah diimplementasikan)

| Kasus | Perlakuan |
|---|---|
| Pembagian nol (AOV/margin saat belum ada pesanan) | guard `length ? … : 0` |
| Stok tidak cukup saat add/checkout | tolak dengan pesan stok tersisa |
| Stok negatif via adjustment | ditolak (`stock + delta < 0`) |
| Harga promo ≥ harga jual | ditolak di form produk |
| Pembatalan | stok dikembalikan + movement `return` tercatat |
| Kupon min. belanja tidak terpenuhi | kupon ditolak dengan pesan |
| Duplikat kode kupon | ditolak |
| Harga dari frontend | **tidak dipercaya** — dihitung ulang dari master produk saat `create()` |

## Acceptance criteria (terverifikasi di `tests/REPORT.md`)

- [x] T-07: total = subtotal − diskon + ongkir ✔ tepat rupiah
- [x] T-08: kupon min. belanja ditolak sebelum syarat terpenuhi
- [x] T-05/T-06: transisi status hanya melalui jalur sah, lompatan ditolak
- [x] T-04: stok berkurang saat pesanan, kembali saat retur, tidak pernah negatif
- [x] T-12: laba kotor/margin/AOV dihitung dari transaksi aktual


## F-10 — Komisi marketplace (§14, baru v0.4.0)
```
komisi = round(gross_vendor × tarif% / 100)
```
Tarif per vendor (Manajemen Vendor). **Contoh**: gross 365.000, tarif 10% → 36.500.

## F-11 — Settlement & payout vendor
```
gross   = Σ subtotal item vendor pada periode (pesanan valid; dibatalkan → dihitung sebagai retur)
net     = gross − komisi − retur
```
**Contoh verifikasi aktual**: v1 7 hari: gross 365.000, komisi 36.500, retur 0 → net 328.500. Draft duplicate periode-sama diganti saat generate ulang. 'Dibayar' menandai paidAt + audit + notifikasi vendor.

