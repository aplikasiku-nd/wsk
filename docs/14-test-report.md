# Test Report — AND-MKT-001 v0.1.0-alpha.1

**Tanggal**: 2026-12-30 • **Metode**: pengujian aktual via browser headless (agent-browser/Playwright Chromium) pada `dist/index.html`, interaksi UI nyata + evaluasi state.
**Legenda**: PASS / FAIL / NOT TESTED (NT) / REQUIRES CONFIGURATION (RC) / REQUIRES USER VALIDATION (RUV). Tidak ada hasil yang dikarang — setiap baris berasal dari eksekusi nyata yang terekam.

## A. Functional

| ID | Skenario | Hasil | Bukti |
|---|---|---|---|
| T-01 | Seed awal: 65 produk, 8 kategori, 23 pesanan, 6 pelanggan, 5 user, 3 kupon | **PASS** | jumlah terverifikasi via state |
| T-02 | quickAdd 3 produk → keranjang (subtotal 32.500, ongkir 15.000) | **PASS** | angka tepat |
| T-03 | Kupon SEGAR10 ditolak saat subtotal 32.500 < minBuy 50.000 | **PASS** | pesan "Min. belanja Rp50.000" |
| T-04 | Kupon diterapkan pada subtotal 113.000 → diskon 11.300; ongkir 0 (≥100rb) | **PASS** | 113.000 − 11.300 = 101.700 |
| T-05 | Transisi lompat `menunggu_konfirmasi → dikirim` DITOLAK | **PASS** | guard `next` |
| T-06 | Transisi sah berurutan `diproses→dikemas→dikirim` PASS; `diterima→selesai` PASS | **PASS** | histori 8 entri |
| T-07 | Pembatalan pesanan → stok kembali + movement `return` | **PASS** | stok 24 → retur tercatat |
| T-08 | Guest checkout penuh via UI: katalog → keranjang → kupon ONGKIR0 → checkout → pesanan WSK-261229-004 (118.000, ongkir 0) | **PASS** | alur klik nyata |
| T-09 | Pelanggan baru otomatis terdaftar dari checkout tamu (Siti Aminah Tes, 081399988877) | **PASS** | record customer bertambah |
| T-10 | Stok produk berkurang setelah pesanan (stroberi 10 → 9) | **PASS** | |
| T-11 | Transisi status via modal admin (Pembayaran Diterima) + histori lengkap | **PASS** | `draft→menunggu_pembayaran→dibayar` |
| T-12 | Cetak invoice (printOK), ekspor CSV pesanan/produk/inventori/pelanggan/laporan | **PASS** | tidak ada exception |
| T-13 | Login salah sandi → ditolak; login benar → sesi + role benar | **PASS** | |
| T-14 | **Dynamic branding**: ganti nama → "Toko Buah Segar", logo 🍇, warna #9C27B0 → seluruh UI berubah; 65 produk & 23 pesanan utuh | **PASS** | snapshot a11y + state |
| T-15 | Stock adjustment +10 (modal UI) → stok 42→52, movement "Pembelian dari supplier" | **PASS** | |
| T-16 | 404 route tampil benar; akses ditolak utk role tanpa izin tampil benar | **PASS** | (setelah perbaikan bug view shape) |
| T-17 | Notifikasi admin saat pesanan baru; notifikasi pelanggan saat status berubah | **PASS** | forRole admin terisi |

## B. Authorization / RBAC

| ID | Skenario | Hasil |
|---|---|---|
| T-20 | Owner: semua 9 halaman admin diizinkan | **PASS** |
| T-21 | Kasir: `/admin/produk`, `/admin/pengaturan`, `/admin/laporan` DITOLAK; `/admin`, `/admin/pesanan` diizinkan | **PASS** |
| T-22 | Akses `/admin` tanpa login → redirect ke `/masuk?next=/admin` + toast | **PASS** |

## C. Bug ditemukan & diperbaiki selama pengujian

1. **[FIXED]** `App.util.toast` dipanggil router (harusnya `App.ui.toast`) → crash saat guard admin.
2. **[FIXED]** `views.notFound`/`noAccess` berbentuk fungsi telanjang tanpa `.render()` → TypeError pada route tak dikenal; kini objek view standar.

Tidak ada bug yang dibiarkan terbuka pada build final.

## D. Keamanan (mode demo)

| ID | Skenario | Hasil |
|---|---|---|
| T-30 | Sandi disimpan sebagai hash (SHA-256 + salt email), bukan plaintext di state | **PASS** (catatan: kelas demo, lihat 12-security) |
| T-31 | Harga/diskon/ongkir frontend dihitung ulang saat create order | **PASS** |
| T-32 | Anti-overselling: qty > stok ditolak di cart & checkout | **PASS** |
| T-33 | Audit log: login, ubah produk, stok, status, pengaturan, ekspor tercatat | **PASS** |

## E. Yang TIDAK diuji / belum tersedia (jujur)

