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


## F-13 — Charge timbangan aktual (Modul Produk Segar, baru v0.12.0)
```
itemTimbang : charge = price × min(actualQty, qty)
```
Berat/jumlah aktual yang diserahkan saat pengemasan. **Kelebihan timbangan TIDAK ditagih** (maks bayar = qty pesanan — kelebihan jadi bonus pelanggan); kekurangan dihitung proporsional. Stok & mutasi gudang menyesuaikan selisih fisik (`delta = actualQty − qtySemula`, tipe mutasi *penyesuaian*). Hanya untuk satuan timbang (`WEIGHT_UNITS`: kg/liter/gram).
**Contoh**: Ikan Nila 2 kg × Rp38.000, aktual 1,7 kg → `38.000 × min(1,7; 2) = Rp64.600` (hemat Rp11.400; stok kembali +0,3 kg).

## F-14 — Subtotal efektif item (timbang / diganti / dibatalkan)
```
effSubtotal(item):
  cancelled                      → 0   (refund)
  adjusted (timbang)             → price × min(actualQty, qty)
  lainnya (termasuk hasil swap)  → subtotal item
```
Penggantian disetujui pelanggan → item ditukar *in-place* (field item = produk pengganti; snapshot asli di `subOriginal`), sehingga subtotal item sudah bernilai baru. **Contoh**: item dibatalkan Rp38.000 → eff 0; hasil ganti Susu UHT ×1 Rp21.000 → eff 21.000.

## F-15 — Hitung ulang total setelah penyesuaian
```
subtotal_baru = Σ effSubtotal(item)
discount      = dievaluasi ulang dari kupon aktif (percent: min(round(sub×value/100), max);
                 flat: min(value, sub); syarat minBuy dicek ulang → tak terpenuhi = 0)
total         = subtotal_baru − discount + ongkir + serviceFee
```
**Ongkir TIDAK dikenakan ulang** (tetap perhitungan awal — pelanggan tidak dikenakan ongkir ulang karena penyesuaian; kupon gratis-ongkir tetap berlaku). Poin loyalti pesanan tidak diubah.
**Contoh verifikasi aktual**: item {nila timbang 64.600; sayur 7.000; daging refund 0} → subtotal 71.600… kasus uji: {12.880 + 7.000 + 0} → subtotal 19.880, kupon SEGAR10 (min 50rb) tak terpenuhi → diskon 0, ongkir 15.000 → total 34.880.

## F-16 — Laba-Rugi & Arus Kas (keuangan dasar, baru v0.13.0)
```
kasAuto  : saat pesanan → 'selesai' (sekali; flag cashLogged):
           cashflow.unshift({ type:'in', amount: total_final, auto:true })
pnlManual: hanya kategori ber-flag pnl (CASH_CATS)
pendapatanLain = Σ kas masuk manual (pnl)      — modal TIDAK dihitung
beban          = Σ kas keluar manual (pnl)     — pembelian dagang TIDAK
                                                              (sudah terhitung lewat HPP saat barang terjual)
labaKotor = pendapatanPenjualan − HPP          (HPP efektif F-14: berat aktual, refund = 0)
labaBersih = labaKotor + pendapatanLain − beban
arusKasBersih = Σ semua kas masuk − Σ semua kas keluar  (termasuk modal & pembelian)
periode   : pendapatan penjualan mengikuti waktu pesanan mencapai 'selesai'
```
**Contoh verifikasi aktual**: penjualan 2.226.600, HPP 1.729.400 → laba kotor 497.200; manual: jual-luar 50.000 (pnl), modal 1.000.000 (bukan), operasional 150.000 (pnl), belanja 800.000 (bukan) → laba bersih **397.200**; arus kas bersih = (2.226.600+50.000+1.000.000 masuk hanya manual 1.050.000) — contoh uji: masuk 1.050.000 − keluar 950.000 = **100.000**.
**Pembatalan tidak menyentuh kas** — state machine tidak mengizinkan batal setelah selesai, sehingga tidak ada jalur kas dobel.

## F-17 — Purchase Order, utang supplier & opname (v0.15.0)
```
totalPO  = Σ qtyᵢ × hargaBeliᵢ
utang    = Σ totalPO di mana (status = 'diterima' DAN paid = false)   — draft tidak dihitung
lunas    : kas keluar OTOMATIS di Buku Kas, kategori 'belanja' (pnl:false —
           biaya dagang sudah terhitung lewat HPP; F-16), entri auto terkunci
terima   : stok += qty per item; mutasi type 'purchase'; harga pokok produk
           opsional diperbarui = hargaBeli terakhir (costPrice)
opname   : selisih = round((fisik − sistem) × 1000) / 1000
           bila "sesuaikan stok": p.stock = fisik; mutasi 'adjust' ref OPNAME
transfer : stok utama TIDAK berubah (delta 0, catatan rute) — keputusan D-6
```
**Contoh verifikasi aktual**: PO beras 10×62.000 + gula 20×15.500 = **930.000** (utang); diterima + lunas → kas keluar 930.000 kategori belanja (non-P&L); opname telur fisik 12 vs sistem 60 → selisih **−48** → stok 12 + mutasi penyesuaian.
