# 17 — Deploy Toko Online (Cloud Storefront)

> **Mulai v0.9.7-alpha.1.** Panduan ini membuat situs publik Anda
> (mis. `https://aplikasiku-nd.github.io/wsk/`) berfungsi sebagai **toko online
> sungguhan**: semua pengunjung — termasuk yang membuka lewat **mode
> samar/incognito** atau browser/perangkat baru — melihat data toko yang sama,
> bisa daftar & login dengan akun mereka, dan **pesanannya otomatis masuk ke
> akun Owner/Admin**.

## Mengapa sebelumnya "tidak nyambung"?

Sebelum v0.9.7, seluruh data aplikasi (produk, akun, pesanan) disimpan **di
localStorage browser masing-masing pengunjung**, dan kredensial Supabase hanya
ada di browser Owner (menu Integrasi) atau lewat tautan pairing. Akibatnya:

1. **Tampilan beda** — browser baru/mode samar menampilkan data demo bawaan,
   bukan toko Anda yang sudah dikustomisasi (logo, warna, produk).
2. **Login gagal di mode samar** — akun hanya ada di browser tempat akun itu
   dibuat. Di browser lain hanya ada akun demo.
3. **Pesanan tidak sampai ke Owner** — pesanan tersimpan di browser si
   pelanggan saja; tidak pernah dikirim ke perangkat Owner.

Solusinya (tebakan Anda benar): **kredensial Supabase ditempel langsung di
`src/js/core/config.js`** sehingga semua pengunjung otomatis tersambung ke
data toko yang sama di cloud.

## Arsitektur singkat

```
Perangkat PELANGGAN (apapun browsernya, termasuk mode samar)
   │  autoConnect: tarik snapshot toko (read-only) ──► and_mkt.app_snapshots
   │  daftar akun  ──► antrean cloud (and_mkt_queue_push, kind=account)
   │  checkout     ──► antrean cloud (and_mkt_queue_push, kind=order)
   ▼
Perangkat ADMIN (Owner/Admin/Kasir/Gudang — login staf)
   │  tiap 1 menit / saat halaman Pesanan dibuka / tombol "Tarik Pesanan Baru"
   │  and_mkt_queue_list ──► merge ke data toko ──► and_mkt_queue_done
   │  perubahan toko   ──► push snapshot (and_mkt_sync_save)
   │  snapshot terbaru ──► ditarik semua perangkat (status pesanan pelanggan
   │                       ikut terbarui otomatis)
```

- **Snapshot toko** (satu JSON per kode toko) hanya boleh ditimpa oleh
  perangkat yang sedang login sebagai staf — perangkat pelanggan **tidak bisa**
  menimpa data toko.
- **Antrean cloud** memastikan pesanan tidak saling menimpa (tanpa risiko
  "last-writer-wins" antar pelanggan yang checkout bersamaan).
- Pesanan/akun yang dibuat saat offline tetap tersimpan lokal
  (`pendingSync`) dan dikirim ulang otomatis saat online.

## Langkah setup (sekali saja)

### 1. Siapkan proyek Supabase

