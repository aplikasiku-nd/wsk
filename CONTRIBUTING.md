# Kontribusi — AND-MKT-001

Terima kasih tertarik berkontribusi! Proyek ini mengikuti standar pengembangan **Aplikasiku.ND** (ND-SDF & MPU-AND).

## Alur kontribusi

1. **Fork & branch**: buat branch dari `main` dengan nama deskriptif — `fitur/nama-fitur`, `perbaikan/deskripsi`, atau `docs/topik`.
2. **Kembangkan** di `src/` (modular). JANGAN mengedit `dist/index.html` langsung — hasil build.
3. **Bangun & uji** sebelum commit:
   ```bash
   python3 build.py              # harus "OK dist/index.html"
   node tests/formula-test.js    # harus 25 PASS, 0 FAIL
   ```
4. **Uji manual** alur yang kamu sentuh di browser (buka `dist/index.html`) — pastikan nol error console.
5. **Commit** dengan pesan jelas (bahasa Indonesia ok): `Fitur: tambah filter tanggal laporan`.
6. **Pull request** ke `main` — jelaskan apa & mengapa, serta bukti pengujian.

## Aturan penting

- **Tanpa rahasia**: jangan commit service_role key, password, token, atau data produksi. Anon key publik saja.
- **Deny-by-default**: setiap halaman/aksi admin baru harus masuk matrix `ADMIN_PAGES` (`src/js/core/config.js`).
- **Formula uang**: perubahan kalkulasi wajib ditambah ke `tests/formula-test.js` dan `docs/05-formula-registry.md`.
- **Dokumentasi**: fitur baru → update `docs/` (changelog, manual terkait).
- **Audit**: aksi penting admin wajib memanggil `App.auth.audit(...)`.
- **Bahasa**: UI & dokumen utama Bahasa Indonesia.

## Struktur

Lihat [README.md](README.md) — `src/` (3 CSS + 32 JS modular), `database/` (SQL DRAFT Supabase), `docs/` (16 dokumen), `tests/`.

## Pelaporan bug

Buka issue dengan: langkah reproduksi, hasil yang diharapkan vs aktual, dan console error (bila ada).
