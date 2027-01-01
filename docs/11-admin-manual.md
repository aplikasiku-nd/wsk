# Panduan Admin & Owner — Dashboard AND-MKT-001

Login dengan salah satu akun demo (semua sandi `sayur123`):

| Role | Akses |
|---|---|
| Owner | SEMUA halaman, termasuk Pengaturan & Log |
| Admin | semua kecuali beberapa halaman pengaturan (lihat matrix di bawah) |
| Kasir | Dashboard + Pesanan |
| Gudang | Dashboard + Produk + Inventori |

Matriks izin per halaman (deny-by-default): lihat `src/js/core/config.js → ADMIN_PAGES`.

## Dashboard
KPI harian (penjualan, pesanan, GMV/AOV, laba kotor & margin), grafik 7 hari, ringkasan (pelanggan, repeat rate, stok menipis, nilai persediaan), pesanan terbaru, panel "Perlu Perhatian" (stok menipis, dekat kedaluwarsa, terlaris).

## Modul Produk Segar — penyesuaian saat pengemasan (v0.12.0, owner/admin/kasir)
Produk segar (sayur, daging, ikan) memang jarang pas persis dengan pesanan. Di detail pesanan (sebelum status **dikirim**), tiap item punya tindakan:
- **⚖ Timbang aktual** (item satuan kg/liter/gram): masukkan berat nyata yang diserahkan → harga dihitung **proporsional** (pesan 2 kg nila, aktual 1,7 kg → ditagih Rp64.600). **Kelebihan timbangan tidak ditagih** (maks = qty pesanan, kelebihan jadi bonus pelanggan). Stok & mutasi gudang menyesuaikan selisihnya otomatis.
- **🔁 Usulkan pengganti**: item tak bisa disediakan → pilih produk pengganti + qty + catatan. **Pelanggan menyetujui / menolak** di halaman pelacakan pesanannya (setuju → item ditukar; tolak → item di-refund). Sebelum diputuskan, usulan bisa **↩ ditarik**. Disarankan mengabari pelanggan lewat tombol **WA Pelanggan** (pesan penyesuaian tersedia otomatis bila total berubah).
- **✖ Batalkan item**: stok kembali, **dana item di-refund**, total diperbarui — tanpa membatalkan seluruh pesanan.
Semua penyesuaian: total dihitung ulang otomatis (diskon kupon dievaluasi ulang; **ongkir & poin tidak berubah**), tercatat di **Catatan Penyesuaian** (siapa/kapan/apa) + audit trail, dan **Laporan** (pendapatan/COGS/terlaris) memakai nilai efektif. Modul bisa dimatikan di **Pengaturan → Bisnis → Modul Produk Segar**; tidak tersedia untuk role vendor dan setelah pesanan dikirim.

## Pesanan
- **Filter** per status (chip) atau **cari** nomor/nama/HP.
- **Detail** → rincian item + alamat + histori lengkap.
- **Aksi transisi** — tombol hanya menampilkan status yang SAH berikutnya (state machine, lompatan ditolak):
  `menunggu → (dibayar) → diproses → dikemas → dikirim → diterima → selesai`
  Khusus pesanan **Ambil di Toko** (pickup), tampilan label menyesuaikan: *Sedang Disiapkan* → **🏬 Siap Diambil di Toko** → *Sudah Diambil* (alur transisi tetap sama — hanya label yang sesuai metode).
  `dibayar` otomatis menandai pembayaran diterima. **Batalkan** mengembalikan stok + tercatat sebagai retur.
- **Cetak Invoice** — siap print/struk.
- **🗑 Hapus pesanan dibatalkan** (v0.7.0) — dari detail pesanan berstatus Dibatalkan; catatan mutasinya ikut dibersihkan. Pesanan valid tidak dapat dihapus (riwayat transaksi harus utuh).
- **Ekspor CSV** — seluruh pesanan (audit tercatat).

