# Potensi Penggunaan Ulang — Universal Marketplace Engine

Sesuai master prompt §7: source code yang sama dapat menjadi berbagai aplikasi bisnis dengan identitas & konfigurasi masing-masing. Yang perlu diganti hanya **Branding Settings** (Pengaturan → Branding) + kategori produk + (opsional) logo & satuan.

| Merek contoh | Jenis usaha | Kategori awal (disarankan) |
|---|---|---|
| Warung Sayur Kita | Sayuran & buah | ✅ default saat ini |
| Warung Sembako Kita | Sembako | Sembako, Makanan |
| Pasar Segar Kita | Pasar online | semua kategori pasar |
| Toko Kita | Retail umum | sesuai merchandising |
| UMKM Kita | Marketplace UMKM | produk UMKM |
| Grosir Kita | Perdagangan grosir | satuan dus/karung + min order besar |
| Petani Kita | Produk pertanian | panen, petani, grade |
| Dapur Kita | Kebutuhan dapur | bumbu, sembako |
| Frozen Food Kita | Makanan beku | kedaluwarsa & FEFO penting |
| Oleh-Oleh Kita | Produk oleh-oleh | paket/kemasan |
| Marketplace Kita | Marketplace umum | multi-vendor (fase 4) |

## Yang perlu dikonfigurasi saat reuse (tanpa ubah kode)

1. Pengaturan → Branding: nama, tagline, logo, warna, kontak, prefix invoice, T&C/kebijakan
2. Kategori produk & satuan (data, bukan kode)
3. Feature flags: guest checkout, COD/transfer, flash sale, wishlist, loyalty, multi-vendor, POS
4. Kebijakan ongkir/minimal order/cut-off
5. Kupon (kode & aturan)

## Prioritas pengembangan yang dianjurkan (master prompt §6)
Tidak membangun semua modul sekaligus — bertahap agar mudah diuji: Foundation → MVP → Business Operation → Marketplace Expansion → BI → Production Readiness (lihat `13-roadmap.md`, dua fase pertama sudah terverifikasi).
