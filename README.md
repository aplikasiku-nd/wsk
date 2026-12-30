# 🥬 AND-MKT-001 — Warung Sayur Kita

**Universal Marketplace & E-Commerce Management System** — aplikasi marketplace sayur, buah, sembako, dan kebutuhan rumah tangga yang **configurable, modular, scalable, dan rebrandable**.

![status](https://img.shields.io/badge/status-DRAFT%2FDEMO-orange) ![version](https://img.shields.io/badge/version-v0.7.5-blue) ![license](https://img.shields.io/badge/license-MIT-green) ![tests](https://img.shields.io/badge/sync%20tests-48%20PASS-brightgreen) ![formula](https://img.shields.io/badge/formula%20tests-36%20PASS-brightgreen)

> Dibangun sebagai *Universal Marketplace Engine*: satu fondasi kode yang dapat **di-rebrand** menjadi 11+ jenis usaha (Warung Sembako Kita, Grosir Kita, Frozen Food Kita, dll.) tanpa membangun ulang — lihat [docs/07-reuse.md](docs/07-reuse.md).

---

## ⚡ Cara Menjalankan (30 detik)

```bash
# Cara 1: buka langsung
dist/index.html

# Cara 2: serve lokal (disarankan — PWA aktif)
python3 -m http.server 8080 --directory dist
# buka http://localhost:8080
```

**🌐 Cara 3: terbitkan online via GitHub Pages (otomatis)**

Halaman repo di GitHub (`github.com/<user>/<repo>`) memang hanya menampilkan *source code* & README — untuk **menjalankan aplikasinya sebagai website**, aktifkan GitHub Pages (sekali saja):

1. Push repo ini ke GitHub (branch `main`).
2. Buka **Settings → Pages** pada repo.
3. Bagian *Build and deployment* → **Source**: pilih **GitHub Actions**.
4. Selesai — workflow `Deploy ke GitHub Pages` otomatis membangun & menerbitkan `dist/` setiap push. Aplikasi tersedia di:
   ```
   https://<username>.github.io/<nama-repo>/
   ```

Build ulang dari sumber modular:
```bash
python3 build.py        # gabungkan src/ → dist/index.html + PWA
node tests/formula-test.js   # 36 test formula otomatis
```

## 👤 Akun Demo

| Role | Email | Sandi | Akses |
|---|---|---|---|
| Owner | `owner@warungsayurkita.id` | `sayur123` | Semua |
| Admin | `admin@warungsayurkita.id` | `sayur123` | Semua kecuali beberapa pengaturan |
| Kasir | `kasir@warungsayurkita.id` | `sayur123` | Dashboard, Pesanan, Kasir POS |
| Gudang | `gudang@warungsayurkita.id` | `sayur123` | Dashboard, Produk, Inventori |
| Pelanggan | `budi@contoh.id` | `sayur123` | Toko pelanggan |

Checkout sebagai **tamu** juga didukung (dapat dimatikan di Pengaturan → Bisnis).

## ✨ Fitur

### 🛒 Storefront pelanggan (mobile-first)
Katalog 65 produk • pencarian • filter kategori • 6 mode urutan • detail produk (promo, grade, panen, kedaluwarsa) • keranjang + kupon • wishlist • checkout COD/transfer + slot pengiriman / ambil di toko • pelacakan 8 status • notifikasi • bantuan/FAQ • WhatsApp • PWA • **foto produk nyata** (bila Owner mengunggah) • **SOLD OUT saat stok habis — tidak bisa dipesan**

### 🏢 Dashboard pengelola
| Modul | Sorotan |
|---|---|
| Dashboard | KPI nyata (penjualan, GMV, AOV, laba kotor, margin), grafik 7 hari, peringatan stok & kedaluwarsa |
| Pesanan | Filter, detail, transisi status tervalidasi (state machine), invoice cetak, CSV |
| **Kasir POS** | Penjualan tunai + kembalian + struk, stok terintegrasi anti-overselling |
| Produk | CRUD penuh (tambah/**lihat detail**/edit/**hapus**), **upload gambar produk** (otomatis diperkecil), **ubah cepat stok/harga (⚡)**, **kelola kategori (CRUD)** |
| Inventori | Stok masuk/keluar beralasan, mutasi lengkap, peringatan |
| Pelanggan | **CRUD (tambah/edit/hapus)**, segmen loyal/repeat/baru, **riwayat per pelanggan**, CSV |
| Promosi | Kupon persen/ongkir, flash sale |
| Laporan | 4 periode, per hari, terlaris, CSV & cetak |
| **Manajemen Website** | Hero beranda, fitur unggulan, **pengumuman**, tentang, SEO |
| Pengelola | CRUD akun, role, reset sandi, **matriks izin** |
| Pengaturan | **Dynamic branding** (live preview), **logo gambar**, **6 preset warna**, **tema terang/gelap**, 8 feature flag, **CRUD rekening & slot**, backup/restore |
| **Integrasi Supabase** | Uji koneksi nyata, status, impor produk read-only, **☁️ sinkronisasi data cloud otomatis antar perangkat (v0.7.5)** |
| **Langganan Belanja** | Paket rutin (harian/mingguan/bulanan), jeda/lanjut/batal, pesan dari paket |
| **Loyalti Tukar Poin** | Poin → kupon flat, dipakai di keranjang |
| **Pembayaran QRIS & Transfer** | Kode QR QRIS (encoder mandiri terverifikasi) + konfirmasi pelanggan (bukti) + verifikasi admin |
| Log Aktivitas | Audit trail semua aksi penting |

### 🔐 Keamanan
RBAC 13 hal × 4 role **deny-by-default** • kalkulasi ulang harga saat pesanan (tidak memercayai frontend) • anti-overselling & stok negatif • snapshot harga • state machine transisi • escape HTML • audit lengkap.

## 📁 Struktur

```
and-mkt-001/
├── src/                  # sumber modular (3 CSS + 40 JS)
│   ├── core/             # util, config, db, sync (cloud), seed, auth, ui, cart, orders, router
│   ├── storefront/       # 9 view pelanggan (chrome, home, catalog, checkout…)
│   └── admin/            # 13 view pengelola (dashboard, pos, website, users…)
├── dist/                 # BUILD: index.html self-contained + PWA
├── pwa/                  # manifest, service worker, ikon
├── database/             # SQL Supabase: schema, rls, seed, sync (cloud), all-in-one
├── tests/                # formula-test, qr-test, sync-test (48 PASS) + REPORT.md
├── docs/                 # 16 dokumen (BRD, SRS, ERD, formula registry, manual…)
├── build.py              # build script
└── .github/workflows/    # CI: build + test setiap push
```

## ☁️ Sinkronisasi Data Cloud antar Perangkat (BARU v0.7.5)

Data toko kini **otomatis sama di semua perangkat** (HP, tablet, komputer) — perbaiki masalah "data di Supabase belum otomatis tersimpan sama":

1. Jalankan `database/all-in-one.sql` (atau `database/sync.sql` bila schema lama sudah ada) di Supabase SQL Editor → *Run*
2. Supabase → Settings → API → **Exposed schemas** → tambahkan `and_mkt`
3. Di aplikasi: **Admin → Integrasi Supabase** → isi Project URL + Publishable key + **Passphrase Sinkronisasi** (min. 8 karakter) → **Simpan & Aktifkan Sinkronisasi**
4. Di perangkat lain: buka aplikasi → halaman Integrasi → isi URL + key + **passphrase yang sama** → data otomatis turun

Setelah aktif: setiap perubahan otomatis ter-push ke Supabase (debounce 2,5 detik), data terbaru ditarik saat aplikasi dibuka / tab aktif / berkala tiap 45 detik. Sesi login & keranjang tetap per-perangkat. Akses data dilindungi passphrase (hash SHA-256, divalidasi server-side). Detail: [docs/08-deployment.md](docs/08-deployment.md).

## 🧪 Pengujian

- **48 test sinkronisasi cloud otomatis PASS** (`node tests/sync-test.js`) — pull/push, konflik, passphrase salah, reset, lintas restart
- **36 test formula otomatis PASS** (`node tests/formula-test.js`) + 6 payload QR
- Verifikasi end-to-end headless browser: aktivasi, perangkat baru, perubahan lintas perangkat, penolakan passphrase salah
- CI GitHub Actions menjalankan build + seluruh test pada setiap push

## 🗺️ Roadmap

Fase 1 (Foundation) & 2 (MVP) **selesai**; Fase 3 sebagian (POS, pengelola, manajemen website, integrasi); berikutnya: procurement, multi-warehouse, multi-vendor, payment gateway — lihat [docs/13-roadmap.md](docs/13-roadmap.md).

## ⚠️ Batasan mode demo (jujur)

1. Tanpa sinkronisasi cloud yang dikonfigurasi, penyimpanan tetap **localStorage per-browser**; dengan sinkronisasi aktif data menjadi bersama antar perangkat yang dikonfigurasi (snapshot penuh, konflik: penulis terakhir menang — hindari mengedit di dua perangkat bersamaan). Pengunjung toko tanpa kredensial tetap mode lokal-demo
2. Autentikasi kelas-demo (hash klien) — produksi wajib Supabase Auth
3. Pembayaran COD/transfer manual — gateway adalah fase 4
4. Lengkap di [docs/12-security.md](docs/12-security.md)

## 📚 Dokumentasi Lengkap

[docs/00-INDEX.md](docs/00-INDEX.md) — 16 dokumen: BRD, SRS, arsitektur, ERD & data dictionary, formula registry, panduan branding/rebrand, deployment Cloudflare Pages + Supabase, manual pelanggan & admin, security audit, test report, quality gate, changelog.

## 🏢 Developer

Dikembangkan oleh **Aplikasiku.ND** — [aplikasikund.com](https://aplikasikund.com) • Standar: ND-SDF v1.0.0 & MPU-AND v1.0.0 • Kode stabil aplikasi: `AND-MKT-001` (tidak berubah saat rebrand merek).

## 📄 Lisensi

MIT — lihat [LICENSE](LICENSE). © 2026 Aplikasiku.ND.

---
**Identitas**: Kode stabil `AND-MKT-001` • Engine "AND Marketplace Engine" • v0.7.5 • Status DRAFT