## Produk
- **Produk Baru/Edit** — nama, emoji ikon, kategori, satuan (kg/ikat/buah/…), grade, harga modal (tidak pernah tampil ke pelanggan), harga jual, harga promo (harus < jual), stok/min, kelipatan, tanggal panen & kedaluwarsa, deskripsi, tanda BARU/TERLARIS/FLASH.
- **Upload Gambar Produk** (v0.7.0) — unggah PNG/JPG/WebP/GIF/SVG maks 5 MB; ada pratinjau + tombol **Hapus Gambar**; gambar otomatis diperkecil & dikompresi (maks 900 px, JPEG ±82%) agar hemat penyimpanan. Gambar tampil di katalog & beranda pelanggan, detail produk, keranjang, Kasir POS, dashboard, laporan terlaris, daftar promosi, produk vendor, dan rincian item pesanan. Tanpa gambar → produk tampil dengan emoji ikon seperti biasa.
- **👁 Detail** — modal lengkap: gambar/emoji besar, badge, harga jual & promo, kategori, vendor, stok/min/kelipatan, harga modal, terjual, panen/kedaluwarsa, dan 5 mutasi terakhir. Tombol pintas Edit tersedia.
- **🗑 Hapus** — hapus permanen produk **tanpa** riwayat pesanan (beserta gambarnya; otomatis dikeluarkan dari paket langganan, wishlist, keranjang, dan mutasi). Produk yang sudah pernah terjual **tidak bisa dihapus** — nonaktifkan saja agar riwayat transaksi tetap utuh.
- Perubahan stok lewat form tercatat sebagai movement penyesuaian.
- **Nonaktifkan** menyembunyikan produk dari katalog tanpa menghapus data.
- **SOLD OUT (v0.7.1)**: produk berstok 0 otomatis tampil **SOLD OUT** (overlay merah) di katalog/beranda/wishlist, tombol pesan dinonaktifkan, dan di tabel admin muncul badge merah SOLD OUT. Pesanan tidak mungkin dibuat: keranjang menandai item habis + memblokir checkout, POS menolak, dan validasi stok ulang tetap berjalan saat pesanan dibuat (anti-overselling).

## Inventori
KPI nilai persediaan; **Stok Masuk** (pembelian supplier/retur/opname) dan **Stok Keluar** (rusak/susut/opname) dengan alasan → semua tercatat di **Mutasi Stok**. Stok tidak bisa jadi negatif.

## Pelanggan
Tabel dengan segmen (Loyal ≥3 pesanan, Repeat, Baru), total belanja, poin; **modal Riwayat** per pelanggan (info, KPI pesanan/belanja/AOV, pesanan terakhir, seluruh riwayat); ekspor CSV. **CRUD lengkap (v0.7.0)**: **Tambah** pelanggan (nama/HP/email/alamat/poin — HP harus unik), **Edit**, dan **Hapus** — pelanggan yang sudah punya riwayat pesanan tidak dapat dihapus (data transaksi harus tetap utuh).

## Promosi
**Paket Serba Harga (v0.9.0)** — menu paketan toko: tambah/edit/hapus paket (mis. “Paket Rp5.000” dengan batas harga Rp5.000). Saat diklik pelanggan di beranda/katalog, tampil semua produk sesuai batas; atur sesuai kondisi kapan pun.
**Jenis isi paket (v0.9.2)**: (1) **Sesuai harga** — otomatis: Tepat (serba 5 ribu: hanya yang pas Rp5.000) / Hingga (≤) / Rentang; atau (2) **Pilihan manual** — kurasi sendiri isi paket: centang produk macam-macam dari daftar (ada pencarian, harga bebas — tidak terbatas batas harga), "Pilih semua yang tampil"/"Kosongkan pilihan", minimal 1 produk.
**Bayar seikhlasnya (v0.9.3)**: (3) jenis isi ketiga — isi paket juga dikurasi (centang produk), tetapi **pelanggan yang menentukan harganya**: harga tertera hanya referensi, pembeli mengetik manual berapa pun (boleh lebih/kurang, 0 = gratis). Harga yang diketik tersimpan di item pesanan (badge 💝) dan ikut dihitung di laporan pendapatan. Bisa ganti jenis kapan pun tanpa kehilangan data; tabel menampilkan badge jenis isi (💝 Seikhlasnya / 🧺 Pilihan manual / Tepat / Hingga / Rentang).

