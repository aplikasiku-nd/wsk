# Deployment Guide (DRAFT) — AND-MKT-001

> Mode saat ini: **DEMO offline** (`dist/index.html` berjalan tanpa server). Panduan di bawah untuk langkah produksi sesuai arsitektur target (Cloudflare Pages + Supabase + GitHub). Belum dieksekusi pada build ini — status REQUIRES CONFIGURATION.

## 1. Prasyarat

- Akun GitHub (repo privat direkomendasikan)
- Akun Cloudflare Pages
- Proyek Supabase (dev/staging/prod terpisah)

## 2. Alur build & deploy

```bash
git init && git add . && git commit -m "AND-MKT-001 v0.1.0-alpha.1"
git remote add origin git@github.com:<org>/and-mkt-001.git && git push -u origin main
```

Cloudflare Pages → *Create project → Connect to Git* → pilih repo →
- Build command: `python3 build.py`
- Output directory: `dist`
- Environment: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (per environment)
- Custom domain: `warungsayurkita.id` → Pages → Custom domains (SSL otomatis)

**Aturan keamanan (§23 master prompt):**
- ❌ JANGAN pernah commit `SUPABASE_SERVICE_ROLE_KEY` / kunci gateway pembayaran / token rahasia
- ✅ anon key memang publik by design (RLS yang menjaga data)
- ✅ simpan rahasia di Cloudflare Pages → Settings → Environment variables

## 3. Supabase setup

1. SQL Editor → **cara cepat: tempel seluruh `database/all-in-one.sql` sekali lalu Run** (schema + RLS + seed, urutan sudah benar). Alternatif bertahap: jalankan berurutan `database/schema.sql` → `database/rls.sql` → (opsional demo) `database/seed.sql` — semua idempoten, aman dijalankan ulang.
2. Auth → Providers: aktifkan Email; konfirmasi via OTP/WhatsApp (roadmap)
3. Storage → bucket `product-images` (public, policy: hanya owner/vendor tulis), `invoices` (private)
4. Buat akun owner pertama via SQL seed; nonaktifkan sign-up publik jika perlu

## 4. Migrasi data demo → Supabase

Data localStorage demo dapat diekspor (Pengaturan → Bisnis → **Ekspor Backup** JSON) lalu diimpor ke tabel via skrip ETL sederhana — struktur field disamakan dengan `database/seed.sql`.

## 5. Monitoring & operasional

- Audit: tabel `audit_logs` + dashboard Log Aktivitas
- Backup: Supabase → Database → Backups (harian pada plan berbayar); uji restore berkala
- Update PWA: naikkan versi cache di `pwa/sw.js` (`CACHE = 'and-mkt-001-v…'`)

## 6. Checklist sebelum rilis produksi (Quality Gate)

- [ ] Semua kontrol wajib AND-GOV-007 PASS
- [ ] UAT pemilik bisnis ditandatangani
- [ ] Konfigurasi produksi + rahasia tersimpan aman
- [ ] Backup/restore teruji
- [ ] Persetujuan rilis Owner tercatat di decision log