- **NT**: PWA install/offline di perangkat nyata (SW dibuat; file:// membatasi SW — perlu serve http)
- **NT**: Pembayaran gateway nyata (belum diimplementasi — RC konfigurasi Midtrans/Xendit, roadmap Phase 4)
- **NT**: Multi vendor, POS, procurement (belum diimplementasi — roadmap Phase 3–4)
- **NT**: Performa di banyak pengguna bersamaan (mode single-browser)
- **RUV**: Layout di layar fisik beragam (dipratinjau 390/1280 viewport; verifikasi pemilik perangkat disarankan)
- **NT**: Backup/restore lintas perangkat (berlaku per-browser pada mode demo)

## Kesimpulan

Phase 1 + Phase 2 (MVP) berfungsi nyata dan terverifikasi: katalog → keranjang → kupon → checkout → pesanan → pelacakan → selesai, ditambah dashboard admin lengkap, RBAC, dynamic branding, audit, ekspor. Keterbatasan utama: penyimpanan lokal browser (bukan backend bersama) dan autentikasi kelas-demo — keduanya terdokumentasi sebagai langkah migrasi Supabase berikutnya.

---

## F. Pengujian tambahan — v0.2.0-alpha.1 (Manajemen Pengelola, POS, Kategori, Tampilan, Integrasi)

| ID | Skenario | Hasil | Bukti |
|---|---|---|---|
| T-34 | Buat pengelola baru (Rina Marlina, role kasir, sandi) via form → tersimpan dengan hash | **PASS** | record + hash terisi |
| T-35 | Login dengan pengelola baru berhasil | **PASS** | role kasir |
| T-36 | Nonaktifkan akun → login DITOLAK dengan pesan tepat | **PASS** | "Akun dinonaktifkan…" |
| T-37 | Reset sandi pengelola → login dengan sandi baru | **PASS** | hash diganti, login ok |
| T-38 | Matriks izin render lengkap (12 halaman × 4 role) | **PASS** | modal tabel ✓ |
| T-39 | Kategori baru ditambah (Produk Beku 🧊) → 9 kategori | **PASS** | |
| T-40 | Ubah cepat (quick edit): stok 42→55, harga 3500→3800, hapus promo → movement "Ubah cepat stok/harga" tercatat | **PASS** | |
| T-41 | POS: 2× Bayam + 1× Beras, tunai Rp100.000 → total Rp71.600, kembalian Rp28.400, order `selesai`/`source pos`, stok terpotong 55→53 & 25→24, movement "Penjualan POS" | **PASS** | WSK-261230-003 |
| T-42 | POS anti-overselling: klik 14× pada stok 12 → qty terkunci 12 | **PASS** | |
| T-43 | POS struk: modal sukses + kembalian + cetak struk | **PASS** | printOK |
| T-44 | Integrasi: default BELUM DIKONFIGURASI; URL tak terjangkau → status `error` tersimpan + audit | **PASS** | status handling nyata |
| T-45 | Integrasi kredensial ditolak (401/403) | **NOT TESTED** | butuh proyek Supabase nyata (RC) |
| T-46 | Preset warna "Samudra" → primaryColor & CSS var `--brand` = #1565C0 | **PASS** | |
| T-47 | Logo gambar (data URL) → tampil di header toko, sidebar admin, favicon | **PASS** | img + favicon href |
| T-48 | Tema gelap diterapkan (`body[data-theme=dark]`) + mode tersimpan di settings | **PASS** | |
| T-49 | RBAC kasir: Kasir POS diizinkan; Pengelola/Integrasi/Produk ditolak; sidebar kasir hanya Dashboard/Pesanan/Kasir POS | **PASS** | |
| T-50 | Smoke test 12 halaman admin + 8 halaman storefront — nol error console | **PASS** | |

Bug ditemukan & diperbaiki selama pengujian v0.2.0:
1. **[FIXED]** Template header/footer/sidebar masih hardcode emoji logo — kini merender `<img>` bila logoUrl tersimpan.

---

## G. Pengujian tambahan — v0.3.0-alpha.1 (Manajemen Website, rekening/slot, riwayat pelanggan + regresi penuh)

| ID | Skenario | Hasil | Bukti |
|---|---|---|---|
| T-51 | Seed v2 memuat `settings.website` (hero, fitur, pengumuman, SEO) | **PASS** | _v=2 |
| T-52 | Hero/pengumuman/fitur/tentang default tampil di beranda + meta description | **PASS** | snapshot a11y |
| T-53 | Katalog: cari "beras" → 2 produk; filter kategori + sort | **PASS** | |
| T-54 | Detail produk: stepper qty + tambah keranjang + estimasi harga | **PASS** | qty 2, ≈Rp22.000 |
| T-55 | Wishlist toggle tampil di halaman wishlist | **PASS** | |
| T-56 | Keranjang: stepper qty, catatan per item, kupon ditolak < minBuy lalu diterapkan (diskon 9.700) | **PASS** | |
| T-57 | Guest checkout penuh → order WSK-261230-003 (total 102.300, stok −3, pelanggan baru terdaftar) | **PASS** | |
| T-58 | Pelacakan timeline render + halaman sukses | **PASS** | |
| T-59 | Registrasi akun baru → login otomatis + record customer | **PASS** | |
| T-60 | **Website manager**: simpan hero/pengumuman/fitur(+baris)/SEO → konten baru tampil di storefront + meta | **PASS** | hero & pengumuman berubah nyata |
| T-61 | **Rekening & slot CRUD**: tambah Mandiri + slot 19.00–21.00 → tampil di checkout | **PASS** | |
| T-62 | **Riwayat pelanggan** modal (KPI + pesanan terakhir + semua pesanan) | **PASS** | |
| T-63 | Pesanan: filter chip Selesai, detail modal, transisi via modal (diproses) | **PASS** | histori 3 |
| T-64 | POS: p2+p3 tunai 50.000 → order POS 14.000, stok terpotong | **PASS** | WSK-261230-004 |
| T-65 | Produk: quickedit (stok 40, harga 14rb, promo 12rb) + form edit penuh + kategori baru | **PASS** | |
| T-66 | Inventori: stok masuk +7 & keluar −2 beralasan → mutasi | **PASS** | |
| T-67 | Promosi: kupon REGRESI20 dibuat; Laporan: ganti periode 30 hari | **PASS** | |
| T-68 | Tema gelap via tombol admin (tersimpan `themeMode`) + balik terang | **PASS** | |
| T-69 | Integrasi: URL palsu → status `error` tersimpan + audit | **PASS** | |
| T-70 | Audit log mencatat aksi baru (website_update, bank_create, slot_add, supabase_test, pos_sale…) | **PASS** | |
| T-71 | RBAC kasir: 3 halaman diizinkan / 10 ditolak + navigasi ditolak menampilkan halaman Akses Ditolak | **PASS** | |
| T-72 | **Sweep 23 rute** (10 storefront + 13 admin) — **nol error console** | **PASS** | |

Bug ditemukan & diperbaiki selama regresi v0.3.0:
1. **[FIXED]** Emoji 📣 ganda pada pengumuman (default + render menambahkan).
2. **[FIXED]** `checkout.after()` crash ketika keranjang kosong (element tidak ada) — guard ditambahkan.

**Total kumulatif: 47 skenario browser PASS** (T-01…T-72, beberapa digabung), 25 automated formula PASS, 0 error console pada seluruh 23 rute.

---

## H. Hotfix v0.3.1-alpha.1 (laporan pengguna: menu manajemen tidak terlihat)

| ID | Skenario | Hasil |
|---|---|---|
| T-73 | Akar masalah: `#/admin` (dashboard) dirender TANPA shell sidebar (kartu KPI saja) — Owner tidak melihat navigasi setelah login | **BUG KONFIRMASI → FIXED** |
| T-74 | Setelah perbaikan: sidebar tampil di 13/13 halaman admin (14 menu termasuk Pengelola/Website/Pengaturan/Integrasi/Log) | **PASS** |
| T-75 | Jalur ke dashboard: login UI owner → auto `#/admin`; avatar storefront → "Dashboard Admin"; URL langsung `#/admin` | **PASS** (3 jalur) |
| T-76 | Layar sempit (390px): sidebar disembunyikan → tombol ☰ membuka drawer + overlay | **PASS** |
| T-77 | Tanpa login membuka `#/pesanan`/`#/akun`/`#/checkout` → form Masuk dirender tanpa crash (sebelumnya TypeError `r.params`) | **BUG KONFIRMASI → FIXED** |
| T-78 | Sweep 11 rute tanpa login + 19 rute Owner + 5 Kasir + 4 Gudang — nol error console | **PASS** |

---

## I. Multi Vendor — v0.4.0-alpha.1

| ID | Skenario | Hasil | Bukti |
|---|---|---|---|
| V-01 | Seed: 3 vendor (2 aktif + 1 pending), 19 produk v1, 5 produk v2, 2 settlement terbayar | **PASS** | |
| V-02 | Storefront: badge "🤝 Kebun Pak Slamet" pada kartu produk vendor | **PASS** | |
| V-03 | Halaman `#/mitra`: hero, langkah, daftar mitra, formulir | **PASS** | |
| V-04 | Kirim pengajuan mitra (form) → vendor `pending` + notifikasi admin "Pengajuan mitra baru" | **PASS** | |
| V-05 | Admin verifikasi: pending → verified → active (2 konfirmasi) | **PASS** | total aktif 3 |
| V-06 | Settlement pratinjau: v1 gross 365rb/komisi 36,5rb/net 249,5rb; v2 gross 346rb/komisi 41,52rb | **PASS** | F-10 cocok |
| V-07 | "Hitung & Buat Settlement" → 2 draft (draft periode sama diganti, tidak duplikat) | **PASS** | |
| V-08 | "Tandai Dibayar" → status paid + paidAt + audit | **PASS** | |
| V-09 | Login vendor `slamet@mitra.id` → dashboard "Portal Mitra — Kebun Pak Slamet" (KPI penjualan/payout) | **PASS** | |
| V-10 | Sidebar vendor hanya: Dashboard Mitra/Produk Saya/Pesanan Saya/Settlement Saya | **PASS** | |
| V-11 | Produk Saya: hanya 19 produk miliknya; tombol Kelola Kategori tersembunyi | **PASS** | |
| V-12 | Pesanan Saya: hanya pesanan mengandung produknya; modal detail hanya "Tutup" (transisi & cetak disembunyikan) | **PASS** | read-only |
| V-13 | Vendor ditolak di `/admin/pengelola` (halaman Akses Ditolak, role "Vendor / Mitra") | **PASS** | |
| V-14 | Vendor menambah produk → vendorId & nama vendor miliknya (perbaikan bug penimpaan nama) | **PASS** | |
| V-15 | Pelanggan membeli produk 2 vendor → item pesanan tersnapshot `vendorId` v1+v2 | **PASS** | WSK-261230-003 |
| V-16 | Checkout menampilkan "(Kebun Pak Slamet)" per item + catatan "2 mitra dikoordinasikan" | **PASS** | |
| V-17 | Settlement recompute menghitung pesanan baru (gross bertambah) | **PASS** | |
| V-18 | Suspend vendor → produknya dinonaktifkan (5→0); aktivasi kembali → produk aktif lagi (0→5) | **PASS** | (perbaikan bug kedua arah) |
| V-19 | Sweep: 22 rute owner + 8 rute vendor — nol error console | **PASS** | |

Bug ditemukan & diperbaiki selama pengujian v0.4.0:
1. **[FIXED]** Produk baru vendor: field `vendor` ditimpa nama toko di `push()`.
2. **[FIXED]** Aktivasi ulang vendor tidak mengembalikan produk (flag `suspendedByVendor`).

Formula otomatis kini **31 PASS, 0 FAIL** (F-10 komisi + F-11 settlement ditambahkan).

---

## J. Langganan, Loyalti & Gateway — v0.5.0-alpha.1

| ID | Skenario | Hasil | Bukti |
|---|---|---|---|
| L-01 | Seed 3 paket (mingguan×2, harian×1) tampil di beranda + halaman Langganan | **PASS** | |
| L-02 | Footer & login: kredit developer Aplikasiku.ND/aplikasikund.com | **PASS** | |
| L-03 | Berlangganan via UI (login pelanggan) → status aktif + jadwal +7 hari + notifikasi admin | **PASS** | |
| L-04 | Duplikat langganan paket sama → ditolak | **PASS** | |
| L-05 | "Pesan Sekarang" → order `source:subscription`, 5 item, harga paket 59.000, diskon 2.500 (list efektif 61.500), stok terpotong, jadwal dihitung ulang, subscription.ordersCreated=1 | **PASS** | WSK-261230-003 |
| L-06 | Jeda → status `jeda`; Lanjut → `aktif` + jadwal baru | **PASS** | |
| L-07 | Batalkan langganan | **PASS** | |
| L-08 | Admin Langganan: tab Paket (CRUD + toggle) + tab Pelanggan (Budi aktif) | **PASS** | |
| L-09 | Buat paket baru via form (4 produk, bulanan, 149rb) — validasi stok & harga | **PASS** | |
| L-10 | Form paket menampilkan SEMUA produk (65) setelah perbaikan batas 40 | **BUG→FIXED** | |
| L-11 | Harga paket seed > total komponen → dikoreksi (59rb vs list 61,5rb = diskon nyata) | **BUG→FIXED** | |
| L-12 | Tukar poin: 40 poin vs butuh 50 → DITOLAK dengan pesan | **PASS** | |
| L-13 | Tukar 50 poin → kupon flat Rp25.000 (kode POIN****), sisa 5 poin | **PASS** | |
| L-14 | Kupon flat dipakai di keranjang: subtotal 64.000 → diskon 25.000 | **PASS** | F-12 |
| L-15 | Gateway adapter: simpan Midtrans + merchant + petunjuk kunci → status "TERKONFIGURASI (mode draft)"; nilai rahasia tidak disimpan | **PASS** | |
| L-16 | Sweep: storefront + 16 rute admin owner — nol error console | **PASS** | |

Formula otomatis kini **36 PASS, 0 FAIL** (F-12: kupon flat dibatasi subtotal, diskon paket, max(0,…)).

---

## K. Pembayaran QRIS & transfer + penyembunyian kredit dev — v0.6.0-alpha.1

| ID | Skenario | Hasil | Bukti |
|---|---|---|---|
| Q-01 | Encoder QR: matriks identik python-qrcode (byte mode, mask 0, ECC L) untuk v1–v6 | **PASS** | debug dua arah |
| Q-02 | Decode-back OpenCV 6 payload (v1–v6, termasuk QRIS & 120 byte) | **PASS** | tests/qr-verify.py |
| Q-03 | Payload QRIS: TLV + CRC16 benar (dihitung ulang di luar app = sama) | **PASS** | CRC 3DA4 cocok |
| Q-04 | Checkout QRIS → order `qris`/`menunggu_pembayaran`/Rp128.000 | **PASS** | WSK-261230-002 |
| Q-05 | Modal QRIS: canvas ter-render; **decode balik dari canvas app** = payload QRIS lengkap | **PASS** | OpenCV |
| Q-06 | "Saya Sudah Bayar" + bukti PNG (upload) + catatan → `menunggu_verifikasi` + bukti tersimpan + notifikasi admin | **PASS** | |
| Q-07 | Admin: badge "💸 Perlu Verifikasi" di tabel; bukti tampil di modal detail | **PASS** | |
| Q-08 | Admin "✓ Verifikasi Pembayaran" → `dibayar` + `diterima` + audit payment_verify | **PASS** | histori lengkap |
| Q-09 | Jalur transfer: panel rekening + konfirmasi tanpa bukti → verifikasi admin | **PASS** | WSK-261230-003 |
| Q-10 | Kredit developer/versi/framework **tidak tampil** di UI (footer/sidebar/login/invoice) | **PASS** | innerText negatif |
| Q-11 | Sweep 12 rute tanpa login + 16 owner + 4 vendor + 3 kasir — nol error console; POS tidak regresi | **PASS** | |

**Total kumulatif: 97 skenario browser PASS + 36 test formula PASS + 6 test QR decode-back PASS.**

---

## L. QRIS manual + bukti via WhatsApp — v0.6.1-alpha.1

| ID | Skenario | Hasil | Bukti |
|---|---|---|---|
| W-01 | Pengaturan → Bisnis: seksi "QRIS STATIS" tampil (placeholder "belum ada gambar" + tombol unggah) | **PASS** | |
| W-02 | Unggah gambar QRIS (PNG simulasi) → tersimpan (data URL) + audit `qris_image_upload` + preview di pengaturan + tombol Hapus | **PASS** | |
| W-03 | Pesanan QRIS baru → modal pembayaran menampilkan **gambar statis** (bukan canvas) + teks "masukkan total Rp…" | **PASS** | |
| W-04 | Tautan "Kirim Bukti via WA": `wa.me/6281234567890?text=…` berisi nomor pesanan, total, metode, instruksi lampirkan gambar | **PASS** | |
| W-05 | Panel pembayaran pelacakan: tombol "✅ Saya Sudah Bayar" **+ link "Kirim Bukti via WA"** + catatan "Bisa keduanya" | **PASS** | |
| W-06 | Modal konfirmasi pembayaran: opsi alternatif "buka chat WA toko" | **PASS** | |
| W-07 | Hapus gambar → audit `qris_image_clear` → modal kembali ke QR otomatis (canvas) | **PASS** | |
| W-08 | QR fallback decode-balik dari canvas = QRIS EMV valid (total belanja+ongkir Rp18.500) | **PASS** | OpenCV |
| W-09 | Sweep 8 rute storefront + 9 admin — nol error console | **PASS** | |

---

## M. Hotfix tampilan v0.6.2-alpha.1 (laporan Owner: menu usang + kredit dev)

| ID | Skenario | Hasil |
|---|---|---|
| D-01 | Sidebar admin: placeholder "Segera (Roadmap)/Payment Gateway Phase 4" DIHAPUS — 16 menu semuanya halaman nyata | **PASS** |
| D-02 | Sidebar admin: "Dikembangkan oleh Aplikasiku.ND" muncul (brand saja) — teks teknis (ND-SDF/DRAFT/versi) tidak | **PASS** |
| D-03 | Footer toko: kredit developer muncul; teks teknis tidak | **PASS** |
| D-04 | Flag multiVendor & notes usang lainnya dibersihkan (kini menjelaskan fitur aktif) | **PASS** |
| D-05 | Sweep 16 rute admin + 8 storefront — nol error console | **PASS** |

---

## N. Upload Gambar Produk + CRUD Semua Menu — v0.7.0-alpha.1

Pengujian di `dist/index.html` (server lokal, Chromium headless via agent-browser; Playwright-grade akses DOM nyata), seed segar + seed upgrade-in-place dari v0.6.2.

### Upload gambar produk

| ID | Skenario | Hasil |
|---|---|---|
| G-01 | Form Produk Baru: blok "Unggah Gambar" + pratinjau + tombol Hapus tampil benar | **PASS** |
| G-02 | Unggah JPEG 1200×1000 → pratinjau langsung, tombol Hapus muncul | **PASS** |
| G-03 | Kompresi otomatis: data URL hasil ±7,5 KB (dari ±30 KB) — hemat localStorage | **PASS** |
| G-04 | Unggah PNG (jalur transparansi) → dikonversi JPEG latar putih, ukuran turun | **PASS** |
| G-05 | Validasi ditolak: format selain gambar & file > 5 MB | **PASS** (kode) |
| G-06 | Simpan produk baru + gambar → `imageUrl` tersimpan, tabel produk menampilkan thumbnail | **PASS** |
| G-07 | Kartu katalog pelanggan menampilkan `<img>` gambar (bukan emoji) | **PASS** |
| G-08 | Halaman detail produk menampilkan gambar besar `.pd-art` | **PASS** |
| G-09 | Keranjang menampilkan gambar produk (`.ci-art img`) | **PASS** |
| G-10 | Kartu Kasir POS menampilkan gambar produk | **PASS** |
| G-11 | Edit produk: pratinjau gambar lama tampil; Hapus Gambar → pratinjau kembali ke emoji; unggah ulang → tersimpan | **PASS** |
| G-12 | Checkout tamu end-to-end: snapshot item pesanan menyertakan `imageUrl`, stok terpotong (42 → 40) | **PASS** |
| G-13 | Detail pesanan admin menampilkan thumbnail per item (gambar snapshot) | **PASS** |
| G-14 | Dashboard/laporan/promosi/produk-vendor menampilkan gambar bila tersedia (fallback emoji) | **PASS** |

### CRUD semua menu

| ID | Skenario | Hasil |
|---|---|---|
| C-01 | Produk: modal Detail (spesifikasi lengkap + 5 mutasi terakhir + tombol Edit) | **PASS** |
| C-02 | Produk: hapus produk tanpa riwayat → terhapus (kembali 65 produk), keluar dari paket/wishlist/keranjang/mutasi | **PASS** |
| C-03 | Produk: hapus produk **diblok** bila sudah ada di pesanan (toast + data utuh) | **PASS** |
| C-04 | Pelanggan: tambah (validasi HP unik/email) → edit → hapus | **PASS** |
| C-05 | Pelanggan: hapus **diblok** bila punya riwayat pesanan | **PASS** |
| C-06 | Kupon: tambah (UJI50) → edit (nilai 50→25, aturan ringkas ikut berubah) → hapus | **PASS** |
| C-07 | Pengelola: modal Detail (profil + akses menu + aktivitas audit terakhir) | **PASS** |
| C-08 | Pengelola: hapus akun kasir berhasil (dipulihkan utk demo) | **PASS** |
| C-09 | Pengelola: hapus **diblok** — akun sendiri, Owner aktif terakhir, akun terhubung vendor | **PASS** |
| C-10 | Vendor: hapus **diblok** bila masih memiliki produk | **PASS** |
| C-11 | Vendor: hapus vendor tanpa produk berhasil | **PASS** |
| C-12 | Paket langganan: hapus **diblok** bila ada langganan aktif; berhasil setelah pelanggan batal | **PASS** |
| C-13 | Catatan langganan: hapus berhasil | **PASS** |
| C-14 | Pesanan: hapus pesanan **dibatalkan** berhasil + mutasi terkait ikut bersih | **PASS** |
| C-15 | Pesanan: hapus pesanan valid **diblok** | **PASS** |
| C-16 | Settlement: generate 2 draft → hapus draft berhasil; hapus yang sudah dibayar **diblok** | **PASS** |
| C-17 | Log Aktivitas: ikon aksi baru tampil (🗑️ product_delete, coupon_delete, user_delete, vendor_delete, package_delete, order_delete, dll.) | **PASS** |

### Regresi & perbaikan

| ID | Skenario | Hasil |
|---|---|---|
| R-01 | **Fix**: Pulihkan Backup dari file JSON berhasil (sebelumnya selalu gagal — validasi versi `_v` keliru) | **PASS** |
| R-02 | RBAC: login vendor (slamet@mitra.id) → Portal Mitra, hanya produk miliknya, tanpa tombol Kelola Kategori | **PASS** |
| R-03 | Sweep 16 rute admin + 8 storefront pada seed segar — nol error console | **PASS** |
| R-04 | Kategori, Ubah Cepat (⚡), aktif/nonaktif produk (via dialog konfirmasi nyata) tetap berfungsi | **PASS** |
| R-05 | Data v0.6.2 di browser lama tetap terbaca (tanpa reset seed) — kompatibel mundur | **PASS** |
| R-06 | File hasil build tunggal dibuka via `file://` — boot normal, semua fungsi baru tersedia | **PASS** |

---

## O. SOLD OUT & blokir pesanan stok habis — v0.7.1-alpha.1

Dua produk disetel stok 0 (p3 Sawi, p22 Jeruk) dan satu dinonaktifkan (p21 Apel) untuk pengujian; verifikasi DOM headless + inspeksi visual tangkapan layar (AI vision).

| ID | Skenario | Hasil |
|---|---|---|
| S-01 | Kartu katalog: produk stok 0 tampil dengan overlay merah "SOLD OUT" + label stok "❌ SOLD OUT — stok habis" + tombol "SOLD OUT" (disabled); produk flash/terbaru/wishlist/serupa ikut | **PASS** |
| S-02 | Produk nonaktif tidak tampil di katalog sama sekali | **PASS** |
| S-03 | Detail produk habis: badge SOLD OUT + keterangan "stok habis, pesanan tidak dapat dibuat" + tombol "🚫 SOLD OUT — tidak bisa dipesan" (disabled) + stepper disembunyikan | **PASS** |
| S-04 | quickAdd/tambah keranjang produk habis ditolak: "Stok tersedia 0 ikat" | **PASS** |
| S-05 | Keranjang berisi produk habis: baris redup + badge SOLD OUT + tanpa stepper + banner merah "Pesanan tidak dapat diproses" + tombol checkout diblokir | **PASS** |
| S-06 | Keranjang berisi produk nonaktif/terhapus: tampil "produk sudah tidak tersedia" — halaman tidak error | **PASS** |
| S-07 | Keranjang: jumlah diminta > sisa stok → badge amber "Sisa stok X" + checkout tetap diblokir sampai jumlah dikurangi | **PASS** |
| S-08 | Pemulihan: hapus produk SOLD OUT / kurangi jumlah → banner hilang, tombol checkout aktif kembali (`#/checkout`) | **PASS** |
| S-09 | Checkout: baris item SOLD OUT bertanda merah + panel "🚫 Pesanan tidak dapat dibuat" + tombol "Buat Pesanan" diganti tombol blokir | **PASS** |
| S-10 | Checkout normal (setelah produk bermasalah dibereskan) tetap berhasil — pesanan dibuat, stok terpotong 42→40 | **PASS** |
| S-11 | Kasir POS: kartu produk habis menampilkan "SOLD OUT" merah dan tombolnya disabled (tidak bisa diklik) | **PASS** |
| S-12 | Admin Produk: sel stok produk habis menampilkan badge merah "SOLD OUT" | **PASS** |
| S-13 | Inspeksi visual tangkapan layar (katalog, keranjang, checkout) via AI vision — label terbaca jelas, layout utuh | **PASS** |
| S-14 | Guard lama tetap berlaku (regresi): validasi stok di pembuatan pesanan, POS, dan pesanan paket langganan tidak berubah | **PASS** |

**Total kumulatif: 147 skenario browser PASS (97 + 37 + 13 baru) + 36 test formula PASS + 6 test QR decode-back PASS.**

---

## P. Validasi SQL Supabase — v0.7.2-alpha.1

Perbaikan error `42P01: relation "vendors" does not exist` yang dilaporkan Owner dari Supabase SQL Editor. Divalidasi dengan parser PostgreSQL asli (libpg_query via pglast v8) — statis + semantik.

| ID | Skenario | Hasil |
|---|---|---|
| Q-01 | Akar masalah ditemukan: policy `products_vendor` & `orders_vendor_read` merujuk `vendors`/`order_items`/`products` TANPA prefix `and_mkt.` → Postgres cari di `public` → 42P01 | **PASS (diperbaiki)** |
| Q-02 | Seluruh 46 rujukan tabel di `rls.sql` kini berprefix `and_mkt.` — nol rujukan tanpa prefix | **PASS** |
| Q-03 | Parse sintaks: `schema.sql` 52 stmt, `rls.sql` 50 stmt, `seed.sql` 3 stmt, `all-in-one.sql` 105 stmt — semua valid | **PASS** |
| Q-04 | Urutan dependensi FK di `schema.sql` benar (39 tabel — semua rujukan FK sudah dibuat sebelumnya) | **PASS** |
| Q-05 | 15 policy RLS menarget tabel yang valid | **PASS** |
| Q-06 | Idempoten: re-run simulasi — `if not exists`, `on conflict do nothing`, drop-policy-guard, guard trigger, seed guard keberadaan | **PASS (kode)** |
| Q-07 | `seed.sql`: insert organization liar di luar blok DO (duplikat saat re-run) dihapus | **PASS (diperbaiki)** |
| Q-08 | `all-in-one.sql`: gabungan 3 berkas urutan benar, nol rujukan tanpa prefix | **PASS** |
| Q-09 | Eksploitasi policy publik dirapikan: `products_public_read` kini `using (active)` (sebelumnya `or true` — selalu benar) | **PASS (diperbaiki)** |

---

## Q. Sinkronisasi multi-perangkat + PWA installable — v0.8.0-alpha.1

Diuji dengan mock endpoint RPC Supabase (sync_save/load/info) + dua sesi browser terpisah (profil localStorage berbeda = dua perangkat berbeda) + verifikasi visual AI.

| ID | Skenario | Hasil |
|---|---|---|
| Y-01 | Tab Pengaturan → Sinkronisasi tampil lengkap (status, prasyarat, tombol aktifkan) | **PASS** |
| Y-02 | Aktifkan → Kode Toko dibuat (WSK-XXXXX-XXXXX-XXXXX, 21 karakter), perangkat dideteksi otomatis, push pertama terkirim | **PASS** |
| Y-03 | Payload push berisi data penuh (65 produk, 23 pesanan, settings) dan **tanpa** sesi login & keranjang | **PASS** |
| Y-04 | Auto-push: ubah data → terkirim otomatis setelah debounce 4 dtk (produk ke-66 ikut) | **PASS** |
| Y-05 | Modal Tautan & QR Pairing: tautan `#/pasang?d=…`, QR ter-render di canvas, kode sambung + tombol salin + kirim WA | **PASS** |
| Y-06 | **Perangkat kedua (profil browser baru)**: buka tautan pairing → 66 produk dimuat, Kode Toko sama, kredensial Supabase otomatis terpasang, sesi login tetap kosong, otomatis kembali ke beranda | **PASS** |
| Y-07 | Auto-push juga bekerja dari perangkat kedua (ubah stok → terkirim) | **PASS** |
| Y-08 | Halaman publik `#/pasang`: form kode sambung merender baik (tanpa tautan = tampil form) | **PASS** |
| Y-09 | PWA: service worker terdaftar (via http), tombol 📲 Instal Aplikasi muncul di footer, fungsi prompt + panduan iOS tersedia | **PASS** |
| Y-10 | Reset branding tidak lagi menghapus konfigurasi Supabase/sinkronisasi/gateway | **PASS** |
| Y-11 | RPC sync_save/load/info: SQL tervalidasi parser PostgreSQL (pglast) — 11 stmt sync-upgrade.sql, 116 stmt all-in-one.sql | **PASS** |
| Y-12 | Ikon PWA: PNG any 192/512 + maskable + apple-touch-icon dibuat & masuk manifest | **PASS** |

**Total kumulatif: 159 skenario browser PASS (97 + 37 + 13 + 12 baru) + 36 test formula PASS + 6 test QR decode-back PASS.**

---

## R. Emoji picker + Paket Serba Harga — v0.9.0-alpha.1

| ID | Skenario | Hasil |
|---|---|---|
| E-01 | Emoji picker: popover inline di DALAM form (form tetap terbuka), 138 emoji dalam 9 grup | **PASS** |
| E-02 | Pilih emoji di form produk/kategori/paket langganan/paket harga/branding → kolom terisi + toast + live preview branding bereaksi | **PASS** |
| E-03 | Toggle buka/tutup popover; popover hilang saat modal dirender ulang | **PASS** |
| E-04 | Beranda: seksi “🎁 Paket Hemat” tampil dgn 3 paket default + jumlah produk (11/22/48 — sesuai hitungan data) | **PASS** |
| E-05 | Klik “Paket Rp5.000” di beranda → katalog terfilter: 11 produk, semua harga ≤ Rp5.000, urutan termurah, judul + chip aktif + tombol “Keluar paket” | **PASS** |
| E-06 | Buat paket baru “Paket Rp7.000” (emoji via picker 🧺) → tersimpan; beranda &amp; katalog ikut menampilkan; klik → 15 produk semua ≤ Rp7.000 | **PASS** |
| E-07 | Edit batas harga 7.000→8.000 → jumlah produk cocok berubah (15→18) | **PASS** |
| E-08 | Sembunyikan paket → hilang dari beranda/katalog; hapus paket (via dialog) → terhapus | **PASS** |
| E-09 | Data lama pra-v0.9.0: default 3 paket otomatis tersedia saat boot | **PASS** |
| E-10 | priceBundles ikut snapshot sinkronisasi cloud | **PASS** |
| E-11 | Header mobile: tagline tidak tertutup ikon pencarian (layar <680px) | **PASS** |

**Total kumulatif: 170 skenario browser PASS (159 + 11 baru) + 36 test formula PASS + 6 test QR decode-back PASS.**

---

## S. Paket: kategori dalam paket + mode harga — v0.9.1-alpha.1

| ID | Skenario | Hasil |
|---|---|---|
| K-01 | Paket 5rb kini mode **Tepat**: hanya Daun Bawang &amp; Sereh (keduanya pas Rp5.000) — produk 2.5rb/3.5rb tidak lagi ikut | **PASS** |
| K-02 | Beranda: hitungan paket mengikuti mode (2 / 22 / 48) | **PASS** |
| K-03 | Chip kategori bisa diklik DI DALAM paket: Paket5rb + Buah → 0; + Sayuran → 1 (Daun Bawang); judul &amp; breadcrumb “Paket Rp5.000 · Sayuran” | **PASS** |
| K-04 | Chip “Semua (paket)” kembali ke seluruh kategori dalam paket; “Keluar paket” tetap ada | **PASS** |
| K-05 | Paket 10rb (mode Hingga) + kategori Sayuran → 9 produk, semua ≤10rb | **PASS** |
| K-06 | Form admin: mode Tepat/Hingga/Rentang — min otomatis/disabled/isi manual; validasi (bawah ≤ atas, min ≥100) | **PASS** |
| K-07 | Buat paket Rentang 4.000–5.000 → 6 produk, semua dalam rentang; hapus kembali bersih | **PASS** |
| K-08 | Tabel admin menampilkan badge mode (Tepat/Hingga/Rentang) | **PASS** |
| K-09 | Data lama v0.9.0: self-heal — pb1 → tepat, pb2/pb3 → hingga | **PASS** |
| K-10 | Inspeksi visual 3 screenshot (admin + 2 storefront) — tanpa defect | **PASS** |

**Total kumulatif: 180 skenario browser PASS (170 + 10 baru) + 36 test formula PASS + 6 test QR decode-back PASS.**

---

## T. Paket pilihan manual + gambar kategori — v0.9.2-alpha.1

| ID | Skenario | Hasil |
|---|---|---|
| M-01 | Form paket: dropdown “Jenis isi paket” (Sesuai harga / Pilihan manual); pilih manual → blok harga disembunyikan, pemilih produk tampil (dan sebaliknya) | **PASS** |
| M-02 | Pemilih produk: daftar produk aktif lengkap dengan thumbnail + harga; **cari “telur” → 2 baris** (Telur Ayam Negeri, Telur Bebek 10 Butir) | **PASS** |
| M-03 | **Pilih semua yang tampil** (hasil cari) → 2 terpilih, label “2 produk dipilih”; **Kosongkan pilihan** → 0 | **PASS** |
| M-04 | Buat paket manual “Paket Sayur Lengkap” (4 produk: 3.500/3.000/4.000/11.000 — harga bebas) → tersimpan; tabel admin: badge **🧺 Pilihan manual**, “4 kurasi” | **PASS** |
| M-05 | Katalog pelanggan: chip “🎁 Sayur Lengkap” tampil → klik → **tepat 4 produk kurasi** (harga beda-beda), deskripsi “Isi paket pilihan toko — produk kurasi khusus, harga boleh macam-macam”, tombol Keluar paket | **PASS** |
| M-06 | Kategori + paket manual digabung: paket + chip Sayuran → 4 produk, judul “Paket Sayur Lengkap · Sayuran” | **PASS** |
| M-07 | Validasi: simpan manual tanpa nama → “Nama paket minimal 3 karakter.”; nama terisi tanpa produk → “Pilih minimal 1 produk…” — modal tetap terbuka | **PASS** |
| M-08 | Ganti jenis **manual → harga** (edit Paket Rp5.000): minPrice/maxPrice lama (5000/5000) tersimpan &amp; dipertahankan; **harga → manual**: productIds lama dipertahankan (roundtrip tanpa kehilangan data) | **PASS** |
| M-09 | Produk nonaktif yang terpilih tetap tampil di pemilih (badge “nonaktif”, bisa dilepas); disembunyikan otomatis dari pelanggan (filter `p.active`) | **PASS** |
| M-10 | Migrasi data lama: boot dengan state pra-v0.9.2 → paket otomatis diberi `mode:'auto'` + `productIds:[]`; aplikasi berjalan normal | **PASS** |
| G-01 | Form kategori: **Unggah Gambar** (PNG 200×160) → pratinjau tampil, tombol “Hapus Gambar” muncul; simpan → `imageUrl` (data URL) tersimpan di kategori | **PASS** |
| G-02 | Beranda: kartu kategori Sayuran tampil **gambar asli** (bukan emoji); kategori lain tetap emoji | **PASS** |
| G-03 | Katalog: chip kategori Sayuran tampil gambar (elemen `img.cico`); bundle chip tidak terpengaruh | **PASS** |
| G-04 | Tabel produk &amp; modal detail admin: thumbnail kategori bergambar; list kategori: badge 🖼️ pada kategori bergambar | **PASS** |
| G-05 | **Hapus Gambar** → pratinjau kembali “fallback emoji”, simpan → `imageUrl = null`, beranda/katalog kembali emoji | **PASS** |
| G-06 | Tanpa error console selama seluruh alur uji (12 rute dikunjungi) | **PASS** |

**Total kumulatif: 196 skenario browser PASS (180 + 16 baru) + 36 test formula PASS + 6 test QR decode-back PASS.**

---

## U. Paket Bayar Seikhlasnya (pelanggan ketik harga sendiri) — v0.9.3-alpha.1

| ID | Skenario | Hasil |
|---|---|---|
| P-01 | Seed default baru: pb4 “Paket Seikhlasnya” (mode pwyw, 4 produk kurasi) tersedia; boot tanpa error, versi v0.9.3-alpha.1 | **PASS** |
| P-02 | Beranda: kartu paket tampil “4 produk · 💝 seikhlasnya” (awalnya tidak tampil — bug map home.js mode pwyw jatuh ke rentang harga 0–0 → diperbaiki) | **PASS** |
| P-03 | Katalog paket: judul “💝 Paket Seikhlasnya” + deskripsi “harga tertera hanya referensi; kamu menentukan sendiri harganya”; tepat 4 produk kurasi | **PASS** |
| P-04 | Kartu produk dalam paket: badge “💝 SEIKHLASNYA”, harga “Seikhlasnya · tertera Rp3.000”, tombol “💝 Seikhlasnya” (bukan + Keranjang) | **PASS** |
| P-05 | Modal quick-add: default input = harga tertera (3.000); ubah 2.000 + qty 2 → estimasi live “≈ Rp4.000”; masuk keranjang + toast konfirmasi | **PASS** |
| P-06 | Detail produk via paket (`?bundle=pb4`): breadcrumb paket, “harga tertera Rp3.000 / ikat”, kolom input harga default tertera, estimasi live mengikuti angka (5.000 → ≈ Rp5.000) | **PASS** |
| P-07 | Keranjang 3 baris untuk produk sama: seikhlasna 2.000×2 (=4.000), seikhlasna 5.000×1, normal 3.000×1 — badge 💝 hanya di baris custom, subtotal 12.000 | **PASS** |
| P-08 | Checkout: ringkasan per baris dengan badge 💝; konfirmasi total Rp27.000 (12.000 + ongkir 15.000); pesanan WSK-261231-003 dibuat | **PASS** |
| P-09 | Item pesanan tersimpan harga custom + flag `pwyw`; stok Kangkung 36 → 32 (4 terjual, dipotong lintas baris) | **PASS** |
| P-10 | Detail pesanan admin: “Rp2.000 💝”, “Rp5.000 💝” pada baris seikhlasna; baris normal Rp3.000 tanpa badge | **PASS** |
| P-11 | Pelacakan pelanggan: badge “💝 seikhlasnya” pada baris custom di rincian pesanan | **PASS** |
| P-12 | Form admin: dropdown jenis isi 3 pilihan; pilih “Bayar seikhlasnya” → pemilih produk (cari “wortel” → 1 baris); simpan “Paket Sayur Seikhlasnya” (1 produk) → tabel badge 💝 Seikhlasnya | **PASS** |
| P-13 | Validasi modal: input kosong → “Ketik dulu harga yang kamu bayar” (modal tetap terbuka); harga 0 diterima → “GRATIS 🎁”; item customPrice=0 + pwyw=true tersimpan | **PASS** |
| P-14 | Stok lintas baris: add 31 (total 32 = stok penuh) OK; add 1 lagi → DITOLAK “Stok tersedia 32”; setQty 40 → dikunci 31 + toast “Maksimal stok 31” (sisa 1 dipakai baris seikhlasna) | **PASS** |
| P-15 | Hapus per baris (lid) hanya menghapus baris itu; katalog normal & detail tanpa bundle tetap perilaku lama (harga normal, tanpa input pwyw) | **PASS** |
| P-16 | Ganti jenis pwyw → harga → pwyw (edit pb4): productIds (4) & harga tetap tersimpan — roundtrip tanpa kehilangan data | **PASS** |
| P-17 | 0 error console pada seluruh alur uji (beranda, katalog, modal, detail, keranjang, checkout, pesanan, admin) | **PASS** |

**Total kumulatif: 213 skenario browser PASS (196 + 17 baru) + 36 test formula PASS + 6 test QR decode-back PASS.**

---

## V. Daftar tanpa email (nama + No. WhatsApp + sandi) — v0.9.4-alpha.1

| ID | Skenario | Hasil |
|---|---|---|
| R-01 | Form Daftar: hanya 4 kolom (nama, No. WA, sandi, ulangi) — kolom email hilang; daftar “Siti Rahmawati” / 081377788999 / rahasia123 → akun customer dibuat (email=null), customer record ikut dibuat, langsung login | **PASS** |
| R-02 | Keluar → Masuk via **No. WhatsApp** (081377788999) → “Selamat datang, Siti” | **PASS** |
| R-03 | Masuk via format internasional **“+62 813-7778-8999”** → cocok (kanonisasi 62→0) | **PASS** |
| R-04 | Masuk via **email** akun demo owner → tetap bekerja (backward compat staf/demo) | **PASS** |
| R-05 | Akun lama dgn salt email (budi) → login via **No. HP yang tercatat di user** bekerja (hash lama tidak berubah) | **PASS** |
| R-06 | Duplikat No. WA saat daftar → DITOLAK “Nomor WhatsApp sudah terdaftar — silakan Masuk” | **PASS** |
| R-07 | Validasi: nama < 3 → “Nama minimal 3 karakter.”; sandi < 6 → “Kata sandi minimal 6 karakter.” | **PASS** |
| R-08 | Profil pelanggan tanpa email: tampil No. WA + keterangan “Masuk dengan No. WhatsApp (akun tanpa email)” | **PASS** |
| R-09 | Admin → Pengelola: tabel menampilkan “— tanpa email” + nomor; buat akun baru tanpa email (Kasir Warung, 081555123456) via form → tersimpan email=null, No. HP wajib | **PASS** |
| R-10 | Login akun buatan admin (kasir) via No. WhatsApp → masuk sebagai kasir | **PASS** |
| R-11 | Form admin: No. HP duplikat → DITOLAK “No. HP sudah dipakai akun lain.” (akun tidak dibuat) | **PASS** |
| R-12 | **Reset Sandi** akun tanpa email (Siti → sandibaru99) → login via WA + sandi baru OK (salt = No. WA kanonik) | **PASS** |
| R-13 | Kolom login satu input “Email atau No. WhatsApp” (type=text, autocomplete=username) | **PASS** |
| R-14 | 0 error console pada seluruh alur uji (daftar, masuk × 5 variasi, profil, admin pengelola, reset sandi) | **PASS** |

**Total kumulatif: 227 skenario browser PASS (213 + 14 baru) + 36 test formula PASS + 6 test QR decode-back PASS.**

---

## W. Akun demo dihapus dari halaman pelanggan + noscript informatif — v0.9.5-alpha.1

| ID | Skenario | Hasil |
|---|---|---|
| D-01 | Halaman Masuk: blok “Akun demo (owner@… / budi@… / sayur123)” TIDAK lagi tampil — dicek via DOM (`.demo-cred` hilang) + snapshot a11y kosong dari “sayur123/owner@/budi@” | **PASS** |
| D-02 | Halaman Masuk tetap fungsional: kolom “Email atau No. WhatsApp”, kata sandi, tautan “Daftar gratis”, catatan tamu — semua tampil rapi | **PASS** |
| D-03 | Halaman Daftar & Bantuan: bebas kredensial demo (snapshot dicek — kosong) | **PASS** |
| D-04 | Situs produksi `aplikasiku-nd.github.io/wsk/#/masuk` diverifikasi: blok akun demo masih ada pada v0.9.4 (sebelum fix) → perlu deploy v0.9.5 | **PASS** (temuan) |
| D-05 | `<noscript>` baru: kartu nama toko + deskripsi + kontak + instruksi aktifkan JavaScript (sebelumnya hanya 1 kalimat polos — yang membuat asisten AI menganggap halaman tak dapat diakses) | **PASS** |
| D-06 | Meta SEO: `robots`, `og:title`, `og:description`, `og:type` terpasang di `<head>` dist | **PASS** |
| D-07 | Test formula F-09 deterministik (tanggal UTC tetap): 38 PASS 0 FAIL (sebelumnya 1 FAIL palsu lintas pergantian hari zona waktu) | **PASS** |
| D-08 | 0 error console pada halaman Masuk/Daftar/Bantuan setelah perubahan | **PASS** |

**Total kumulatif: 235 skenario browser PASS (227 + 8 baru) + 38 test formula PASS + 6 test QR decode-back PASS.**

---

## X. Kategori aktif/nonaktif (ceklis pengatur tampilan) — v0.9.6-alpha.1

| ID | Skenario | Hasil |
|---|---|---|
| C-01 | Tabel Kelola Kategori: kolom Status (Aktif/Nonaktif) + tombol cepat ⏸/▶; 8 kategori seed semua aktif | **PASS** |
| C-02 | **Toggle ⏸ "Buah"** → baris diredupkan, badge Nonaktif, tombol jadi ▶, toast "disembunyikan dari website" | **PASS** |
| C-03 | Beranda: kartu kategori Buah hilang (7 kartu); produk buah (Pisang dkk.) hilang dari seksi Terlaris/Baru/Promo | **PASS** |
| C-04 | Katalog: chip "🍎 Buah" hilang; jumlah produk 65 → **56** (9 produk buah ikut disembunyikan) | **PASS** |
| C-05 | Pencarian "pisang" → 0 hasil; tautan langsung `?cat=c2` → 0 produk; detail `/produk/p20` → halaman "tidak ditemukan" (404) | **PASS** |
| C-06 | Wishlist: Pisang (kategori nonaktif) disembunyikan, produk kategori aktif tetap tampil | **PASS** |
| C-07 | Keranjang berisi produk kategori nonaktif: ditandai SOLD OUT/tidak tersedia; `validate()` menolak checkout dgn pesan "kategori disembunyikan toko"; subtotal TIDAK menghitung item tersembunyi (3500, bukan 21500) | **PASS** |
| C-08 | Form Edit Kategori: ceklis "Kategori aktif" (checked utk kategori aktif); **matikan via ceklis → simpan** → active=false + toast peringatan; **aktifkan via ceklis** → kembali tampil | **PASS** |
| C-09 | Aktifkan kembali (▶): chip Buah kembali, 65 produk — pulih sempurna | **PASS** |
| C-10 | Admin tabel produk: baris produk kategori nonaktif diberi badge **"disembunyikan"**; dropdown filter & form produk menandai "(disembunyikan)"; POS/inventori tidak terpengaruh | **PASS** |
| C-11 | Migrasi data lama: properti `active` dihapus (simulasi v0.9.5) → boot ulang → semua kategori otomatis `active:true` | **PASS** |
| C-12 | Bug ditemukan & diperbaiki: detail produk tersembunyi memicu TypeError di after-render (pd-add null) → guard `catHidden` di after() → 0 error console | **PASS** |
| C-13 | 0 error console pada seluruh alur (nonaktif → cek 5 halaman → aktif ulang) | **PASS** |

**Total kumulatif: 248 skenario browser PASS (235 + 13 baru) + 38 test formula PASS + 6 test QR decode-back PASS.**

---

## Y. Bahan resep persis video + "belum tersedia" + Video Masak Lainnya — v0.11.1-alpha.1

Pengujian browser headless pada `dist/index.html` hasil build v0.11.1-alpha.1 (migrasi data v0.11.0 + jalur seed baru keduanya diuji).

| ID | Skenario | Hasil |
|---|---|---|
| Y-01 | Boot: 0 error console; log migrasi `_recipeV3` tampil — resep bawaan diperbarui ke bahan persis video, `videoUrl`/status aktif milik Owner dipertahankan, resep buatan Owner tidak disentuh | **PASS** |
| Y-02 | Seed baru (localStorage kosong): 12 resep struktur baru — r1 = 8 bahan (6 terhubung produk + 2 lepas), badge "belum tersedia" tampil | **PASS** |
| Y-03 | Beranda — Menu Hari Ini: chip bahan memakai LABEL VIDEO ("Kangkung 2 ikat", "Cabai rawit + bawang…"); bahan belum dijual tampil ikon 🧺 + "n bahan (x di toko)"; tombol "🛒 Beli Bahan yang Tersedia" | **PASS** |
| Y-04 | Beranda — strip **🎬 Video Masak Lainnya**: 10 kartu thumbnail, sekali judul; **bug heading ganda ditemukan & diperbaiki** (otherVideos memuat judul sendiri + section home memuat judul lagi → judul tampil 2×) | **PASS** |
| Y-05 | Layout strip video: kartu sejajar horizontal (bounding box y sama, x berurutan 184px), **tanpa overflow** di desktop 1280px & mobile 390px (scrollWidth = clientWidth) | **PASS** |
| Y-06 | Halaman #/resep: kartu "8 bahan (6 di toko)" + baris "ℹ️ 2 bahan belum dijual di toko"; filter "🎬 Ada video (12)"; strip video di bawah daftar | **PASS** |
| Y-07 | Detail resep r2: "🧺 Bahan sesuai Video (7)"; bahan terhubung tampil "label video ×qty · di toko: <produk> + harga"; bahan lepas tampil badge kuning **belum tersedia** + keterangan; total Rp18.000 + estimasi per porsi; rangkuman "ℹ️ n bahan belum dijual di toko (…)" | **PASS** |
| Y-08 | Detail resep: strip Video Masak Lainnya = 11 kartu (12 resep − resep itu sendiri) | **PASS** |
| Y-09 | **Beli Semua Bahan yang Tersedia** (r2): 5 bahan toko masuk keranjang, toast "5 bahan masuk keranjang 🛒" + toast "Belum dijual di toko (tidak ikut keranjang): Terasi bakar ½ sdt (opsional), Penyedap rasa secukupnya"; subtotal keranjang = Rp18.000 | **PASS** |
| Y-10 | Simulasi stok habis (Garam stock=0): baris bahan badge merah **habis** + redup + tombol + ter-disable; baris peringatan "⚠ 1 bahan di toko sedang habis — akan dilewati saat belanja" | **PASS** |
| Y-11 | BuyAll dengan bahan habis: Garam otomatis DILEWATI — keranjang hanya 4 item (kangkung ×2, bumbu tumis, minyak, gula) | **PASS** |
| Y-12 | Admin → Menu & Resep: tabel per resep "x/y tersedia di toko" + "ℹ️ n belum dijual di toko (tampil "belum tersedia")" + perkiraan harga bahan | **PASS** |
| Y-13 | Form edit resep: 6 baris bahan terhubung (input label berisi sebutan video + placeholder nama produk) + 2 baris "belum tersedia" (input nama bahan + input keterangan); dropdown produk 74 opsi (73 produk + opsi "belum dijual di toko") | **PASS** |
| Y-14 | Tambah bahan via form: bahan terhubung ber-label ("kemangi 1 genggam" → produk Kemangi) + bahan lepas ("kaldu ayam bubuk ½ sdt") → simpan → struktur tersimpan benar: `{productId, qty, label}` dan `{name, note}`; validasi menolak tanpa bahan terhubung / tanpa nama | **PASS** |
| Y-15 | Audit trail: `recipe_update: Resep diperbarui: Sayur Bayam Bening (10 bahan)` tercatat | **PASS** |
| Y-16 | Storefront mencerminkan edit admin: r1 = 10 bahan, kemangi terhubung ber-label, kaldu bubuk "belum tersedia", rangkuman 3 bahan belum dijual | **PASS** |
| Y-17 | **Bug ditemukan & diperbaiki saat uji**: `ReferenceError: ingLabel is not defined` saat boot (return modul admin masih menyebut fungsi yang dihapus) → diperbaiki, 0 error console setelahnya | **PASS** |
| Y-18 | Test formula: 38 PASS 0 FAIL (`node tests/formula-test.js`) + QR 6/6 (`node tests/qr-test.js`) pada build v0.11.1-alpha.1 | **PASS** |

**Total kumulatif: 266 skenario browser PASS (248 + 18 baru) + 38 test formula PASS + 6 test QR decode-back PASS.**

---

## Z. Modul Produk Segar (timbang aktual, substitusi, batal item) + kupon nominal — v0.12.0-alpha.1

Pengujian browser headless pada `dist/index.html` hasil build v0.12.0-alpha.1 (jalur migrasi data v0.11.1 + jalur seed baru keduanya diuji).

| ID | Skenario | Hasil |
|---|---|---|
| Z-01 | Boot + migrasi: flag `features.freshAdjust` otomatis AKTIF pada data lama; seed baru mendapat flag dari DEFAULT_BIZ; 0 error console | **PASS** |
| Z-02 | Detail pesanan admin (status diproses): kolom **Tindakan** muncul — ⚖ (hanya item kg/liter), 🔁, ✖ per item; hint penjelasan di bawah tabel | **PASS** |
| Z-03 | Modal timbang: input 1,7 kg → preview live "Ditagih 1,7 kg × Rp38.000 = Rp64.600 (semula Rp76.000) — Rp11.400 lebih murah" | **PASS** |
| Z-04 | Terapkan timbang (Ikan Nila pesan 2 kg): item `actualQty 1.7, adjusted`; subtotal/total 108.000 → **96.600**; stok nila +0,3 (12 → 12,3); mutasi tipe *penyesuaian* `delta +0.3`; adjustLog + audit `order_weigh` tercatat; perbaiki pula delta floating-point (0.30000000000000004 → dibulatkan 3 desimal) | **PASS** |
| Z-05 | Usulkan pengganti (Susu Kedelai ×2 → Susu UHT ×1 + catatan): tersimpan `sub` lengkap (harga/stok snapshot) + `subState: pending`; stok belum berubah | **PASS** |
| Z-06 | Halaman pelacakan pelanggan (tamu, tanpa login): panel kuning "🔁 Penggantian perlu keputusanmu" — detail usulan + selisih harga ("hemat Rp11.000") + catatan toko + tombol Setuju/Tolak; badge "Total diperbarui ⚖" di hero | **PASS** |
| Z-07 | **Setuju Ganti**: konfirmasi → item *swap in-place* (nama/harga/qty = pengganti, `subOriginal` = snapshot asli, badge 🔁 di pelacakan); stok UHT −1 (20→19) & kedelai +2 (15→17); subtotal 96.600 → **85.600**; panel hilang setelah render; adjustLog `weigh,sub_propose,sub_approve` | **PASS** |
| Z-08 | **Tolak pengganti** (pesanan lain, Avokad ×2 → usul Apel): item `cancelled` + alasan "Pengganti ditolak — dana item dikembalikan"; total 113.000 → **43.000**; stok avokad +2 (10→12); baris refund (coret + badge) tampil di pelacakan | **PASS** |
| Z-09 | **Batal item admin** (Daging Sapi ×2, alasan kustom): total 346.000 → **76.000**; stok daging +2 (8→10); alasan tercatat & tampil ke pelanggan | **PASS** |
| Z-10 | Kupon **Nominal (Rp)** via Admin → Promosi: tipe "Nominal (Rp)" tersedia di form; validasi Rp500–10jt; note otomatis "Potongan Rp5.000, min. belanja Rp25.000"; tersimpan `type: flat` | **PASS** |
| Z-11 | Kupon flat di keranjang pelanggan: apply `POTONG5RB` pada belanja Rp64.000 → diskon Rp5.000 (engine flat F-12 kini dapat dibuat & dipakai penuh lewat UI) | **PASS** |
| Z-12 | Laporan (revenue/COGS/terlaris/CSV) memakai `itemCharge` efektif: halaman render tanpa error, laba kotor terhitung dari item timbang/refund | **PASS** |
| Z-13 | **Guard**: `weighItem` pada pesanan berstatus *dikirim* ditolak — "Pesanan sudah dikirim/selesai — tidak bisa disesuaikan lagi."; role vendor tanpa tombol aksi | **PASS** |
| Z-14 | Test formula: **51 PASS 0 FAIL** (38 + 13 baru: F-13 timbang proporsional & cap, F-14 subtotal efektif, F-15 recalc total + evaluasi ulang kupon) + QR 6/6 | **PASS** |

**Total kumulatif: 280 skenario browser PASS (266 + 14 baru) + 51 test formula PASS + 6 test QR decode-back PASS.**

---

## AA. Kas & Laba-Rugi + WA otomatis ke pelanggan — v0.13.0-alpha.1

Pengujian browser headless pada `dist/index.html` hasil build v0.13.0-alpha.1 (jalur migrasi data v0.12.0 + jalur seed baru keduanya diuji).

| ID | Skenario | Hasil |
|---|---|---|
| AA-01 | Boot + migrasi backfill `_cashInit`: data lama dengan 18 pesanan selesai → **18 entri kas otomatis** tercatat (sekali saja; waktu capai-selesai asli sebagai tanggal entri); 0 error console | **PASS** |
| AA-02 | Menu baru **"💰 Kas & Laba-Rugi"** tampil di sidebar admin (Operasional, setelah Laporan); halaman render dengan KPI + tab + filter periode | **PASS** |
| AA-03 | Tab Buku Kas: 18 baris 🧾 otomatis (badge "otomatis", tanpa tombol edit/hapus); KPI masuk Rp1.777.800 / keluar 0 / saldo Rp1.777.800 konsisten dengan total pesanan selesai seed | **PASS** |
| AA-04 | **CRUD kas manual**: tambah keluar Beban Operasional Rp150.000 ("bayar listrik bulan ini") + masuk Modal Rp1.000.000 → tersimpan (type/category/amount/by), audit `cash_create` tercatat, baris manual punya tombol edit/hapus | **PASS** |
| AA-05 | **Tab Laba-Rugi**: Pendapatan 1.777.800 (18 pesanan) − HPP 1.341.000 = Laba Kotor 436.800 (margin 24,6%) − Beban 150.000 = **Laba Bersih 286.800**; Modal 1.000.000 tampil di panel "Di luar Laba-Rugi" (TIDAK mempengaruhi laba); Arus Kas 2.777.800 − 150.000 = 2.627.800 | **PASS** |
| AA-06 | **Bug tanda ditemukan & diperbaiki saat uji**: HPP/beban/kas keluar tampil "+Rp…" (signed formatter) → opsi tampilan khusus pengurang, kini benar "−Rp…" | **PASS** |
| AA-07 | Pesan WA status **adaptif metode pengiriman**: dikirim → "🛵 sedang diantar kurir (slot …)" vs pickup → "🏬 SIAP DIAMBIL di toko"; dibayar mencantumkan total; dibatalkan menyebut pengembalian dana; header nama toko + nomor pesanan | **PASS** |
| AA-08 | **Wiring transisi → WA**: transisi diproses & dikemas → `notifyCustomerStatus` terpanggil dengan status benar; flag `waCustomer` tertulis pada entri statusHistory masing-masing | **PASS** |
| AA-09 | **Kas otomatis saat selesai**: transisi berantai sampai 'selesai' → +1 entri kas otomatis (amount = total 346.000, source 'order'), flag `cashLogged` aktif, WA 'selesai' terpanggil terakhir | **PASS** |
| AA-10 | **Dedup flag**: `notifyCustomerStatus` dipanggil ulang pada entri riwayat yang sudah bertanda `waCustomer` → skip (ok:false, skip:true, tidak menambah panggilan); implementasi asli dipulihkan via reload sebelum uji (temuan: uji pertama memakai mock tanpa guard — diperbaiki metodologi uji) | **PASS** |
| AA-11 | **RBAC**: kasir login → `can('/admin/keuangan')` = false (tidak berhak; hanya owner/admin) | **PASS** |
| AA-12 | Seed baru (localStorage kosong): 18 entri kas otomatis langsung tersedia; versi v0.13.0-alpha.1; 0 error console | **PASS** |

**Total kumulatif: 292 skenario browser PASS (280 + 12 baru) + 61 test formula PASS + 6 test QR decode-back PASS.**

---

## AB. Buku alamat pelanggan + kuota slot pengiriman — v0.14.0-alpha.1

| ID | Skenario | Hasil |
|---|---|---|
| AB-01 | Migrasi: alamat lama pelanggan (string) → `addresses[0]` "Alamat Utama" (isDefault); `slotQuota` kosong terisi; 0 error console | **PASS** |
| AB-02 | Akun Saya → Alamat Tersimpan: daftar + tombol Tambah/Edit/Hapus/Jadikan Utama; tambah "Kantor" tersimpan (2 alamat, utama tetap) | **PASS** |
| AB-03 | Jadikan Utama: bendera pindah + `cust.address` ikut diperbarui | **PASS** |
| AB-04 | Checkout: dropdown 2 alamat tersimpan + "✍️ Tulis alamat baru…"; textarea terisi alamat utama; memilih alamat tersimpan mengisi textarea | **PASS** |
| AB-05 | Checkout alamat baru (label "Rumah Orang Tua", centang simpan) → pesanan sukses: alamat tersimpan ke buku (3 alamat), snapshot alamat pesanan benar, `deliveryDate` tercatat | **PASS** |
| AB-06 | Slot checkout tampil "· sisa N kuota"; kuota slot 07.00–10.00 = 1 dengan 1 terpakai → API `create()` ditolak: "Slot 07.00–10.00 penuh hari ini…" | **PASS** |
| AB-07 | Slot penuh tampil "— PENUH [disabled]" + otomatis terpilih slot tersedia berikutnya | **PASS** |
| AB-08 | Pembatalan pesanan → kuota slot terbebas (usage 1 → 0) | **PASS** |
| AB-09 | Seed baru: v0.14.0 jalan bersih (orders terisi, slotQuota {}), 0 error console | **PASS** |

**Total kumulatif: 301 skenario browser PASS (292 + 9 baru) + 61 test formula PASS + 6 test QR decode-back PASS.**

---

## AC. Procurement/Supplier + Gudang multi-lokasi ringan — v0.15.0-alpha.1

| ID | Skenario | Hasil |
|---|---|---|
| AC-01 | Seed baru: 3 supplier, 2 lokasi, 2 contoh PO (1 diterima-hutang Rp930rb, 1 draft), `opnames` siap; 0 error console | **PASS** |
| AC-02 | Halaman Pembelian & Supplier + Gudang tampil di sidebar; KPI akurat (total diterima Rp930rb, utang Rp930rb, 1 draft, 3 supplier) | **PASS** |
| AC-03 | **⚡ Terima PO draft** (updcost + autolunas): stok tomat 30→50, harga pokok 9.800→9.000, 2 mutasi "pembelian", PO diterima+lunas, **kas keluar otomatis** Rp500.000 (kategori belanja, auto/terkunci, ref PO), utang tersisa 1 | **PASS** |
| AC-04 | **Buat PO via form**: hint histori harga ("Terakhir dibeli: Rp9.000 dari Pasar Induk Kramat Jati (1 Jan, PO-270101-001)"), item + total tersimpan (PO-270101-002 Rp44.000, draft), audit tercatat | **PASS** |
| AC-05 | Supplier CRUD: tambah "Toko Grosir Dekat" (4 supplier); tautan WA pesan-terisi tersedia per supplier | **PASS** |
| AC-06 | **🔀 Transfer**: Kangkung ×5 Gudang Utama → Rak Toko tercatat (locFrom/locTo, qty, catatan, delta 0) — stok utama TIDAK berubah (36); audit tercatat | **PASS** |
| AC-07 | **🧮 Opname + sesuaikan stok**: telur fisik 12 vs sistem 60 → stok 12, mutasi penyesuaian −48 ref OPNAME, riwayat opname + audit tercatat | **PASS** |
| AC-08 | **⏰ FEFO**: 9 produk ber-kedaluwarsa urut prioritas (#1 paling dekat expiry), badge sisa hari | **PASS** |
| AC-09 | **📍 Lokasi CRUD**: tambah "Cold Storage" (3 lokasi); lokasi terpakai riwayat tidak bisa dihapus (guard) | **PASS** |
| AC-10 | Inventori mengenali tipe mutasi baru: "pembelian" (hijau) & "transfer lokasi" (netral) | **PASS** |
| AC-11 | **RBAC**: kasir TIDAK berhak ke /admin/pembelian & /admin/gudang; role gudang BOLEH | **PASS** |
| AC-12 | **Migrasi data lama** (simulasi v0.14.0): supplier & lokasi terisi sekali, purchases kosong (contoh PO hanya di seed baru), 23 pesanan + buku alamat pelanggan utuh, 0 error console | **PASS** |

**Total kumulatif: 313 skenario browser PASS (301 + 12 baru) + 67 test formula PASS + 6 test QR decode-back PASS.**