Kelola kupon dengan **CRUD penuh (v0.7.0)**: **Tambah** & **Edit** lewat modal (kode 4–12 karakter, tipe **persen / nominal Rp (v0.12.0)** / gratis ongkir, nilai, maks diskon, min. belanja, status aktif), **aktifkan/matikan**, dan **Hapus** (kupon yang sudah terpakai tetap tersimpan di riwayat pesanan). Ringkasan produk flash/promo aktif — lengkap dengan gambar produk bila diunggah. Kupon **Nominal (Rp)**: potongan tetap dibatasi subtotal & syarat min. belanja (mis. POTONG5RB → "Potongan Rp5.000, min. belanja Rp25.000") — juga dipakai kupon tukar-poin loyalti.

## Menu & Resep (owner/admin — v0.10.0, bahan persis video v0.11.1)
Resep masakan = konten pemasaran toko: **menu hari ini bergilir otomatis** di beranda + halaman **Resep Masak** + strip **Video Masak Lainnya** (beranda, daftar resep, dan bawah tiap detail resep). Pelanggan menonton video lalu berbelanja bahannya sekali klik.
- **Video**: tempel saja URL YouTube (watch / youtu.be / shorts / embed) — thumbnail tampil otomatis, klik untuk memutar. Non-YouTube disimpan sebagai tombol tautan eksternal. Video tidak di-upload.
- **Bahan persis video (v0.11.1)**: tulis bahan satu per satu **persis daftar di video**:
  - Bahan yang **dijual toko** → pilih produknya di dropdown (harga & stok otomatis nyambung). Sebutan di video boleh beda dari nama produk — tulis di kolom bahan (mis. video bilang "terasi bakar ½ sdt", produk toko "Terasi 100g"); pelanggan melihat keduanya. Atur qty per bahan.
  - Bahan yang **belum dijual di toko** → pilih "🧺 — belum dijual di toko —", tulis namanya (+ keterangan kecil bila perlu). Otomatis tampil berlabel **"belum tersedia"** di halaman resep, tidak masuk keranjang — tombol pelanggan menjadi **"Beli Semua Bahan yang Tersedia"**.
  - Baris bahan bisa diedit langsung di tabel (label, nama, keterangan, qty) dan dihapus per baris.
- **Langkah masak**: satu langkah per baris — tulis mengikuti video.
- Tabel daftar resep menampilkan status bahan per resep: "x/y tersedia di toko", peringatan bahan habis, dan jumlah bahan "belum dijual".
- Aktif/nonaktif per resep; resep aktif ikut rotasi **Menu Hari Ini** (prioritas yang semua bahannya tersedia). Audit trail lengkap. Minimal 1 bahan harus terhubung produk toko agar resep bisa dibelanjakan.

## Pembelian & Supplier (owner/admin/gudang — v0.15.0)
Sisi **pembelian** toko (beda dari Vendor = sisi penjualan). Tiga tab:
- **📋 Pembelian**: **+ Buat PO** → pilih supplier + item (produk, qty, harga beli; hint *terakhir dibeli Rp X dari supplier Y* dari histori harga). **⚡ Terima** saat barang datang → stok bertambah + mutasi "pembelian"; centang *perbarui harga pokok produk* agar HPP laporan akurat; centang *langsung lunas* bila bayar tunai. Draft bisa diedit/dihapus; PO diterima jadi riwayat.
- **🏭 Supplier**: CRUD + tautan **WA untuk memesan** (pesan terisi otomatis). Supplier dengan riwayat PO hanya bisa dinonaktifkan.
- **💳 Utang**: PO diterima belum lunas → total utang + **Tandai Lunas** → kas keluar otomatis di [Kas & Laba-Rugi] kategori 🛒 Pembelian Dagang (terkunci, non-P&L).

