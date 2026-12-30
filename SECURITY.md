# Keamanan — AND-MKT-001

## Pelaporan kerentanan

Jangan buka issue publik untuk kerentanan. Laporkan secara privat ke pengelola proyek dengan rincian: deskripsi, langkah reproduksi, dampak, dan usulan perbaikan.

## Kebijakan

- **Tanpa rahasia di repo**: tidak boleh ada service_role key, sandi, token, atau kredensial gateway pembayaran di kode/ZIP (anon key Supabase memang publik by design — RLS yang menjaga data).
- **RLS wajib**: `database/rls.sql` (deny-by-default) harus aktif sebelum tabel dipakai bersama.
- **Data pribadi**: ikuti minimisasi data & pembatasan akses; data pelanggan nyata belum layak dipakai pada mode demo (lihat `docs/12-security.md`).

## Status keamanan build saat ini

Mode **DRAFT/DEMO**: autentikasi kelas-demo (hash klien), penyimpanan localStorage per-browser. Kontrol aktif: RBAC matrix, guard rute, validasi input, kalkulasi ulang harga, anti-overselling, audit trail, escape HTML. Batas & rencana hardening lengkap di [docs/12-security.md](docs/12-security.md).
