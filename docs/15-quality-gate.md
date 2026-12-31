# Quality Gate Report — AND-GOV-007 — AND-MKT-001 v0.9.1-alpha.1

> Sesuai master prompt §29: skor **bukan** alasan klaim Production Ready. Kategori kontrol wajib dan pengujian kritis harus PASS, tanpa release blocker kritis, plus bukti UAT, konfigurasi produksi, backup/restore, dan persetujuan rilis — yang untuk fase DRAFT ini **belum ada**.

## Skor internal (bobot AND-GOV-007)

| Kategori | Bobot | Skor | Tertimbang | Catatan |
|---|---:|---:|---:|---|
| Fungsionalitas | 20% | 96 | 19.2 | alur inti + POS + pengelola + kategori terverifikasi nyata (T-01…T-50) |
| Keamanan | 20% | 72 | 14.4 | RBAC 12 halaman/state machine/escape ✅; auth kelas-demo ⚠️ (lihat 12-security) |
| Database & integritas | 15% | 70 | 10.5 | invariant stok kuat di demo; SQL DRAFT — RLS belum tereksekusi (RC) |
| UI/UX | 10% | 92 | 9.2 | mobile-first, tema terang/gelap/sistem, logo gambar, preset warna, foto produk (v0.7.0) |
| Integrasi | 10% | 70 | 7.0 | uji koneksi Supabase nyata + impor read-only; gateway/logistik belum (fase 4) |
| Performa | 10% | 85 | 8.5 | single file ~407 KB, render cepat pada data demo (gambar produk terkompresi otomatis) |
| Testing & QA | 5% | 88 | 4.4 | 180 skenario nyata PASS + 36 automated formula PASS |
| Dokumentasi | 5% | 90 | 4.5 | 16 dokumen + SQL DRAFT + formula registry |
| Deployment | 5% | 70 | 3.5 | demo jalan; pipeline Pages/Supabase masih panduan (RC) |
| **TOTAL** | 100% | | **81.4** | Target internal ≥95 → **belum tercapai — jujur dilaporkan** |

## Cakupan verifikasi (dipisah dari skor)

- **Terverifikasi nyata**: alur belanja end-to-end, RBAC, dynamic branding, state machine pesanan, stok, kupon, ekspor, audit, upload gambar produk (kompresi otomatis), CRUD lengkap semua menu + proteksi hapus, restore backup, SOLD OUT + blokir pesanan stok habis, sinkronisasi multi-perangkat + PWA installable + emoji picker & paket harga — 170 skenario PASS di `docs/14-test-report.md`.
- **Belum terverifikasi / menunggu**: RLS Supabase, webhook pembayaran, performa multi-user, PWA nyata di perangkat, UAT Owner.

## Release blockers (wajib sebelum klaim Production Ready)

1. Migrasi Supabase Auth (sandiwara klien tidak boleh dipakai data nyata)
2. RLS aktif + uji isolation antar tenant/vendor/customer
3. UAT & persetujuan tertulis Owner + konfigurasi produksi + backup teruji

**Kesimpulan: LULUS sebagai DRAFT/DEMO untuk keperluan validasi fungsional & pengembangan lanjutan (kini mencakup POS, manajemen pengelola, integrasi test, upload gambar produk, CRUD lengkap semua menu, backup/restore teruji). TIDAK LULUS sebagai production.**