## Gudang Multi-Lokasi Ringan (owner/admin/gudang — v0.15.0)
Stok utama tetap **satu angka terpusat** per produk (keputusan D-6); lokasi = titik penyimpanan:
- **🔀 Transfer**: catat perpindahan barang antar lokasi (mis. isi ulang etalase dari gudang) — riwayat rute tersimpan, stok utama tidak berubah.
- **🧮 Stok Opname**: input hasil hitung fisik per lokasi; selisih vs sistem tampil; **centang "sesuaikan stok utama"** bila hitungan mencakup seluruh stok produk → stok diperbarui + mutasi penyesuaian tercatat.
- **⏰ FEFO / Ambil Duluan**: produk ber-kedaluwarsa diurut prioritas (yang paling dekat expirynya paling depan) + badge sisa hari — panduan penataan etalase & pengambilan.
- **📍 Lokasi**: CRUD titik penyimpanan (seed: Gudang Utama, Rak Toko); lokasi yang masih dipakai riwayat tidak bisa dihapus.

## Kuota Slot Pengiriman (v0.14.0)
Di **Pengaturan → Bisnis → Slot Pengiriman**: tiap slot punya kolom **Kuota pesanan/hari** + info **Terpakai hari ini**. Slot yang penuh otomatis tampil "— PENUH" di checkout pelanggan dan ditolak oleh sistem (model kirim hari-yang-sama). Pesanan yang dibatalkan otomatis membebaskan kuotanya.

## Kas & Laba-Rugi (owner/admin — v0.13.0)
Menu **💰 Kas & Laba-Rugi** — dua tab, filter periode 7/30/90/365 hari / semua.
- **📒 Buku Kas**: setiap pesanan **selesai** otomatis tercatat sebagai kas masuk (baris 🧾 *otomatis*, terkunci — total final setelah penyesuaian pengemasan). Entri **manual**: tekan **+ Catat Kas** → pilih jenis (masuk/keluar), kategori (Modal, Penjualan Tunai di Luar Aplikasi, Pendapatan Lain, Pembelian Dagangan, Beban Operasional, Gaji, Beban Lain), jumlah, tanggal, keterangan. Baris manual bisa diedit/dihapus; saldo berjalan tampil per baris; **Ekspor CSV** tersedia.
- **📊 Laba-Rugi**: Pendapatan Penjualan (pesanan selesai dalam periode) − HPP = **Laba Kotor**; + Pendapatan Lain − Beban (kategori manual ber-flag P&L) = **Laba Bersih**. Panel **"Di luar Laba-Rugi"** menampilkan 💰 Modal (setoran pemilik — bukan pendapatan) dan 🛒 Pembelian Dagangan (sudah terhitung lewat HPP — mencatatnya lagi sebagai beban = dobel hitung). Ringkasan **Arus Kas** (semua kategori) + ekspor CSV.
- **Backfill otomatis**: pesanan yang sudah selesai sebelum v0.13.0 tercatat sekali saat pembaruan (memakai waktu capai-selesai asli).

## Laporan
Pilih periode 7/30/90/365 hari: pendapatan, AOV, laba kotor, margin, tingkat pembatalan, penjualan per hari, 10 produk terlaris. **Ekspor CSV** / cetak. Semua dari data transaksi nyata.

## Navigasi Sidebar
**Operasional**: Dashboard • Pesanan • Kasir POS • Produk • Inventori • Pelanggan • Promosi • Manajemen Vendor • Langganan Belanja • Settlement & Komisi • Laporan
**Sistem**: Manajemen Website • Pengelola • Pengaturan • Integrasi Supabase • Log Aktivitas
(Semua 16 menu adalah halaman nyata — tidak ada placeholder. Kredit developer Aplikasiku.ND tampil di kaki sidebar.)