1. Buat proyek di [supabase.com](https://supabase.com) (region Singapura).
2. **SQL Editor → New query** → tempel seluruh **`database/cloud-storefront.sql`**
   → **Run**. File ini **mandiri dan mencakup SEMUA yang dipakai aplikasi**:
   - fungsi sinkronisasi snapshot `and_mkt_sync_save/load/info`
   - antrean pesanan pelanggan `and_mkt_queue_push/list/done`
   - **backup otomatis 30 versi** + `and_mkt_sync_backups/restore` (v0.11)
   - **event realtime** `and_mkt.sync_events` + pendaftaran publication
     `supabase_realtime` + grant — pembaruan antar perangkat instan (v0.11)
   Semuanya **idempoten** — aman dijalankan berulang; bila Anda sudah
   menjalankan SQL versi lama (v0.8/v0.9.7/v0.10), cukup tempel ulang file
   terbaru ini untuk mengaktifkan realtime & backup.
   (`all-in-one.sql` tetap tersedia bila Anda ingin schema 39 tabel penuh —
   itu untuk fase migrasi database sesungguhnya, tidak wajib untuk toko online.)

### 2. Aktifkan sinkronisasi dari perangkat Owner (WAJIB sebelum deploy!)

Lakukan dari browser/perangkat yang berisi data toko Anda yang paling
lengkap/terbaru:

1. Buka aplikasi → login **Owner** → **Admin → Integrasi Supabase**.
2. Isi **Project URL** (`https://xxxx.supabase.co`) dan **Publishable/Anon
   key** (`sb_publishable_…` atau `eyJ…`). **Jangan pernah** memakai
   `sb_secret_…` / service_role di aplikasi!
3. **Uji Koneksi** → pastikan berhasil → **Simpan Kredensial**.
4. **Admin → Pengaturan → Sinkronisasi → ☁️ Aktifkan Sinkronisasi** → pastikan
   status **AKTIF** dan "Kirim Data Sekarang" sukses. Cloud kini berisi data
   toko Anda.
5. Tetap di tab itu → **Salin Kode** toko (format `WSK-XXXXX-XXXXX-XXXXX`).

> ⚠️ **Urutan ini penting**: data toko harus sudah terkirim ke cloud
> **sebelum** situs publik dipasang kredensial, agar pengunjung pertama
> langsung melihat toko Anda — bukan data demo.

### 3. Tempel kredensial ke config.js

Edit **`src/js/core/config.js`**, bagian `CLOUD`:

```js
CLOUD: {
  url: 'https://namaprojek-anda.supabase.co',   // Project URL
  anonKey: 'sb_publishable_xxxxxxxxxxxx',        // Publishable/Anon key
  code: 'WSK-ABCDE-FGHIJ-KLMNO'                  // Kode toko dari langkah 2.5
},
```

- `url` + `anonKey`: Supabase → **Settings → API / API Keys**.
- `code`: **harus sama persis** dengan kode di Pengaturan → Sinkronisasi.
- Anon/publishable key memang bersifat publik (dijaga oleh RLS) — yang
  **tidak boleh** ditaruh di sini adalah secret/service_role key.

### 4. Build & deploy

```bash
python3 build.py        # menghasilkan dist/index.html (+ file PWA)
```

- **GitHub Pages**: commit & push ke `main` — workflow `.github/workflows/pages.yml`
  otomatis build dan menerbitkan `dist/`.
- Deploy lain: unggah isi folder `dist/` ke hosting Anda.

### 5. Verifikasi

1. Buka situs di **mode samar/incognito** → toko yang tampil harus **sama
   dengan milik Owner** (logo, warna, produk, harga) — bukan data demo.
2. Di mode samar: **Daftar** akun baru → belanja → **checkout**.
3. Di perangkat Owner: buka **Admin → Pesanan** (atau tunggu ±1 menit dengan
   dashboard terbuka) → pesanan pelanggan muncul + notifikasi 📦 + stok
   berkurang otomatis. Akun pelanggan baru muncul di **Admin → Pelanggan**.
4. Pelanggan membuka halaman **Pesanan Saya** → status pesanannya ikut
   terbarui saat Owner memproses.

## Perilaku per jenis perangkat (ringkasan)

| Perangkat | Baca data toko | Buat pesanan | Daftar akun | Ubah data toko (produk, harga, dsb.) |
|---|---|---|---|---|
| Pengunjung/pelanggan (termasuk mode samar) | ✅ otomatis | ✅ → antrean cloud | ✅ → antrean cloud | ❌ |
| Owner/Admin/Kasir/Gudang (login staf) | ✅ otomatis | ✅ | ✅ | ✅ + otomatis tersimpan ke cloud |

Perangkat **lama** (punya data lokal sebelum update, mis. pelanggan yang sudah
pernah order) akan melihat banner **"☁️ Sambungkan ke data toko"** — setelah
disetujui, pesanan & akun lamanya yang belum sampai ke Owner ikut dikirim ke
antrean cloud (data demo tidak ikut).

## Catatan keamanan (penting, baca dulu)

- **Publishable/anon key di config.js aman by design** — akses data dibatasi
  RLS + fungsi security definer. **Jangan pernah** menaruh `sb_secret_…`.
- Kode toko yang tertanam membuat **seluruh snapshot toko dapat dibaca oleh
  pengunjung yang memeriksa kode halaman** — termasuk nama/HP/alamat
  pelanggan dan *hash* kata sandi (SHA-256 bergaram email/no. HP). Ini
  batasan arsitektur alpha satu-file (sama seperti model pairing sebelumnya,
  kini hanya lebih terbuka). Mitigasi:
  - **Segera ganti kata sandi akun Owner/Admin/Kasir/Gudang** dari default
    demo (`sayur123`) — dashboard akan memperingatkan otomatis; hapus akun
    demo yang tidak terpakai di **Admin → Pengelola**.
  - Jangan menyimpan data sensitif lain di deskripsi produk/gambar.
  - Untuk isolasi per-pelanggan sesungguhnya (Supabase Auth per user, RLS
    per baris), jadwalkan pada fase berikutnya (lihat `docs/13-roadmap.md`).
- Snapshot dibatasi **4 MB** — kurangi gambar produk bila mendekati batas.
- Siapa pun yang tahu kode toko dapat menarik data toko (seperti model
  pairing v0.8.0). Jangan sebarkan kode ke orang luar toko — kredensial di
  config.js hanya untuk situs publik toko Anda sendiri.

## Troubleshooting

| Gejala | Sebab & solusi |
|---|---|
| Mode samar masih menampilkan data demo | `CLOUD` di config.js belum terisi lengkap (url+anonKey+code) atau build belum di-deploy ulang. Cek juga cache: hard refresh. |
| "Cloud menolak (HTTP 404)" | `database/cloud-storefront.sql` belum dijalankan di SQL Editor (atau dijalankan versi lama yang gagal di tengah — jalankan ulang file terbaru; tidak ada data yang terpasang dari percobaan yang gagal, dan file ini aman diulang). |
| "Belum ada data di cloud untuk kode toko ini" | Langkah 2 (Aktifkan Sinkronisasi + Kirim Data) belum dilakukan dari perangkat Owner, atau kode di config.js beda dengan kode perangkat Owner. |
| Pesanan pelanggan tidak muncul di Admin | Pastikan (1) `cloud-storefront.sql` sudah dijalankan, (2) perangkat Owner login sebagai staf dan sinkronisasi AKTIF, (3) tekan **Tarik Pesanan Baru** di halaman Admin → Pesanan. |
| Tampilan masih beda setelah update | Browser lama menyimpan data lokal — banner sambungkan muncul; klik **Sambungkan**. Service worker butuh 1× reload setelah deploy. |
| Login pelanggan gagal di perangkat baru | Akun dibuat saat cloud tidak tersambung → buka lagi perangkat itu saat online (akun dikirim ulang otomatis), atau akun akan tersedia setelah dimerge Owner. |

Lihat juga: `docs/08-deployment.md` (deploy umum), `docs/12-security.md`.
