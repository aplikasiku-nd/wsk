# Business Requirement Document (DRAFT) — Warung Sayur Kita / AND-MKT-001

## 1. Latar & tujuan bisnis
Membangun marketplace sayur, buah, bumbu, daging/ikan, telur, sembako, makanan, produk UMKM, dan kebutuhan rumah tangga — yang **universal**: fondasi yang sama dapat di-rebrand untuk jenis usaha lain tanpa bangun ulang. Model bisnis dapat berkembang dari single vendor → multi vendor; B2C/B2B; retail/grosir; pre-order & langganan (feature-flag).

## 2. Stakeholder
- **Owner** (pemilik merek) — keputusan bisnis, formula keuangan, persetujuan rilis
- **Admin/petugas** (operasional toko) — pesanan, stok, pelanggan, laporan
- **Pelanggan** — belanja & pelacakan
- **Vendor/mitra** (fase 4) — katalog & pesanan masing-masing
- **Aplikasiku.ND** (pengembang) — standar ND-SDF & MPU-AND

## 3. Lingkup MVP (fase 2 — terimplementasi)
1. Storefront mobile-first: katalog 8 kategori, detail, keranjang, kupon, checkout COD/transfer, pelacakan
2. Dashboard admin: KPI, pesanan + state machine, produk CRUD, inventori + mutasi, pelanggan, promosi, laporan, ekspor CSV, audit
3. Dynamic branding (rebrand tanpa ubah kode) + konfigurasi bisnis (8 flag)
4. RBAC 5 role deny-by-default

## 4. Di luar lingkup fase ini (jujur)
Payment gateway nyata, multi-vendor + settlement, POS, procurement, warehouse multi-lokasi, langganan, integrasi logistik berbayar, analitik lanjutan.

## 5. Kebutuhan non-fungsional utama
Bahasa Indonesia & IDR; mobile-first; PWA; keamanan data pribadi (minimisasi, akses terbatas); audit trail; data sintetis untuk pengembangan; tidak ada klaim fitur yang belum teruji.

## 6. Kriteria sukses MVP (tercapai → lihat test report)
- Pelanggan tamu menyelesaikan pesanan end-to-end tanpa bantuan ✔
- Admin memproses pesanan hingga selesai dengan histori ✔
- Owner mengganti identitas merek tanpa kehilangan data ✔
- Semua angka dashboard/laporan berasal dari transaksi tersimpan ✔