## Verifikasi Pembayaran (owner/admin/kasir)
Pesanan QRIS/transfer yang sudah dikonfirmasi pelanggan tampil dengan badge **💸 Perlu Verifikasi**. Buka **Detail**: bukti pembayaran (gambar) dan catatan pelanggan tampil. Pelanggan juga dapat mengirim bukti lewat **WhatsApp toko** (tombol "Kirim Bukti via WA" di halaman pelacakan mereka — pesan sudah terisi nomor pesanan & total). Periksa mutasi rekening/merchant QRIS (atau bukti di WA) lalu tekan **✓ Verifikasi Pembayaran** → pesanan otomatis `dibayar` dan siap diproses. Seluruh jejak tercatat di audit log.

## Kasir POS (owner/admin/kasir)
Alur: cari/scan produk → klik kartu produk untuk menambah → atur qty (stepper) → pilih **Tunai** (isi uang diterima — kembalian dihitung otomatis) atau **Transfer/QRIS** → **Bayar & Selesaikan**. Struk bisa dicetak. Stok langsung terpotong dan tercatat di mutasi; penjualan POS tampil di daftar pesanan dengan badge 🧾 POS. Statistik shift (jumlah transaksi & total hari ini) tampil di atas.

## Manajemen Pengelola (Owner)
Tambah pengelola (nama/HP-WA/role/sandi — **email opsional** sejak v0.9.4: akun tanpa email masuk via No. WhatsApp, No. HP wajib & unik antar akun), edit, **nonaktifkan** (login ditolak), **reset sandi** (juga bekerja untuk akun tanpa email — salt memakai No. WA), dan lihat **Matriks Izin** (12 halaman × 4 role, deny-by-default). **v0.7.0**: **👁 Detail akun** (profil, akses menu, aktivitas terakhir dari audit) dan **🗑 Hapus akun** — diblok untuk akun sendiri, Owner aktif terakhir, dan akun yang masih terhubung ke vendor. Role tersedia: Owner, Administrator, Kasir, Gudang, Pelanggan. Semua perubahan tercatat di audit log. Ekspor CSV tersedia.

## Kelola Kategori & Ubah Cepat (Produk)
- **📂 Kelola Kategori**: tambah/edit/rename kategori (nama + emoji); hapus hanya bila kosong dari produk.
- **Ceklis aktif/nonaktif per kategori (v0.9.6)**: form kategori punya ceklis **"Kategori aktif"**; tabelnya punya kolom Status + tombol cepat **⏸/▶**. Nonaktif = kategori + seluruh produknya **tidak muncul di website** (beranda, katalog, pencarian, detail, wishlist; item di keranjang pelanggan ditandai tidak tersedia dan checkout diblokir). Admin & POS tetap melihat semua produk (badge "disembunyikan" menandai kategori nonaktif) — aktifkan kembali kapan pun.
- **Gambar kategori (v0.9.2)**: di form kategori ada **Unggah Gambar** (PNG/JPG/WebP/GIF/SVG, maks 5 MB, otomatis diperkecil) — gambar asli menggantikan emoji di kartu kategori beranda & chip katalog; emoji tetap jadi fallback bila gambar dihapus. Kategori bergambar diberi badge 🖼️ di daftar.
- **⚡ Ubah Cepat**: ubah stok, harga jual, dan promo sekaligus — perubahan stok otomatis tercatat sebagai mutasi penyesuaian.

## Manajemen Website (owner/admin)
Empat tab untuk mengatur tampilan & konten toko **tanpa menyentuh kode**:
1. **Hero Beranda** — judul besar, sub-judul, dua tombol CTA (+link), teks lencana (kosong = otomatis gratis ongkir), dua hiasan emoji — dengan **live preview** di sisi kanan.
2. **Fitur Unggulan** — kartu keunggulan beranda: tambah baris (+), hapus per baris (🗑), simpan (maks 8).
3. **Pengumuman** — strip pengumuman di seluruh halaman toko + tombol aktif/nonaktif.
4. **Tentang & SEO** — teks "Tentang Toko" pada beranda + meta description (maks 160 karakter).

