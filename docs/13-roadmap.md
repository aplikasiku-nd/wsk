# Roadmap — AND-MKT-001 (sesuai master prompt §30)

Status per 2026-12-30. Setiap fase harus menghasilkan source code, dokumentasi, bukti pengujian, daftar temuan, dan status kesiapan yang dapat diverifikasi.

## Phase 1 — Foundation ✅ SELESAI (build ini)
- ✅ Business requirement (docs/02) & SRS (docs/03)
- ✅ System architecture (docs/04) & feature matrix
- ✅ Dynamic branding (docs/06) — terverifikasi T-14
- ✅ Authentication + RBAC 5 role (deny-by-default)
- ✅ Application configuration engine (8 feature flags)

## Phase 2 — MVP ✅ SELESAI (build ini)
- ✅ Customer storefront lengkap (beranda, katalog 65 produk, detail, wishlist)
- ✅ Shopping cart + kupon + catatan
- ✅ Checkout (COD/transfer, slot, pickup) — guest OK
- ✅ Order management + state machine + pelacakan
- ✅ Inventory dasar (mutasi, adjustment, peringatan)
- ✅ Admin dashboard (KPI, laporan, ekspor CSV)
- ✅ Audit trail
- ⏳ Database design → SQL DRAFT `database/` (implementasi Supabase = fase 3)

## Phase 3 — Business Operation 🚧 SEBAGIAN (v0.2.0-alpha.1)
- ✅ **Kasir POS** (tunai + kembalian + struk, stok terintegrasi)
- ✅ **Manajemen Pengelola** (CRUD akun + role + reset sandi + matriks izin)
- ✅ **Kategori CRUD** + ubah cepat stok/harga
- ✅ **Pengaturan logo gambar + preset warna + tema terang/gelap**
- ✅ **Integrasi Supabase: uji koneksi + status + impor produk read-only**
- ✅ **Manajemen Website (mini-CMS)**: hero, fitur, pengumuman, tentang/SEO
- ✅ **CRUD rekening transfer & slot pengiriman** + **riwayat pelanggan**
- ✅ **Kesiapan GitHub**: README/LICENSE/CI/CONTRIBUTING/SECURITY + git repo
- ✅ **Menu Hari Ini & Resep Masak (v0.10.0)**: rotasi harian, video YouTube via URL, bahan terhubung produk, Beli Semua Bahan + **notifikasi WhatsApp otomatis ke Owner (Fonnte)**
- ✅ **Realtime + Backup Cloud (v0.11.0)**: event realtime Supabase (pembaruan instan antar perangkat), backup otomatis 30 versi + pemulihan dari admin, fallback tick 20 dtk, SQL tervalidasi 27/27 di PostgreSQL asli
- ✅ **Bahan resep persis video + "belum tersedia" + Video Masak Lainnya (v0.11.1)**: label bahan sesuai video terhubung produk toko, bahan yang belum dijual tampil "belum tersedia" (tidak ikut keranjang), strip video masak lain di beranda/resep/detail
- ⏳ Procurement & supplier management
- ⏳ Warehouse multi-lokasi + transfer + opname FIFO/FEFO
- ⏳ Fresh product module lanjutan (berat aktual, toleransi, substitusi)
- ⏳ Finance (kas, laba-rugi, utang supplier) — formula registry siap
- ⏳ Promotion lanjutan (flash terjadwal, bundling, loyal tingkat)

## Phase 4 — Marketplace Expansion 🚧 SEBAGIAN (v0.4.0-alpha.1)
- ✅ **Multi Vendor penuh (§14)**: manajemen vendor + status tervalidasi, pendaftaran mitra publik (`#/mitra`), portal vendor (role vendor), settlement & komisi (hitung → draft → dibayar), badge & koordinasi multi-mitra di storefront, snapshot vendorId per item
- ✅ **Langganan belanja (§17)**: paket harian/mingguan/bulanan + jeda/lanjut/batal + pesan dari paket (v0.5.0)
- ✅ **Loyalti tukar poin** → kupon flat (v0.5.0)
- ✅ **Pembayaran QRIS + transfer berfungsi** (v0.6.0): kode QR QRIS mandiri (encoder terverifikasi), konfirmasi pelanggan + bukti, verifikasi admin — **alur manual lengkap aktif**
- ⏳ Gateway otomatis (Midtrans/Xendit webhook): menunggu akun merchant nyata (KYC Owner)
- ⏳ Logistics integration (map/geocoding — perlu persetujuan Owner biaya)

## Phase 5 — Business Intelligence
- Advanced analytics, demand forecasting, reorder recommendation, segmentasi, waste reduction

## Phase 6 — Production Readiness
- Security hardening, performance, backup/restore drill, UAT Owner, dokumentasi final, Quality Gate, release approval

## Keputusan & asumsi tercatat (decision/assumption log ringkas)

| # | Keputusan | Alasan (aman & reversibel) |
|---|---|---|
| D-1 | MVP offline localStorage dengan adapter data | memungkinkan verifikasi fungsional cepat; ganti ke Supabase tanpa ubah UI |
| D-2 | Single Vendor sebagai default (flag multiVendor off) | sesuai §33 master prompt |
| D-3 | Emoji sebagai ikon produk | nol aset biner; siap ganti Storage URL |
| D-4 | Rupiah integer tanpa desimal | kebiasaan pasar; menghindari float error |
| D-5 | Kupon tipe percent & shipping dulu | diskon nominal mudah ditambah (struktur sama) |

**Eskalasi ke Owner yang menunggu keputusan**: harga langganan layanan (map/logistics berbayar), tarif komisi multi-vendor, penyedia payment gateway, target tanggal rilis produksi.
