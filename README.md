# 🥬 AND-MKT-001 — Warung Sayur Kita

**Universal Marketplace & E-Commerce Management System** — aplikasi marketplace sayur, buah, sembako, dan kebutuhan rumah tangga yang **configurable, modular, scalable, dan rebrandable**.

![status](https://img.shields.io/badge/status-DRAFT%2FDEMO-orange) ![version](https://img.shields.io/badge/version-v0.15.0--alpha.1-blue) ![license](https://img.shields.io/badge/license-MIT-green) ![tests](https://img.shields.io/badge/browser%20tests-313%20PASS-brightgreen) ![formula](https://img.shields.io/badge/formula%20tests-67%20PASS-brightgreen)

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

**📱 Multi-perangkat & instal (v0.8.0):**
1. Owner: **Pengaturan → Sinkronisasi → Aktifkan** (sekali; butuh Supabase terhubung + `database/sync-upgrade.sql` dijalankan di SQL Editor Supabase).
2. Kirim **Tautan pairing** / QR (tombol “📲 Tautan & QR Pairing”) ke HP/tablet/laptop lain — buka tautan di sana → data toko otomatis dimuat, tanpa mengatur apa pun.
3. **Install aplikasi** di tiap perangkat: menu browser (⋮ / Share di iOS) → *Install app* / *Add to Home Screen* — atau tombol 📲 di footer toko.

**🛒 Mode Toko Online — Cloud Storefront (v0.9.7):**
Situs publik (mis. GitHub Pages) bisa berfungsi sebagai toko online sungguhan: semua pengunjung — **termasuk mode samar/incognito & browser baru** — otomatis melihat data toko yang sama, bisa daftar/login, dan **pesanannya masuk ke akun Owner/Admin** lewat antrean cloud. Caranya: tempel kredensial Supabase (URL + Publishable/Anon key + kode toko) di `src/js/core/config.js → CLOUD`, jalankan `database/cloud-storefront.sql` di Supabase, build & deploy. Panduan lengkap: **[docs/17-deploy-cloud.md](docs/17-deploy-cloud.md)**.

Build ulang dari sumber modular:
```bash
python3 build.py        # gabungkan src/ → dist/index.html + PWA
node tests/formula-test.js   # 36 test formula otomatis
```

## 👤 Akun Demo (internal — TIDAK ditampilkan ke pelanggan)

| Role | Email | Sandi | Akses |
|---|---|---|---|
| Owner | `owner@warungsayurkita.id` | `sayur123` | Semua |
| Admin | `admin@warungsayurkita.id` | `sayur123` | Semua kecuali beberapa pengaturan |
| Kasir | `kasir@warungsayurkita.id` | `sayur123` | Dashboard, Pesanan, Kasir POS |
| Gudang | `gudang@warungsayurkita.id` | `sayur123` | Dashboard, Produk, Inventori |
| Pelanggan | `budi@contoh.id` | `sayur123` | Toko pelanggan |

Sejak v0.9.5, kredensial ini **tidak lagi tampil di halaman Masuk toko** (hanya di README ini untuk keperluan pengembangan). Ganti semua sandi default sebelum dipakai produksi.

Checkout sebagai **tamu** juga didukung (dapat dimatikan di Pengaturan → Bisnis).

**📱 Daftar akun pelanggan TANPA email** — cukup nama lengkap, No. WhatsApp & kata sandi (v0.9.4); masuk bisa via No. WhatsApp atau email.

## ✨ Fitur

### 🛒 Storefront pelanggan (mobile-first)
Katalog 65 produk • pencarian • filter kategori • **menu paketan serba harga** (sesuai harga / kurasi manual / bayar seikhlasnya — pelanggan ketik harga sendiri) • 6 mode urutan • detail produk (promo, grade, panen, kedaluwarsa) • keranjang + kupon • wishlist • checkout COD/transfer + slot pengiriman / ambil di toko • pelacakan 8 status • **📍 buku alamat pelanggan** (multi-alamat, pilih saat checkout) • **⏳ kuota slot pengiriman** (slot penuh otomatis tertutup) • **⚖ penyesuaian produk segar saat pengepakan: berat aktual proporsional (kelebihan tidak ditagih) + penggantian item yang KAMU setujui/tolak di halaman pelacakan (tolak = refund)** • notifikasi • bantuan/FAQ • WhatsApp • **PWA bisa diinstal** • **foto produk & gambar kategori nyata** (bila Owner mengunggah) • **emoji picker 138 pilihan** di form admin • **daftar akun tanpa email (nama + No. WA + sandi)** • **SOLD OUT saat stok habis — tidak bisa dipesan** • **🍳 Menu Hari Ini + Resep Masak (rotasi harian, video YouTube, Beli Semua Bahan)** — bahan **persis seperti di video** (terasi, merica, kecap, dst. tampil "belum tersedia" bila tidak dijual toko; Tumis Kangkung bahannya cuma Rp18 ribu!) + 12 video masakan asli • **🎬 strip Video Masak Lainnya** di beranda/resep/detail — pelanggan bisa menonton video masak lain selain menu harian • **📨 notifikasi WhatsApp otomatis ke Owner saat pesanan baru + ke pelanggan saat status berubah**

### 🏢 Dashboard pengelola
| Modul | Sorotan |
|---|---|
| Dashboard | KPI nyata (penjualan, GMV, AOV, laba kotor, margin), grafik 7 hari, peringatan stok & kedaluwarsa |
| Pesanan | Filter, detail, transisi status tervalidasi (state machine), invoice cetak, CSV, **⚖ timbang aktual / 🔁 usulan pengganti / ✖ batal item (refund) saat pengemasan — total dihitung ulang otomatis** |
| **Kasir POS** | Penjualan tunai + kembalian + struk, stok terintegrasi anti-overselling |
| Produk | CRUD penuh (tambah/**lihat detail**/edit/**hapus**), **upload gambar produk** (otomatis diperkecil), **ubah cepat stok/harga (⚡)**, **kelola kategori (CRUD + gambar + ceklis aktif/nonaktif — nonaktif menyembunyikan kategori & produknya dari website)** |
| Inventori | Stok masuk/keluar beralasan, mutasi lengkap, peringatan |
| Pelanggan | **CRUD (tambah/edit/hapus)**, segmen loyal/repeat/baru, **riwayat per pelanggan**, CSV |
| Promosi | Kupon persen/**nominal Rp**/ongkir (CRUD), flash sale, **Paket Serba Harga (sesuai harga / pilihan manual / bayar seikhlasnya)** |
| **Menu & Resep** | **Menu Hari Ini rotasi harian otomatis** + CRUD resep: video YouTube (tempel URL), langkah masak, **bahan persis video** (label bahan ↔ produk toko + qty, atau cukup nama untuk bahan yang **belum dijual di toko** → tampil "belum tersedia"), tombol Beli Semua Bahan, aktif/nonaktif |
| Laporan | 4 periode, per hari, terlaris, CSV & cetak |
| **Pembelian & Supplier** | **Purchase Order** (buat → ⚡terima: stok masuk + harga pokok diperbarui → 💳lunas: kas keluar otomatis), **utang supplier**, supplier CRUD + WA order, **histori harga belanja** |
| **Gudang** | Multi-lokasi ringan: **transfer antar lokasi**, **stok opname** (±sesuaikan stok), **FEFO ambil-duluan** (urut kedaluwarsa), lokasi CRUD |
| **Kas & Laba-Rugi** | **Buku Kas otomatis** (pesanan selesai tercatat) + manual CRUD 7 kategori + saldo berjalan; **Laba-Rugi periode** (Pendapatan − HPP efektif + pendapatan lain − beban; modal & pembelian dagang di luar P&L); CSV |
| **Manajemen Website** | Hero beranda, fitur unggulan, **pengumuman**, tentang, SEO |
| Pengelola | CRUD akun, role, reset sandi, **matriks izin** |
| Pengaturan | **Dynamic branding** (live preview), **logo gambar**, **6 preset warna**, **tema terang/gelap**, 8 feature flag, **CRUD rekening & slot**, backup/restore, **☁️ Sinkronisasi multi-perangkat + ⚡ realtime + 🛡️ riwayat & pulihkan backup cloud (30 versi)** |
| **Integrasi Supabase** | Uji koneksi nyata, status, impor produk read-only |
| **Langganan Belanja** | Paket rutin (harian/mingguan/bulanan), jeda/lanjut/batal, pesan dari paket |
| **Loyalti Tukar Poin** | Poin → kupon flat, dipakai di keranjang |
| **Pembayaran QRIS & Transfer** | Kode QR QRIS (encoder mandiri terverifikasi) + konfirmasi pelanggan (bukti) + verifikasi admin |
| Log Aktivitas | Audit trail semua aksi penting |

### 🔐 Keamanan
RBAC 13 hal × 4 role **deny-by-default** • kalkulasi ulang harga saat pesanan (tidak memercayai frontend) • anti-overselling & stok negatif • snapshot harga • state machine transisi • escape HTML • audit lengkap.

## 📁 Struktur

```
and-mkt-001/
├── src/                  # sumber modular (3 CSS + 39 JS)
│   ├── core/             # util, config, db, seed, auth, ui, cart, orders, router
│   ├── storefront/       # 9 view pelanggan (chrome, home, catalog, checkout…)
│   └── admin/            # 13 view pengelola (dashboard, pos, website, users…)
├── dist/                 # BUILD: index.html self-contained + PWA
├── pwa/                  # manifest, service worker, ikon
├── database/             # SQL DRAFT Supabase: schema (24 tabel), rls, seed
├── tests/                # formula-test.js (25 PASS) + REPORT.md
├── docs/                 # 16 dokumen (BRD, SRS, ERD, formula registry, manual…)
├── build.py              # build script
└── .github/workflows/    # CI: build + test setiap push
```

## 🧪 Pengujian

- **47 skenario browser nyata PASS** (lihat [docs/14-test-report.md](docs/14-test-report.md)) — termasuk guest checkout end-to-end, POS, rebrand penuh, RBAC, transisi status
- **25 test formula otomatis PASS** (`node tests/formula-test.js`)
- CI GitHub Actions menjalankan build + test pada setiap push

## 🗺️ Roadmap

Fase 1 (Foundation) & 2 (MVP) **selesai**; Fase 3 sebagian (POS, pengelola, manajemen website, integrasi); berikutnya: procurement, multi-warehouse, multi-vendor, payment gateway — lihat [docs/13-roadmap.md](docs/13-roadmap.md).

## ⚠️ Batasan mode demo (jujur)

1. Tanpa Mode Toko Online: penyimpanan **localStorage** per-browser — aktifkan **Pengaturan → Sinkronisasi** + **Mode Toko Online** (`config.js → CLOUD`, lihat [docs/17-deploy-cloud.md](docs/17-deploy-cloud.md)) agar data sama di semua perangkat & pesanan pengunjung masuk ke Owner; migrasi tabel penuh via `database/`
2. Autentikasi kelas-demo (hash klien) — produksi wajib Supabase Auth; pada Mode Toko Online, ganti semua sandi default demo sebelum go-live
3. Pembayaran COD/transfer manual — gateway adalah fase 4
4. Lengkap di [docs/12-security.md](docs/12-security.md)

## 📚 Dokumentasi Lengkap

[docs/00-INDEX.md](docs/00-INDEX.md) — 17 dokumen: BRD, SRS, arsitektur, ERD & data dictionary, formula registry, panduan branding/rebrand, deployment Cloudflare Pages + Supabase, manual pelanggan & admin, security audit, test report, quality gate, changelog, deploy toko online.

## 🏢 Developer

Dikembangkan oleh **Aplikasiku.ND** — [aplikasikund.com](https://aplikasikund.com) • Standar: ND-SDF v1.0.0 & MPU-AND v1.0.0 • Kode stabil aplikasi: `AND-MKT-001` (tidak berubah saat rebrand merek).

## 📄 Lisensi

MIT — lihat [LICENSE](LICENSE). © 2026 Aplikasiku.ND.

---
**Identitas**: Kode stabil `AND-MKT-001` • Engine "AND Marketplace Engine" • v0.9.1-alpha.1 • Status DRAFT