Semua perubahan langsung tampil di storefront dan tercatat di audit log.

## Manajemen Vendor / Mitra (owner/admin)
- **Daftar vendor** dengan KPI (aktif/pending/suspended), filter status & pencarian; **detail** per vendor (pemilik, kontak, komisi, rating, portal, produk, penjualan, settlement, payout).
- **Status tervalidasi**: `Menunggu Verifikasi → Terverifikasi → Aktif ⇄ Ditangguhkan` (+ Tolak). Menangguhkan otomatis menonaktifkan produk vendor; mengaktifkan mengembalikannya.
- **Vendor Baru/Edit**: nama toko, pemilik, HP, email, alamat, komisi %, rating awal, status — plus opsi **buat akun portal mitra** (email + sandi).
- **🗑 Hapus vendor** (v0.7.0) — hanya bila vendor sudah tidak memiliki produk; akun portal mitranya otomatis dinonaktifkan; riwayat settlement lama tetap tersimpan sebagai arsip.
- Pengajuan dari pelanggan masuk lewat halaman publik `#/mitra` (Jadi Mitra) → notifikasi admin.
- Komisi per vendor dipakai otomatis oleh settlement.

## Settlement & Komisi (owner/admin)
1. Pilih periode (7/30/90 hari) — pratinjau langsung: gross, retur, komisi, net payout per vendor.
2. **Hitung & Buat Settlement** → draft per vendor (draft periode sama diganti otomatis).
3. **💸 Tandai Dibayar** setelah transfer payout dilakukan → paid + notifikasi vendor + audit. **🗑 Hapus draft** (v0.7.0) — settlement yang sudah dibayar tidak dapat dihapus.
4. Riwayat lengkap + ekspor CSV. Formula: komisi = round(gross×tarif%) • net = gross − komisi − retur.

## Portal Vendor (role vendor — contoh `slamet@mitra.id` / `sayur123`)
Sidebar khusus **Portal Mitra**: Dashboard Mitra (penjualan, produk, payout, settlement pending, grafik, stok menipis) • Produk Saya (CRUD hanya miliknya) • Pesanan Saya (read-only) • Settlement Saya. Halaman lain ditolak (deny-by-default).

## Langganan Belanja (owner/admin)
- Tab **🧺 Paket**: CRUD paket (nama, emoji, frekuensi harian/mingguan/bulanan, harga — idealnya di bawah total komponen supaya jadi diskon; centang produk + qty — stok divalidasi), aktif/nonaktif. **🗑 Hapus paket** (v0.7.0) — diblok bila masih ada langganan aktif/jeda; catatan langganan batal tetap tersimpan sebagai arsip.
- Tab **📅 Pelanggan Berlangganan**: status (aktif/jeda/batal), jadwal berikutnya, jumlah pesanan, aksi jeda/lanjut/batal, plus **🗑 hapus catatan langganan** (v0.7.0) — riwayat pesanan dari paket tetap tersimpan.
- Pelanggan dapat mengelola langganan sendiri di halaman `#/langganan` (berlangganan, jeda, lanjut, batal, "Pesan Sekarang" — order bertanda 📅 Langganan).

