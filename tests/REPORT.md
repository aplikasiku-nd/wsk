# Test Report — tests/ — AND-MKT-001

Eksekusi pengujian aktual dilakukan pada `dist/index.html` dengan browser headless (lihat `docs/14-test-report.md` untuk seluruh skenario PASS beserta bukti). File di folder ini:

| File | Isi |
|---|---|
| `formula-test.js` | Automated test formula inti (Node, tanpa dependensi) |
| `REPORT.md` | Ringkasan hasil eksekusi formula test |

Jalankan: `node tests/formula-test.js`

## Hasil eksekusi terbaru (2027-01-01, v0.15.0-alpha.1)

**67 PASS, 0 FAIL** (61 + 6 baru: F-17 PO/utang/opname) — termasuk seluruh kasus di bawah.

## Hasil eksekusi sebelumnya (2026-12-30, v0.9.1-alpha.1)

**36 PASS, 0 FAIL** — mencakup:
- F-01 unitPrice (promo ?? price) • F-02 subtotal • F-03 diskon kupon (minBuy, persen, maks, shipping)
- F-04 ongkir (pickup/flat/gratis/kupon) • F-05 total (kasus browser 101.700) • F-08 poin • F-09 nomor pesanan
- State machine pesanan (5 kasus) • anti-stok-negatif • COGS & margin
- **F-10 komisi marketplace** (gross × tarif%) • **F-11 settlement vendor** (net = gross − komisi − retur)
- **F-12 kupon flat tukar-poin** (dibatasi subtotal) • diskon paket langganan max(0, list − paket)
