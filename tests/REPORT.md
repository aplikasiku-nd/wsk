# Test Report — tests/ — AND-MKT-001

Eksekusi pengujian aktual dilakukan pada `dist/index.html` dengan browser headless (lihat `docs/14-test-report.md` untuk seluruh skenario PASS beserta bukti). File di folder ini:

| File | Isi |
|---|---|
| `formula-test.js` | Automated test formula inti (Node, tanpa dependensi) |
| `sync-test.js` | **(v0.7.5) Automated test sinkronisasi cloud** — memuat modul asli (config/db/sync) di VM Node + simulator server RPC yang mencerminkan `database/sync.sql` |
| `REPORT.md` | Ringkasan hasil eksekusi formula test |

Jalankan: `node tests/formula-test.js` • `node tests/sync-test.js`

## Hasil eksekusi sink-test (2026-12-31, v0.7.5)

**48 PASS, 0 FAIL** — 11 skenario:
- T1 boot perangkat baru: data turun dari cloud, sesi/keranjang perangkat tetap
- T2 setiap save() otomatis ter-push (debounce); snapshot tanpa session/carts/_sync; passphrase mengunci cloud
- T3 perubahan perangkat lain ditarik poll + toast + re-render; revisi sama = tanpa aksi
- T4 passphrase salah → 403 locked, data lokal tak tersentuh, push juga ditolak
- T5 edit lokal belum terkirim tidak ditimpa pull (last-writer-wins)
- T6 reset data → cloud ikut ter-reset, perangkat lain melihat hasil reset
- T7 cloud kosong → perangkat pertama menginisialisasi via poll
- T8 revisi monotonik (push dari perangkat basi tidak memundurkan revisi)
- T9 dirty lintas restart (perubahan pra-reload tetap terkirim)
- T10 validasi passphrase <8 karakter & toggle otomatis
- T11 snapshot _v lama ditolak (tidak merusak state lokal)

## Hasil eksekusi (2026-12-30, v0.7.4-alpha.1)

**36 PASS, 0 FAIL** — mencakup:
- F-01 unitPrice (promo ?? price) • F-02 subtotal • F-03 diskon kupon (minBuy, persen, maks, shipping)
- F-04 ongkir (pickup/flat/gratis/kupon) • F-05 total (kasus browser 101.700) • F-08 poin • F-09 nomor pesanan
- State machine pesanan (5 kasus) • anti-stok-negatif • COGS & margin
- **F-10 komisi marketplace** (gross × tarif%) • **F-11 settlement vendor** (net = gross − komisi − retur)
- **F-12 kupon flat tukar-poin** (dibatasi subtotal) • diskon paket langganan max(0, list − paket)