## Pengaturan (Owner)
1. **Branding** — nama aplikasi/toko/perusahaan, logo emoji, tagline, 3 warna kustom, kontak, prefix invoice. **Live preview** di kanan; simpan → seluruh aplikasi & invoice berubah. **Reset** kembali ke seed.
2. **Tampilan** — unggah **logo gambar** (PNG/SVG/JPG/GIF/WebP ≤150KB; tampil di header, sidebar admin, favicon), **6 preset warna**, dan **tema terang/gelap/sistem** (tombol 🎭 di bilah admin untuk alih cepat).
3. **Bisnis** — 8 feature flag (guest checkout, COD, transfer, QRIS, flash sale, wishlist, loyalty, multi-vendor, POS) + kebijakan ongkir (flat, gratis ongkir min.), minimal order, cut-off + **CRUD rekening transfer** + **unggah gambar QRIS statis** (PNG/JPG/WebP ≤300KB — QRIS milik toko dari m-banking/e-wallet; dipakai langsung di modal pembayaran pelanggan sehingga dana masuk ke merchant Anda) + **CRUD slot pengiriman** (maks 8).
4. **Backup/Restore** — ekspor seluruh data JSON / pulihkan.
5. **Log Aktivitas** — audit trail (login, CRUD, stok, harga, POS, pengelola, pengaturan, integrasi, ekspor).

## Integrasi & Payment Gateway (Owner)
Selain Supabase (uji koneksi + impor read-only), terdapat panel **Payment Gateway (adapter)**: pilih penyedia (Midtrans/Xendit/DOKU/manual), isi merchant ID & **petunjuk** server key (4 digit terakhir saja — nilai rahasia tidak disimpan di aplikasi; produksi disimpan di server/Edge Function). Status "TERKONFIGURASI (mode draft)" — gateway belum memproses pembayaran nyata sampai konfigurasi + pengujian aktual selesai (jujur sesuai §12).

## Sinkronisasi Multi-Perangkat (Owner — v0.8.0)
Data toko otomatis sama di semua perangkat (HP/tablet/laptop/komputer) via cloud Supabase:
1. **Prasyarat** (sekali): Supabase terhubung (menu Integrasi) + jalankan `database/sync-upgrade.sql` di SQL Editor Supabase.
2. **Pengaturan → ☁️ Sinkronisasi → Aktifkan** — Kode Toko otomatis dibuat (rahasia; siapa yang tahu kodenya dapat membaca/menimpa data).
3. **Sambungkan perangkat lain**: tombol **📲 Tautan & QR Pairing** → kirim tautan via WhatsApp / minta scan QR / salin kode sambung → di perangkat lain buka tautan (atau tempel kode di halaman “Sambungkan Perangkan Ini”) → seluruh data toko dimuat otomatis. Tanpa mengatur Supabase lagi.
4. Perilaku: kirim otomatis tiap perubahan (jeda 4 detik) + tarik otomatis saat dibuka bila cloud lebih baru; konflik tulisan-terakhir-menang; sesi login & keranjang belanja tetap per perangkat; batas ukuran 4 MB (data gambar produk terkompresi otomatis). Kirim/Tarik manual tersedia; “Matikan” menghentikan perangkat ini saja (cloud tetap).

## Integrasi Supabase (Owner)
Masukkan **Project URL + Publishable key** (`sb_publishable_…` — proyek baru; proyek lama masih `eyJ…` anon legacy) → **Uji Koneksi** (memanggil `/auth/v1/health` + probe `/rest/v1/` proyek Anda nyata). Status: TERHUBUNG / KREDENSIAL DITOLAK / TIDAK DAPAT DIHUBUNGI / BELUM DIKONFIGURASI. Aplikasi otomatis mengenali jenis key dan **menolak secret key** (`sb_secret_…`) dengan peringatan. Catatan: root REST memang menolak publishable key dengan 401 (by design — hanya terima secret key); uji koneksi tidak lagi terpengaruh hal ini. Saat terhubung tersedia **Impor Produk (read-only)** — bila tabel tak ditemukan (404), tambahkan schema `and_mkt` di Supabase → Settings → API → **Exposed schemas**. Setup SQL: tempel `database/all-in-one.sql` sekali (schema + RLS + seed). PENTING: publishable/anon key memang publik (RLS menjaga); **jangan pernah** memasukkan secret/service_role key.
