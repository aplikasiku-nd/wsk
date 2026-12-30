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

1. SQL Editor → **cara cepat: tempel seluruh `database/all-in-one.sql` sekali lalu Run** (schema + RLS + seed + **sinkronisasi cloud**, urutan sudah benar). Alternatif bertahap: jalankan berurutan `database/schema.sql` → `database/rls.sql` → (opsional demo) `database/seed.sql` → `database/sync.sql` — semua idempoten, aman dijalankan ulang. **Sudah menjalankan versi ≤0.7.4?** Cukup jalankan `database/sync.sql`.
2. **Settings → API** → kolom **Exposed schemas** → tambahkan `and_mkt` (wajib agar RPC sinkronisasi & impor produk dapat diakses via REST)
3. Auth → Providers: aktifkan Email; konfirmasi via OTP/WhatsApp (roadmap)
4. Storage → bucket `product-images` (public, policy: hanya owner/vendor tulis), `invoices` (private)
5. Buat akun owner pertama via SQL seed; nonaktifkan sign-up publik jika perlu

## 3b. Sinkronisasi data cloud antar perangkat (v0.7.5)

Menjawab masalah: *"aplikasi sudah online via GitHub Pages, tetapi saat dibuka di HP/tablet/komputer lain datanya belum sama"*. Setelah SQL di atas dijalankan:

1. Buka aplikasi → login Owner → **Admin → Integrasi Supabase**
2. Isi **Project URL** + **Publishable key** (`sb_publishable_…`) → *Uji Koneksi* (harus TERHUBUNG)
3. Isi **Passphrase Sinkronisasi** (min. 8 karakter, disarankan ≥16) → centang *Push & pull otomatis* → **Simpan & Aktifkan Sinkronisasi**
   - Cloud kosong → data perangkat ini otomatis menjadi data utama (perangkat pertama juga MENETAPKAN passphrase)
   - Cloud sudah berisi data → dialog pemilihan arah: *Gunakan data cloud* atau *Kirim data perangkat ini (timpa cloud)*
4. Di setiap perangkat lain (HP/tablet/PC): buka aplikasi → Integrasi → isi URL + key + **passphrase yang sama** → data otomatis ditarik

**Perilaku**: setiap perubahan otomatis ter-push (debounce 2,5 dtk; antre saat offline); data terbaru ditarik saat aplikasi dibuka, tiap 45 dtk, dan saat tab aktif. Sesi login & keranjang tetap per-perangkat. Konflik edit bersamaan: penulis terakhir menang. **Lupa passphrase**: jalankan `delete from and_mkt.sync_config;` di SQL Editor lalu aktifkan ulang dari aplikasi.

**Arsitektur**: snapshot state penuh (jsonb) di tabel `and_mkt.app_state` melalui RPC `sync_pull`/`sync_push` (divalidasi passphrase, hash SHA-256 server-side; akses tabel langsung ditolak — RLS aktif tanpa policy). Lihat `database/sync.sql`. Ini model single-blob per toko; model per-tabel + Supabase Auth tetap fase berikutnya (lihat roadmap).

## 4. Migrasi data demo → Supabase

Sejak v0.7.5 migrasi ini **otomatis** lewat sinkronisasi cloud (§3b) — tidak perlu ETL manual. Backup JSON (Pengaturan → Bisnis → **Ekspor Backup**) tetap tersedia sebagai cadangan.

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
