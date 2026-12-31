# AND-MKT-001 — Warung Sayur Kita

**Universal Marketplace & E-Commerce Management System**
Aplikasiku.ND • Kode Aplikasi: AND-MKT-001 • Versi: v0.9.1-alpha.1 • Status: DRAFT

Marketplace sayur, buah, sembako, dan kebutuhan rumah tangga yang **configurable, modular, rebrandable** — dirancang sebagai *Universal Marketplace Engine* yang dapat dipakai ulang untuk jenis usaha lain tanpa membangun ulang aplikasi (lihat `docs/07-reuse`).

> ⚠️ **Status DEMO / DRAFT**: build ini berjalan **offline penuh** dengan data sintetis tersimpan di browser (localStorage). Backend Supabase berada pada tahap desain (lihat `database/` untuk SQL DRAFT). Tidak ada integrasi pembayaran nyata pada fase ini — sesuai master prompt §12: *"Jangan mengklaim integrasi pembayaran aktif sebelum konfigurasi dan pengujian aktual selesai."*

---

## 🚀 Cara Menjalankan

**Cara 1 — buka langsung:** buka `dist/index.html` di browser modern (Chrome/Edge/Firefox). Semua CSS/JS sudah digabung dalam satu file — tidak perlu server.

**Cara 2 — serve lokal (disarankan, untuk PWA):**
```bash
cd and-mkt-001
python3 -m http.server 8080 --directory dist
# buka http://localhost:8080
```

**Build ulang dari sumber modular:**
```bash
python3 build.py   # menggabungkan src/ → dist/index.html + menyalin PWA
```

## 👤 Akun Demo

| Role | Email | Sandi |
|---|---|---|
| Owner | `owner@warungsayurkita.id` | `sayur123` |
| Admin | `admin@warungsayurkita.id` | `sayur123` |
| Kasir | `kasir@warungsayurkita.id` | `sayur123` |
| Gudang | `gudang@warungsayurkita.id` | `sayur123` |
| Pelanggan | `budi@contoh.id` | `sayur123` |

Checkout sebagai **tamu** juga didukung (dapat dimatikan di Pengaturan → Bisnis).

## ✨ Fitur (Phase 1 Foundation + Phase 2 MVP)

**Storefront pelanggan (mobile-first):**
- Beranda: hero, kategori, flash sale, terlaris, produk baru
- Katalog: 65 produk, filter kategori, pencarian, 6 mode pengurutan
- Detail produk: promo, grade, tanggal panen, kedaluwarsa, produk serupa, tanya via WhatsApp
- Keranjang: kuantitas, catatan per item, kupon, estimasi ongkir
- Checkout: data penerima, diantar/ambil di toko, slot pengiriman, COD/transfer, konfirmasi
- Pelacakan pesanan: timeline 8 status + histori, konfirmasi "pesanan diterima"
- Wishlist, notifikasi, bantuan/FAQ, halaman sukses, PWA manifest + service worker

**Dashboard pengelola — baru v0.2.0:**
- **Kasir POS**: penjualan tunai langsung (hitung kembalian, struk cetak, stok terintegrasi)
- **Manajemen Pengelola**: CRUD akun & role, aktif/nonaktif, reset sandi, matriks izin
- **Kelola Kategori** (CRUD) + **ubah cepat stok/harga** produk (⚡)
- **Pengaturan → Tampilan**: unggah logo gambar, 6 preset warna, tema terang/gelap/sistem
- **Integrasi Supabase**: uji koneksi nyata + status + impor produk read-only

**Dashboard pengelola — baru v0.7.0:**
- **Upload gambar produk** (form Tambah/Edit Produk): pratinjau + hapus gambar, otomatis diperkecil & dikompresi (maks 900 px JPEG); tampil di katalog, detail, keranjang, POS, dashboard, laporan, dan snapshot item pesanan
- **CRUD pelengkap semua menu**: Detail + Hapus produk (dengan proteksi riwayat pesanan) • Tambah/Edit/Hapus pelanggan • Edit/Hapus kupon • Detail/Hapus akun pengelola (proteksi self, owner terakhir, akun vendor) • Hapus vendor • Hapus paket & catatan langganan • Hapus pesanan dibatalkan • Hapus draft settlement

**Dashboard pengelola:**
- **Dashboard**: KPI (penjualan hari ini, GMV, AOV, laba kotor, margin, repeat rate, stok menipis, kedaluwarsa), grafik 7 hari (SVG), pesanan terbaru
- **Pesanan**: filter status, pencarian, pagination, detail modal, aksi transisi status tervalidasi, cetak invoice, ekspor CSV
- **Produk**: CRUD penuh + **upload gambar** (harga modal/promo, satuan, grade, panen/kedaluwarsa, flash/badge), aktif/nonaktif, detail (view), hapus permanen (dengan proteksi)
- **Inventori**: KPI nilai persediaan, stok masuk/keluar + alasan, mutasi stok, peringatan
- **Pelanggan**: segmen loyal/repeat/baru, total belanja, poin
- **Promosi**: kelola kupon (persen/ongkir, min. belanja, batas), ringkasan flash sale
- **Laporan**: penjualan per periode (7/30/90/365 hari), per hari, terlaris, ekspor CSV
- **Pengaturan**: **Dynamic Branding** (nama, logo, tagline, 3 warna, kontak → live preview + apply ke seluruh aplikasi), Business Configuration Engine (8 feature flags, kebijakan ongkir/order), backup/restore JSON, reset data
- **Log Aktivitas**: audit trail semua aksi penting

**Keamanan & arsitektur:**
- RBAC 5 role (owner/admin/kasir/gudang/customer) — **deny-by-default**, matrix per halaman
- Kalkulasi total dihitung ulang saat pembuatan pesanan (server-side-style, tidak mempercayai angka frontend)
- Snapshot harga saat pemesanan, transisi status divalidasi terhadap daftar `next` yang sah
- Stok: tidak bisa negatif, tidak bisa oversell, retur otomatis saat pembatalan, semua mutasi tercatat

## 📁 Struktur

```
and-mkt-001/
├── build.py               # build script (gabung src/ → dist/)
├── src/
│   ├── index.template.html
│   ├── css/               # base, storefront, admin (3 file modular)
│   └── js/
│       ├── core/          # util, config, db, seed, auth, ui, cart, orders, router
│       ├── storefront/    # chrome, pcard, home, catalog, cart, checkout, orders, account…
│       └── admin/         # layout, dashboard, orders, products, inventory, customers…
├── dist/                  # BUILD: index.html self-contained + PWA
├── pwa/                   # manifest, service worker, ikon
├── database/              # SQL DRAFT Supabase (schema, seed, RLS)
├── docs/                  # 15 dokumen (lihat docs/00-INDEX)
└── tests/                 # test report + formula test
```

## 📚 Dokumentasi

Lihat `docs/00-INDEX.md` — mencakup BRD, SRS, feature matrix, arsitektur, ERD, data dictionary, branding, formula registry, roadmap, panduan penggunaan/admin, deployment, security, test report, quality gate.

## ⚠️ Batasan Mode Demo (jangan dipakai sebagai klaim production)

1. **localStorage** = penyimpanan browser per-perangkat, bukan database bersama. Untuk pemakaian nyata: implementasikan Supabase (SQL DRAFT tersedia di `database/`).
2. Password di-hash SHA-256 di sisi klien — cukup untuk demo, **tidak cukup untuk production** (wajib Supabase Auth + bcrypt/argon2 di server).
3. Data segar di browser; "Reset Data Demo" mengembalikan seed awal.
4. Pembayaran COD/transfer manual — belum ada gateway (Midtrans/Xendit) sesuai roadmap Phase 4.

---
**Identitas produk**: AND Marketplace Engine • Product Code AND-MKT-001 • Developer Aplikasiku.ND • © 2026
