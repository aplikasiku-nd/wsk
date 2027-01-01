# Changelog — AND-MKT-001

Semua perubahan penting pada aplikasi ini didokumentasikan di sini (format Keep a Changelog, versioning semver sesuai standar Aplikasiku.ND).

## [0.15.0-alpha.1] — 2027-01-01

### Added — Procurement & Supplier + Gudang Multi-Lokasi Ringan (roadmap Phase 3 ✅)
- **🚚 Menu baru "Pembelian & Supplier"** (owner/admin/gudang): **Purchase Order** ke supplier — buat PO (produk + qty + harga beli, total otomatis) → **⚡ Terima barang**: stok masuk + mutasi "pembelian", opsional **perbarui harga pokok produk** dari harga beli terbaru & langsung lunas → **💳 Tandai Lunas**: kas keluar **otomatis** ke Buku Kas (kategori 🛒 Pembelian Dagang — non-P&L konsisten F-16, terkunci seperti entri otomatis lain)
- **💳 Utang supplier**: PO diterima belum dibayar terdaftar otomatis (total + tombol lunas) — pelunasan tercatat di kas & audit; draft PO bisa dihapus/diedit, PO diterima jadi riwayat
- **🏭 Supplier CRUD** + tautan **WhatsApp langsung untuk memesan** (pesan terisi); supplier ber-riwayat PO hanya bisa dinonaktifkan (riwayat terjaga)
- **📜 Histori harga belanja**: form PO menampilkan "terakhir dibeli Rp X dari <supplier> (<tanggal>, <PO>)" per produk
- **🏬 Menu baru "Gudang" — multi-lokasi ringan** (keputusan D-6: stok utama tetap terpusat, semua modul POS/pesanan/keuangan tidak berubah): **🔀 Transfer antar lokasi** (audit trail perpindahan, stok utama tak berubah), **🧮 Stok Opname per lokasi** (hasil hitung vs sistem + selisih; centang eksplisit "sesuaikan stok utama" → mutasi penyesuaian), **⏰ FEFO "Ambil Duluan"** (produk ber-kedaluwarsa diurut prioritas — panduan penataan etalase; badge LEWAT/HARI INI/≤n hari), **📍 Lokasi CRUD** (seed: Gudang Utama & Rak Toko; lokasi terpakai tidak bisa dihapus)
- Mutasi inventori mengenali tipe baru: **"pembelian"** (hijau) & **"transfer lokasi"** (netral)
- Formula **F-17** tervalidasi (total PO, utang, selisih opname) — test formula **67 PASS** (61 + 6); 12 skenario browser PASS (seed & migrasi, PO end-to-end: terima→stok/pokok/kas, buat PO + hint histori, supplier, transfer, opname ±sesuaikan, FEFO urut, lokasi, RBAC kasir ditolak/gudang boleh, 0 error console)

## [0.14.0-alpha.1] — 2027-01-01

### Added — Buku Alamat Pelanggan + Kuota Slot Pengiriman (sisa P1 dari rekomendasi pengembangan)
- **📍 Buku alamat pelanggan**: simpan beberapa alamat (Rumah, Kantor, dll.) — kelola di **Akun Saya → Alamat Tersimpan** (tambah/edit/hapus/jadikan utama) dan pilih lewat **dropdown saat checkout** ("✍️ Tulis alamat baru…" bila belum ada). Alamat baru yang dicentang "Simpan ke daftar alamat" otomatis masuk buku alamat; tamu tetap bisa isi manual; alamat lama migrasi otomatis menjadi "Alamat Utama"
- **⏳ Kuota slot pengiriman**: batas pesanan **per slot per hari** (diatur di Pengaturan → Bisnis → tabel Slot + kolom Kuota, termasuk kolom "Terpakai hari ini"). Slot penuh tampil **"— PENUH"** & otomatis tidak terpilih di checkout; `orders.create()` menolak dengan pesan jelas; **pembatalan pesanan otomatis membebaskan kuota**; pesanan baru mencatat `deliveryDate` (model kirim hari-yang-sama)
- 9 skenario browser PASS (migrasi alamat, CRUD akun, picker checkout + simpan saat checkout, tampil sisa kuota/PENUH, penolakan API, fallback slot penuh, kuota bebas saat batal, seed baru, 0 error console)

## [0.13.0-alpha.1] — 2027-01-01

### Added — Keuangan Dasar: Buku Kas & Laba-Rugi + WA otomatis ke pelanggan (roadmap Phase 3 ✅)
- **💰 Menu baru "Kas & Laba-Rugi"** (Owner/Admin — kasir & gudang tidak berhak, RBAC): dua tab + filter periode 7/30/90/365 hari / semua
- **📒 Buku Kas otomatis + manual**: setiap pesanan yang mencapai status **selesai** otomatis tercatat sebagai kas masuk (total final setelah penyesuaian pengemasan — sekali saja via flag `cashLogged`; POS langsung tercatat saat penjualan). Baris otomatis terkunci (tidak bisa diedit/dihapus); entri **manual** (CRUD penuh): 💰 Modal/Setoran Pemilik, 🧾 Penjualan Tunai di Luar Aplikasi, ➕ Pendapatan Lain, 🛒 Pembelian Dagangan, 💡 Beban Operasional, 👷 Gaji, ➖ Beban Lain — dengan saldo berjalan kronologis, keterangan/tanggal, audit trail & ekspor CSV
- **📊 Laba-Rugi periode**: Pendapatan Penjualan (pesanan selesai, waktu capai-selesai jadi dasar periode) − **HPP** (nilai efektif v0.12.0 — berat aktual terhitung, item refund tidak) = Laba Kotor + Pendapatan Lain − Beban = **Laba Bersih**, plus panel **"Di luar Laba-Rugi"** yang menjelaskan: 💰 modal bukan pendapatan; 🛒 pembelian dagangan sudah terhitung lewat HPP (mencegah dobel hitung) + ringkasan Arus Kas (semua kategori) + ekspor CSV — formula **F-16** tervalidasi
- **📨 Notifikasi WhatsApp otomatis ke PELANGGAN saat status berubah** (Fonnte — token yang sama dengan notifikasi Owner): pesan adaptif per status & metode pengiriman (dibayar ✅ / diproses 👩‍🍳 / dikemas 📦 / dikirim 🛵 · "SIAP DIAMBIL" untuk pickup 🏬 / selesai 🎉 / dibatalkan ⚠️; total & catatan penyesuaian ikut disebut bila relevan). Dikirim dari perangkat yang melakukan transisi; **flag `waCustomer` pada entri riwayat** mencegah dobel kirim saat snapshot di-merge antar perangkat; 'diterima' tidak dikirim (pelanggan menekan sendiri)
- **Migrasi backfill sekali jalan** (`_cashInit`): pesanan yang sudah selesai sebelum pembaruan ini otomatis tercatat ke buku kas dengan **waktu capai-selesai asli** (urut riwayat, bukan tanggal update) — terverifikasi: data lama 18 pesanan selesai → 18 entri kas
- Formula baru tervalidasi **F-16** — test formula **61 PASS** (51 + 10); 12 skenario browser PASS (backfill, halaman kas/P&L, CRUD manual + audit, P&L modal/belanja di luar hitungan, wiring WA transisi + pesan adaptif + dedup flag, RBAC kasir ditolak, seed baru, 0 error console); bug tanda kurung ditemukan saat uji & diperbaiki (HPP/beban kini tampil −)

## [0.12.0-alpha.1] — 2027-01-01

### Added — Modul Produk Segar: berat aktual, substitusi & pembatalan item saat pengemasan (roadmap Phase 3 ✅)
- **⚖ Timbang berat aktual**: untuk item satuan timbang (kg/liter/gram), saat mengemas admin mencatat berat nyata yang diserahkan — **harga dihitung proporsional** (pesan 2 kg nila, aktual 1,7 kg → ditagih Rp64.600, hemat Rp11.400). **Kelebihan timbangan TIDAK ditagih** (maks bayar = qty pesanan — kelebihan jadi bonus pelanggan); stok & mutasi gudang menyesuaikan selisih fisik otomatis (tipe mutasi "penyesuaian")
- **🔁 Usulan pengganti — disetujui pelanggan**: item tak bisa disediakan? Admin memilih produk pengganti + qty + catatan → **pelanggan menyetujui/menolak langsung di halaman pelacakan** (panel kuning "Penggantian perlu keputusanmu"). Setuju → item ditukar (stok lama kembali, pengganti keluar gudang, snapshot asli tersimpan); Tolak → **item otomatis di-refund**. Usulan bisa ditarik admin sebelum diputuskan
- **✖ Batalkan item (refund)**: toko tidak bisa sediakan item → batalkan item tunggal tanpa membatalkan pesanan — stok kembali, dana item di-refund, total diperbarui
- **Total dihitung ulang otomatis & transparan**: subtotal/diskon kupon dievaluasi ulang (kupon tak lagi memenuhi min. belanja → diskon 0), ongkir & poin TIDAK berubah (kebijakan adil — pelanggan tidak dikenakan ongkir ulang); badge "diperbarui ⚖" di pelacakan, **Catatan Penyesuaian** (siapa/kapan/apa) di detail admin + audit trail; WA Pelanggan otomatis menawarkan pesan penyesuaian
- **Laporan tetap akurat**: pendapatan & COGS laporan (termasuk ekspor CSV) kini memakai nilai efektif — berat aktual terhitung di laba kotor, item refund tidak dihitung
- **🎟️ Kupon Nominal (Rp) di form admin**: engine kupon flat sudah ada sejak F-12 (tukar poin) tapi tak bisa dibuat lewat UI — kini tipe **"Nominal (Rp)"** tersedia di Admin → Promosi (validasi Rp500–10jt, note otomatis; teruji di keranjang: belanja Rp64.000 → potong Rp5.000)
- **Feature flag** `freshAdjust` di Pengaturan → Bisnis (default AKTIF, migrasi otomatis untuk data lama) + konstanta satuan timbang `WEIGHT_UNITS`; aksi penyesuaian hanya tersedia **sebelum pesanan dikirim** (guard status), role vendor tetap read-only
- Formula baru tervalidasi: **F-13** (charge timbangan proporsional), **F-14** (subtotal efektif item), **F-15** (hitung ulang total) — test formula **51 PASS** (38 + 13); 14 skenario browser PASS (timbang→stok/mutasi/total, usul→setuju→swap stok, tolak→refund, batal item, kupon nominal UI+keranjang, guard pesanan terkirim, seed baru, 0 error console)

## [0.11.1-alpha.1] — 2027-01-01

### Added — Bahan resep PERSIS VIDEO + label "belum tersedia" + Video Masak Lainnya (permintaan Owner)
- **Bahan & cara masak kini mengikuti video aslinya**: setiap bahan resep punya **label persis sebutan di video** (mis. "terasi bakar ½ sdt", "kemangi 1 genggam") yang tetap terhubung ke produk toko — pelanggan melihat keduanya: nama bahan di video ↔ produk & harga di toko; langkah "Cara Masak — mengikuti video" ikut disesuaikan per resep
- **Bahan yang belum dijual di toko → tampil berlabel "belum tersedia"**: Owner menulis bahan persis daftar video; bahan yang tidak ada di toko cukup ditulis namanya (+ keterangan kecil) — otomatis tampil **kuning "belum tersedia"**, tidak masuk keranjang, dan tombol beli berubah jadi **"🛒 Beli Semua Bahan yang Tersedia"** (bahan habis/belum dijual otomatis dilewati + diberi toast keterangan); daftar bahan yang belum tersedia dirangkum di bawah daftar bahan
- **🎬 Video Masak Lainnya**: pelanggan kini bisa menjelajah video masak lain **selain menu pilihan harian** — strip video di **beranda** (di bawah Menu Hari Ini), di **halaman Resep Masak**, dan di **bawah setiap detail resep** (thumbnail hemat kuota → klik untuk memutar, judul + waktu + porsi + perkiraan harga bahan)
- **Admin → Menu & Resep (form bahan baru)**: satu formulir untuk semua jenis bahan — tulis sebutan bahan di video, pilih produk tokonya (atau pilih "belum dijual di toko"), qty per bahan; baris bahan bisa diberi label/keterangan langsung di tabel; tabel daftar resep menampilkan rincian "x/y tersedia di toko · ℹ️ n belum dijual"
- **12 resep bawaan disusun ulang persis video** — kini lengkap dengan bumbu dapur umum yang memang biasanya tidak dijual warung (terasi, merica, saus tiram, kecap manis, maizena, kacang tanah, air, es batu, dst.) sebagai bahan "belum tersedia", plus bahan segar yang memang ada di video (sereh, jagung, kemangi, daun bawang, mentimun, telur rebus, asam jawa) — "Bahan sesuai Video (n)" di halaman resep
- **Migrasi otomatis sekali jalan** (`_recipeV3`): resep bawaan lama diperbarui ke daftar bahan persis video — videoUrl & status aktif milik Owner dipertahankan, resep yang dihapus Owner tidak dihidupkan lagi, resep buatan Owner tidak disentuh; versi cache service worker dinaikkan agar pembaruan langsung terpasang

## [0.11.0-alpha.1] — 2027-01-01

### Added — Realtime Supabase + Backup Cloud otomatis: data tersimpan aman & tersinkron instan
- **⚡ Realtime antar perangkat**: setiap penyimpanan cloud (produk, harga, status pesanan, dsb.) kini menulis *event* ke tabel `and_mkt.sync_events` yang didaftarkan ke *publication* `supabase_realtime` — perangkat lain (pelanggan & admin) **langsung menarik data terbaru dalam hitungan detik** tanpa menunggu polling; pesanan baru dari pelanggan juga instan masuk ke dashboard admin
- **🛡️ Backup otomatis setiap penyimpanan**: fungsi `and_mkt_sync_save` kini juga menulis salinan data ke `and_mkt.snapshot_backups` (maks. **30 versi terakhir** per toko, otomatis dipangkas) — salah hapus/simpan bisa dipulihkan
- **UI Riwayat & Backup di Pengaturan → Sinkronisasi**: daftar versi (nomor, perangkat, waktu) + tombol **↩ Pulihkan** per versi dengan konfirmasi; pemulihan menulis **versi baru** (riwayat lain tetap utuh) + audit trail + semua perangkat otomatis menerima hasil pemulihan; badge status **"⚡ REALTIME AKTIF" / "⏱ BERKALA (20 dtk)"** di panel
- **Ketahanan (fallback)**: supabase-js dimuat dari CDN hanya saat cloud aktif; bila websocket gagal (offline/CDN diblokir), aplikasi otomatis memakai *tick* berkala yang kini lebih cepat (60 → **20 detik**) — saat realtime aktif tick dijarangkan sebagai jaring pengaman; perbaiki juga urutan audit restore (sebelumnya tertimpa pull)
- **SQL lengkap & tervalidasi**: `database/cloud-storefront.sql` (satu file mandiri: snapshot + antrean + backup + event + realtime + grant) dan `all-in-one.sql` selaras — **27/27 uji fungsional PASS di PostgreSQL asli** (save/load/info/queue/backups/restore, penolakan input invalid, RLS: tabel terkunci kecuali `sync_events` yang hanya berisi metadata versi, publication realtime terdaftar) + 5/5 PASS untuk jalur `all-in-one` & database kosong
- Pembaruan otomatis dari SQL v0.9.7/v0.10 lama: cukup tempel ulang `cloud-storefront.sql` (idempoten)

## [0.10.1-alpha.1] — 2027-01-01

### Fixed — Bahan resep murah meriah: produk eceran "Serba Rp2.000" + video masakan asli terisi (laporan Owner: Tumis Kangkung Pedas Rp116.900 terlalu mahal)
- **Akar masalah**: bahan resep dihitung satuan kg (cabai rawit 1 kg Rp52.000, bawang putih 1 kg Rp42.000) — tidak realistis untuk sekali masak
- **8 produk eceran baru** ala warung: Bumbu Tumis Ecer (1× masak) Rp2.000, Bumbu Rebus Ecer Rp2.000, Minyak Goreng Ecer 100ml Rp2.000, Telur Ayam 2 Butir, Beras Ecer 250g, Gula Pasir Ecer 100g Rp2.000, Tomat Ecer 3 Buah, Tepung Terigu Ecer 100g Rp2.000
- **Semua resep dihitung ulang** memakai bahan eceran → total realistis: Tumis Kangkung Pedas **Rp10.000** (3 bahan), Sayur Bayam Bening Rp13.000, Telur Dadar Rp13.500, Nasi Goreng Rp19.000, Sayur Asem Rp22.000, dst.
- **Paket "Rp2.000"** ditambahkan ke Paket Serba Harga beranda (5 produk eceran) — "murah meriah" persis saran Owner
- **12 video masakan YouTube NYATA terisi otomatis** di semua resep bawaan (tumis kangkung terasi, sayur bening bayam, sop ayam, perkedel, capcay, nila bakar, udang saus tomat, telur dadar, nasi goreng kampung, gado-gado, sayur asem, smoothie stroberi — dari kreator masak Indonesia populer) — tinggal ganti dengan video channel sendiri lewat Admin → Menu & Resep
- **Filter "🎬 Ada video"** di halaman Resep + **estimasi harga per porsi** di halaman detail resep (mis. "≈ Rp3.333 per porsi")
- **Migrasi otomatis sekali jalan** untuk data v0.10.0: produk eceran ditambahkan, resep bawaan diperbarui ke bahan eceran (videoUrl & status aktif milik Owner dipertahankan, resep yang dihapus tidak dihidupkan lagi, resep buatan Owner tidak disentuh), paket Rp2.000 ditambahkan

## [0.10.0-alpha.1] — 2027-01-01

### Added — Menu Hari Ini & Resep Masak + Notifikasi WhatsApp otomatis (ide Owner)
- **🍳 Menu Hari Ini di beranda**: satu resep unggulan bergilir **otomatis setiap hari** (deterministik — pemilihan stabil sepanjang hari, berganti tiap pagi) dengan kartu berisi gambar/video, meta (waktu · porsi · jumlah bahan), chip bahan, dan tombol **🛒 Beli Semua Bahan** (harga total bahan terhitung otomatis). Rotasi memprioritaskan resep yang **semua bahannya tersedia** — bahan utama SOLD OUT → otomatis pilih resep lain
- **Halaman Resep Masak `#/resep`** (juga tautan di footer): kumpulan semua resep aktif + **halaman detail per resep**: video, langkah masak, daftar bahan terhubung produk (harga & stok real-time, badge *habis*), tombol beli per bahan + Beli Semua Bahan
- **🎬 Video resep via URL YouTube** — Owner cukup **tempel tautan** (watch / youtu.be / shorts / embed, diurai otomatis): tampil sebagai thumbnail hemat kuota yang berubah menjadi pemutar video saat diklik; tautan non-YouTube disimpan sebagai tombol eksternal. Video TIDAK di-upload (menghemat kuota snapshot cloud 4 MB)
- **Admin → Menu & Resep (CRUD lengkap)**: tambah/edit/hapus/aktif-nonaktif resep — judul, emoji (picker 138 pilihan), deskripsi, URL video (preview live + validasi), porsi, waktu, langkah per baris, dan **pemilih bahan dari produk toko** dengan qty per bahan; audit trail lengkap
- **📨 Notifikasi WhatsApp otomatis ke Owner** saat pesanan baru masuk — via Fonnte (token gratis, dikonfigurasi di Pengaturan → Bisnis): dikirim dari perangkat pelanggan saat checkout, dan **otomatis dikirim ulang dari perangkat admin** saat pesanan dimerge bila pengiriman pertama gagal (offline/CORS) — flag `waNotified` pada pesanan mencegah dobel kirim; berlaku juga di mode lokal tanpa cloud. Ada tombol **Kirim Pesan Uji**, penghitung terkirim, dan tombol **WA Pelanggan** (tautan wa.me) di detail pesanan admin. Catatan keamanan: token tersimpan bersama data toko — gunakan token khusus notifikasi yang bisa dicabut dari dashboard Fonnte
- 12 resep seed awal (sayur bening s.d. smoothie) terhubung ke produk demo; data lama otomatis diberi seed resep sekali saja (resep yang dihapus Owner tidak diisi ulang); ikut tersinkronisasi cloud multi-perangkat

## [0.9.8-alpha.1] — 2027-01-01

### Fixed — Rapihkan dashboard admin: hilangkan duplikasi nama menu yang menempel logo (laporan Owner)
- **Judul halaman di top bar admin ("Dashboard", "Pesanan", dll.) DIHILANGKAN di layar lebar** — sebelumnya muncul dua kali berdampingan: menu sidebar (yang aktif) + judul di top bar yang posisinya menempel persis di samping logo/nama toko, terlihat seperti teks ganda yang berantakan
- **Akar masalah layout ikut diperbaiki**: kolom grid admin (242px) lebih sempit dari sidebar (260px) — sidebar menimpa 18px pertama area konten sehingga judul top bar terpotong/nyaris tertutup tepi sidebar; keduanya kini sama (260px), tidak ada lagi elemen yang tertutup
- **Di layar sempit (HP)**, judul halaman di top bar TETAP tampil sebagai penanda halaman (sidebar tersembunyi di balik tombol ☰) — tidak ada kehilangan informasi
- Ikon top bar (lihat toko, notifikasi, tema) kini rapi di sisi kanan pada layar lebar; versi cache service worker dinaikkan

## [0.9.7-alpha.1] — 2027-01-01

### Added — Mode Toko Online (Cloud Storefront): pesanan pengunjung nyambung ke akun Owner/Admin (laporan Owner)
- **Masalah yang diperbaiki**: situs publik yang dibuka di browser/mode samar berjalan dengan data demo sendiri — tampilan beda, login gagal, dan pesanan pelanggan tidak pernah sampai ke Owner. Penyebab: kredensial Supabase hanya tersimpan per-browser (menu Integrasi/pairing), bukan tertanam di aplikasi
- **`CLOUD` di `config.js`** — tempel Project URL + Publishable/Anon key + kode toko sekali; setelah build & deploy, **semua pengunjung otomatis tersambung** ke data toko yang sama (lihat `docs/17-deploy-cloud.md`)
- **`App.sync.autoConnect()`** — pengunjung baru (termasuk mode samar) otomatis menarik snapshot toko Owner: tampilan identik (branding, produk, harga) dan akun pelanggan bisa dipakai login dari browser mana pun; perangkat lama dengan data lokal diminta lewat banner "☁️ Sambungkan ke data toko" (sekali setuju — pesanan/akun lama yang belum sampai ke Owner ikut dikirim ke antrean cloud; data demo tidak ikut)
- **Antrean pesanan cloud** (`and_mkt.incoming_queue` + RPC `and_mkt_queue_push/list/done` — `database/cloud-storefront.sql`, juga sudah masuk `all-in-one.sql`): checkout pelanggan dan registrasi akun baru dikirim ke antrean, lalu **dimerge otomatis ke data toko oleh perangkat staf** (Owner/Admin/Kasir/Gudang) — muncul di halaman Pesanan + notifikasi 📦 + stok berkurang, tanpa risiko snapshot saling menimpa antar pelanggan
- **Push snapshot kini role-gated**: hanya perangkat yang login sebagai staf (dan sudah pernah berhasil tarik/kirim) yang boleh menimpa snapshot cloud — perangkat pelanggan read-only + kirim antrean
- **`pendingSync` per-perangkat**: pesanan/akun yang dibuat saat offline tetap terlihat pelanggan setelah pull (di-merge ulang) dan dikirim ulang otomatis saat online; tidak ikut membebani snapshot
- **Update berkala tiap 60 detik** (saat tab terlihat & tidak sedang mengisi form): pelanggan menerima status pesanan terbaru; staf menerima pesanan baru dari antrean; tombol manual **"Tarik Pesanan Baru"** di Admin → Pesanan dan **"Tarik Antrean Pesanan"** di Pengaturan → Sinkronisasi
- **Peringatan keamanan otomatis di dashboard admin** bila akun staf demo masih memakai sandi default `sayur123` saat toko sudah publik; Integrasi memperingatkan bila `sb_secret_…` tertanam di config.js
- **Perbaikan SQL + validasi nyata**: `cloud-storefront.sql` kini **mandiri** (mencakup fungsi `sync-upgrade.sql` + `create schema if not exists` — jalan di database kosong) dan memperbaiki error sintaks `CASE … $$` pada `and_mkt_queue_list`; seluruh file SQL database kini **dijalankan & diuji fungsional di PostgreSQL asli** (jalur: database kosong, setelah sync-upgrade, setelah all-in-one — semua idempoten; RPC save/load/info/queue dipanggil satu per satu, RLS terverifikasi menutup tabel dari role anon)
- Hint di halaman Masuk bila perangkat belum tersambung ke data toko; versi cache service worker dinaikkan agar pembaruan langsung terpasang

## [0.9.6-alpha.1] — 2027-01-01

### Added — Kategori aktif/nonaktif: ceklis pengatur tampilan kategori di website (permintaan Owner)
- **Ceklis "Kategori aktif" di form kategori** (Produk → 📂 Kelola Kategori → Edit/Tambah): aktif = kategori tampil di website bersama produk-produknya; **tanpa centang (nonaktif) = kategori TIDAK muncul di website** — kartu kategori di beranda, chip katalog, dan seluruh produk dalam kategori itu disembunyikan dari pelanggan
- **Tombol cepat ⏸/▶ per kategori** di tabel Kelola Kategori + kolom **Status** (Aktif/Nonaktif, baris nonaktif diredupkan); toast & audit log mencatat setiap perubahan
- **Menyembunyikan menyeluruh**: produk kategori nonaktif hilang dari beranda (Terlaris/Baru/Promo), katalog, pencarian, wishlist, dan halaman detailnya menjadi "tidak ditemukan"; item yang sudah ada di keranjang pelanggan ditandai tidak tersedia dan **memblokir checkout** (validasi + subtotal tidak menghitung)
- **Admin tidak terpengaruh**: tabel produk, inventori, dan Kasir POS tetap menampilkan semua produk — dengan badge **"disembunyikan"** pada kategori nonaktif (dropdown form produk juga diberi tanda) agar admin paham kenapa produk tak tampil di toko
- Kategori baru dibuat dengan status aktif; data lama (pra-v0.9.6) otomatis dianggap aktif saat aplikasi dibuka; ikut tersinkronisasi cloud multi-perangkat
- Perbaikan kecil: halaman detail produk tersembunyi tidak lagi memicu error console (guard di after-render)

## [0.9.5-alpha.1] — 2027-01-01

### Fixed — Hilangkan akun demo dari halaman pelanggan + halaman tanpa-JavaScript informatif (laporan Owner)
- **Blok “Akun demo (owner@… / budi@… sandi sayur123)” DIHAPUS dari halaman Masuk** — email & sandi akun demo tidak lagi tampil bagi pembeli/pelanggan; halaman Masuk kini hanya: kolom login, tautan “Daftar gratis”, dan catatan belanja tamu. Akun demo tetap tersedia secara internal (untuk Owner/pengembang) — hanya saja tidak dipublikasikan di UI toko. Halaman Daftar, Bantuan, dan seluruh halaman pelanggan lain sudah dicek bersih dari kredensial
- **`<noscript>` informatif**: sebelumnya pengunjung tanpa JavaScript (termasuk AI asisten seperti Google AI yang memindai `aplikasiku-nd.github.io/wsk/`) hanya melihat teks polos “Aplikasi ini membutuhkan JavaScript” — kini tampil kartu berisi nama toko, deskripsi layanan, nomor kontak, dan penjelasan cara mengaktifkan JavaScript (laporan Owner: asisten AI hanya bisa membaca pesan itu dan menganggap halaman tidak dapat diakses)
- **SEO/meta**: `meta description` lebih lengkap, ditambah `robots (index, follow)` + Open Graph (og:title/og:description/og:type) agar tautan aplikasi tampil deskriptif saat dibagikan
- **Test formula**: F-09 nomor pesanan kini deterministik (tanggal UTC tetap + 2 kasus baru: padding 3 digit, seq > 999) — sebelumnya rapuh lintas pergantian hari zona waktu (36 → 38 PASS)

## [0.9.4-alpha.1] — 2026-12-31

### Changed — Daftar akun pelanggan TANPA email: cukup nama lengkap, No. WhatsApp, kata sandi (permintaan Owner)
- **Form Daftar (`#/daftar`) dipersingkat**: hanya **Nama lengkap + No. WhatsApp + Kata sandi (+ ulangi)** — kolom email **dihapus**; nomor WhatsApp otomatis jadi identitas untuk masuk & dihubungi toko
- **Masuk (`#/masuk`) via Email ATAU No. WhatsApp** — satu kolom "Email atau No. WhatsApp": pelanggan baru cukup nomor WA-nya; akun staf/demo tetap bisa via email. Nomor dikenali dalam format apa pun (08…, 62…, +62 dengan spasi/strip)
- **Keamanan sandi tetap ter-hash** (SHA-256); akun tanpa email memakai No. WA kanonik sebagai salt — akun lama (via email) tidak berubah dan tetap bisa masuk via nomor HP yang tercatat
- **Anti-duplikat**: No. WhatsApp unik antar akun (format 08…/62…/+62… dianggap sama saat dicek); pesan jelas "Nomor WhatsApp sudah terdaftar — silakan Masuk"
- **Admin → Pengelola**: email kini **opsional** (No. HP/WA wajib & unik); tabel/detail menampilkan "— tanpa email" untuk akun WA-only; **Reset Sandi** bekerja untuk akun tanpa email (salt otomatis No. WA)
- Profil pelanggan menampilkan keterangan "Masuk dengan No. WhatsApp (akun tanpa email)"; data pelanggan lama tidak berubah sama sekali

## [0.9.3-alpha.1] — 2026-12-31

### Added — Paket Bayar Seikhlasnya: pelanggan menentukan harga sendiri (permintaan Owner)
- **Jenis isi paket ketiga — “Bayar seikhlasnya”** (menu Promosi → form paket): isi paket tetap dikurasi Owner (pilih produk macam-macam), tetapi **harganya ditentukan pelanggan** — harga tertera produk tetap ditampilkan sebagai referensi, dan pembeli **mengetik manual** berapa pun yang ia mau bayar (boleh lebih, kurang, bahkan 0 = gratis)
- **Alur pelanggan**:
  - Katalog dalam paket: kartu produk tampil badge **💝 SEIKHLASNYA** + “Seikhlasnya · tertera RpX” — tombol **💝 Seikhlasnya** membuka modal input harga (default = harga tertera, estimasi total live, stepper qty)
  - Halaman detail produk (via paket): kolom **“Harga yang kamu bayar”** dengan hint “boleh lebih/kurang dari harga tertera; 0 = gratis” — estimasi live mengikuti angka yang diketik
  - Keranjang: baris seikhlasna diberi badge **💝 seikhlasna** + keterangan “(harga tertera RpX)”; checkout, pelacakan pelanggan, dan detail pesanan admin ikut menampilkan badge 💝 pada item dengan harga custom
- **Mesin keranjang** (core): harga custom disimpan **per baris** — produk sama dengan harga berbeda menjadi baris terpisah (harga sama tetap digabung); **stok dihitung lintas baris** (normal + seikhlasna) sehingga tidak mungkin overselling; validasi input (kosong/invalid ditolak; 0 diterima = gratis); hapus/ubah qty per baris
- **Admin**: tabel paket menampilkan badge **💝 Seikhlasna**; ganti jenis paket kapan pun tanpa kehilangan data (harga & pilihan produk tetap tersimpan); harga yang diketik pelanggan tersnapshot di item pesanan (laporan pendapatan mengikuti harga aktual yang dibayar)
- Seed default baru: **Paket Seikhlasnya** (Kangkung, Tauge, Mie Instan, Kopi Sachet); data lama tidak berubah — aktifkan lewat menu Promosi
- Ikut tersinkronisasi cloud multi-perangkat (bagian dari settings)

## [0.9.2-alpha.1] — 2026-12-31

### Added — Isi paket bebas dikurasi + gambar kategori upload (permintaan Owner)
- **Paket Serba Harga kini punya 2 jenis isi** (dropdown "Jenis isi paket" di form Promosi):
  - **Sesuai harga** (perilaku lama): otomatis Tepat / Hingga / Rentang — isi paket ditentukan batas harga
  - **Pilihan manual (baru)**: **isi paket dipilih sendiri produknya — macam-macam, harga bebas** — tidak lagi terikat "harga harus sesuai paket". Cocok untuk paket kurasi: mis. "Paket Dapur Hemat" berisi bayam Rp3.500 + wortel Rp11.000 + telur Rp29.500 sekaligus
  - Pemilih produk di dalam form: **pencarian nama**, thumbnail + harga per produk, tombol **Pilih semua yang tampil / Kosongkan pilihan**, hitungan "N produk dipilih"; validasi minimal 1 produk
  - Ganti jenis isi kapan pun (manual ↔ harga) **tanpa kehilangan data** — harga lama & pilihan produk lama tetap tersimpan
  - Produk nonaktif disembunyikan otomatis dari pelanggan; di pemilih tetap tampil (badge "nonaktif") agar bisa dilepas dari paket; produk SOLD OUT tetap tampil di paket namun tidak bisa dipesan
  - Tabel admin: badge **🧺 Pilihan manual** + jumlah produk "kurasi"; beranda/katalog: deskripsi "Isi paket pilihan toko — produk kurasi khusus"
  - Hapus produk → otomatis dikeluarkan dari semua paket manual (+ peringatan di dialog hapus)
- **Gambar kategori (pengganti emoji)** — upload/edit/hapus gambar asli per kategori:
  - Form kategori (Produk → 📂 Kelola Kategori → Edit): **Unggah Gambar** (PNG/JPG/WebP/GIF/SVG, maks 5 MB, otomatis diperkecil), pratinjau, **Hapus Gambar**; emoji tetap tersimpan sebagai fallback bila gambar dihapus
  - Gambar tampil di **kartu kategori beranda**, **chip kategori katalog**, tabel &amp; detail produk admin, list kategori (badge 🖼️)
- Data lama (pra-v0.9.2) otomatis dimigrasi saat aplikasi dibuka: paket diberi `mode:'auto'` + `productIds:[]`; ikut tersinkronisasi cloud multi-perangkat

## [0.9.1-alpha.1] — 2026-12-31

### Fixed — Paket Serba Harga: kategori dalam paket + harga di bawah ikut muncul (laporan Owner)
- **Kategori kini bisa dipilih DI DALAM paket**: chip kategori tetap berfungsi saat paket aktif — filter digabung (paket + kategori), judul "Paket Rp5.000 · Sayuran", chip "Semua (paket)" untuk kembali, chip "Keluar paket" tetap tersedia. Sebelumnya chip kategori mati saat paket dibuka
- **Mode harga per paket** — mengatasi "harga yang di bawah itu ikut muncul":
  - **Tepat** (=): hanya produk yang harganya PAS (mis. Paket Rp5.000 → semua produk Rp5.000 — "serba 5 ribu" sejati; harga 2.5rb/3.5rb TIDAK ikut)
  - **Hingga** (≤): semua produk di bawah batas (perilaku lama)
  - **Rentang**: batas bawah–atas khusus (mis. 4.000–5.000)
- Paket Rp5.000 default diubah ke mode **Tepat** (sesuai permintaan); data lama otomatis disesuaikan saat aplikasi dibuka; mode setiap paket bisa diubah kapan saja di menu Promosi (tabel menampilkan badge mode)
- Beranda: hitungan produk per paket mengikuti mode

## [0.9.0-alpha.1] — 2026-12-31
## [0.9.0-alpha.1] — 2026-12-31

### Added — Emoji picker + Paket Serba Harga (permintaan Owner)
- **Emoji picker (138 pilihan, 9 grup)** untuk form admin: produk, kategori, paket langganan, paket harga, dan logo branding — popover inline di dalam form (tidak menimpa form), tetap bisa ketik manual; live preview branding ikut bereaksi
- **Paket Serba Harga — "menu paketan" toko**: mis. **Paket Rp5.000** → pelanggan klik → tampil semua produk berharga ≤ Rp5.000 (serba 5 ribu). Tampil di **beranda (seksi "🎁 Paket Hemat" + jumlah produk)** dan **chip di katalog**; urutan otomatis harga termurah; tombol "Keluar paket"
- **CRUD penuh di menu Promosi** ("Paket Serba Harga"): tambah/edit (nama, emoji via picker, batas harga, tampil/sembunyi), hapus — sesuaikan paket kapan pun sesuai kondisi; jumlah produk cocok ditampilkan per paket
- Seed default: Paket Rp5.000 / Rp10.000 / Rp25.000; data lama (pra-v0.9.0) otomatis diberi default saat aplikasi dibuka
- Ikut tersinkronisasi cloud multi-perangkat (bagian dari settings)

### Fixed
- Header mobile: tagline tidak lagi tertutup ikon pencarian pada layar sempit (<680px disembunyikan)

## [0.8.0-alpha.1] — 2026-12-31

### Added — Sinkronisasi Cloud Multi-Perangkat + PWA Installable (fitur utama)
- **Data otomatis sama di semua perangkat** (HP / tablet / laptop / komputer, termasuk hasil deploy GitHub Pages): seluruh data toko (produk, gambar, pesanan, pelanggan, pengaturan) disimpan sebagai snapshot di cloud Supabase per **Kode Toko** — Owner mengaktifkan SEKALI, perangkat lain cukup buka **tautan pairing / scan QR / tempel kode sambung**, tanpa mengatur Supabase lagi
- **Panel Pengaturan → Sinkronisasi**: aktifkan/matikan, Kode Toko (bisa disalin), nama perangkat, **Tautan & QR Pairing** (kirim via WhatsApp / scan), Kirim/Tarik manual, statistik terakhir dikirim/ditarik + ukuran data (maks 4 MB)
- **Otomatis**: kirim tiap perubahan (jeda 4 dtk) + tarik saat aplikasi dibuka bila cloud lebih baru; konflik = tulisan terakhir menang; **sesi login & keranjang belanja tidak ikut disinkronkan** (tetap per perangkat)
- **Halaman publik `#/pasang`**: sambungkan perangkat baru via tautan/kode — data toko langsung dimuat
- **PWA bisa diinstal**: service worker kini benar-benar diregistrasi, ikon PNG (any + maskable) + apple-touch-icon, tombol **📲 Instal Aplikasi** di footer toko (dengan panduan manual utk iOS Safari)
- **Database**: `app_snapshots` (tabel snapshot, RLS terkunci) + 3 RPC `security definer` di schema `public` (`and_mkt_sync_save/load/info`) — langsung bisa dipanggil via REST **tanpa** mengubah Exposed schemas; file baru **`database/sync-upgrade.sql`** untuk proyek Supabase yang sudah berjalan
- `reset branding` tidak lagi menghapus konfigurasi Supabase/sinkronisasi/gateway

### Terverifikasi
- Mock RPC end-to-end: aktivasi (kode 21 karakter, push 65 produk/23 pesanan tanpa sesi & keranjang), auto-push perubahan (debounce), **simulasi perangkat kedua** (profil browser terpisah + tautan pairing → 66 produk dimuat, kode sama, kredensial otomatis, sesi lokal kosong, kembali ke beranda), auto-push dari perangkat 2, SW terdaftar, tombol instal tampil, modal QR ter-render

## [0.7.4-alpha.1] — 2026-12-30

### Fixed — Pesanan "Ambil di Toko" (pickup) masih berlabel "Dalam Pengiriman" (dilaporkan Owner)
- **Akar masalah**: state machine pesanan memakai SATU set label untuk semua metode pengiriman — padahal pesanan *Ambil di Toko* (termasuk COD-pickup) tidak melalui kurir, sehingga label "🛵 Dalam Pengiriman" menyesatkan
- **Label kini adaptif per metode** (alur transisi state machine TETAP SAMA — hanya tampilan):
  | Status | Diantar kurir | Ambil di Toko |
  |---|---|---|
  | dikemas | Sedang Dikemas | Sedang Disiapkan |
  | dikirim | Dalam Pengiriman | **🏬 Siap Diambil di Toko** |
  | diterima | Pesanan Diterima | Sudah Diambil |
- Diterapkan di SEMUA titik tampilan: tabel Pesanan admin, modal detail (badge + riwayat status + tombol aksi berikutnya), dialog konfirmasi ubah status (menampilkan catatan "pesanan ambil di toko — tanpa kurir"), halaman pelacakan pelanggan (hero + timeline), daftar pesanan pelanggan & riwayat pelanggan (admin), dashboard, invoice cetak, CSV laporan, dan notifikasi pelanggan otomatis
- Tombol konfirmasi pelanggan untuk pickup: "🤝 Pesanan sudah saya **ambil**" (bukan "terima")
- Terverifikasi end-to-end: pesanan COD-pickup dibuat → transisi admin → label "🏬 Siap Diambil di Toko" di tabel/detail/pelacakan; pesanan diantar tetap "🛵 Dalam Pengiriman" + inspeksi visual

## [0.7.3-alpha.1] — 2026-12-30

### Fixed — Uji koneksi Supabase selalu gagal 401 pada proyek baru (dilaporkan Owner)
- **Akar masalah**: uji koneksi lama memanggil root `GET /rest/v1/` — per [dokumentasi Supabase](https://supabase.com/docs/guides/getting-started/api-keys), endpoint root tersebut **hanya menerima secret key**; publishable key (`sb_publishable_…`, format baru yang dipakai proyek Supabase 2025+) mendapat **401 di situ by design** meski key-nya valid. Key anon legacy JWT lama masih 200 di root — makanya bug ini baru muncul di proyek baru
- Uji koneksi kini memakai **`GET /auth/v1/health`** (menerima semua jenis key valid: anon legacy, publishable, bahkan secret) sebagai penentu utama; root REST menjadi probe info saja, dengan penjelasan "401 di root itu normal untuk publishable key"
- **Deteksi jenis key** di UI: badge menampilkan "Publishable key baru (sb_publishable_…)" / "Anon key legacy (eyJ…)" / **"⚠️ SECRET key — TIDAK boleh di aplikasi!"** (secret key ditolak sebelum diuji/disimpan)
- Header panggilan API menyesuaikan jenis key: key baru cukup header `apikey` (bukan JWT — tidak dipaksa sebagai `Authorization: Bearer`); legacy JWT tetap apikey + Bearer
- **Impor Produk**: kini memetakan `image_url` → foto produk, dan pesan jelas untuk HTTP 404 (tambahkan `and_mkt` di Settings → API → **Exposed schemas**) & 401 (uji ulang / cek RLS)
- Panduan setup di halaman Integrasi diperbarui: gunakan `all-in-one.sql`, langkah **Exposed schemas** ditambahkan, instruksi memilih **Publishable key** (bukan secret)
- Verifikasi: 4 skenario mock fetch (publishable+root-401 → TERHUBUNG; key salah → invalid; jaringan → error; secret → ditolak) + inspeksi visual

## [0.7.2-alpha.1] — 2026-12-30

### Fixed — SQL Supabase (error 42P01 di SQL Editor, dilaporkan Owner)
- **`database/rls.sql`: policy vendor merujuk tabel tanpa prefix schema** (`vendors`, `order_items`, `products`) sehingga PostgreSQL mencarinya di schema `public` → `ERROR 42P01: relation "vendors" does not exist`. Semua rujukan kini berprefix `and_mkt.` (policy `products_vendor`, `orders_vendor_read`, fungsi helper `my_role()`/`my_customer_id()`)
- Ekspresi policy `products_public_read` dirapikan (`using (active)` — sebelumnya `or true` selalu-true)
- **Idempoten penuh**: `schema.sql` memakai `create table if not exists` + nama eksplisit untuk semua index (perbaikan `syntax error at or near "on"` — nama index wajib saat `IF NOT EXISTS`) + `on conflict do nothing` + guard trigger; `rls.sql` drop policy sebelum buat ulang + `create or replace view`; `seed.sql` tidak lagi menduplikasi organization (insert liar di luar blok DO dihapus) + guard keberadaan
- RLS kini juga mengaktifkan tabel `vendors` & `vendor_settlements` + policy `vendors_self`
- Policy cek keamanan: 15 policy menarget tabel valid; seluruh rujukan tervalidasi parser PostgreSQL asli (pglast) — nol rujukan tanpa prefix

### Added
- **`database/all-in-one.sql`**: schema + RLS + seed dalam SATU file urutan benar — tempel sekali di Supabase SQL Editor lalu Run
- `database/README.md`: panduan cara cepat + troubleshooting (42P01, syntax error CREATE INDEX, already exists)

## [0.7.1-alpha.1] — 2026-12-30

### Added — SOLD OUT & anti-pesan saat stok habis (permintaan Owner)
- **Label SOLD OUT** tampil jelas di seluruh halaman web bila produk habis/stok 0: overlay merah "SOLD OUT" pada gambar kartu produk (katalog, beranda, flash sale, wishlist, produk serupa), badge + keterangan "SOLD OUT — stok habis, pesanan tidak dapat dibuat" pada detail produk, tombol keranjang dinonaktifkan (bertuliskan SOLD OUT), stepper jumlah disembunyikan
- **Keranjang**: item yang produknya habis/nonaktif ditandai SOLD OUT (tanpa stepper, redup) + banner peringatan + tombol checkout **diblokir**; item yang jumlahnya melebihi sisa stok diberi badge "Sisa stok X" dan ikut memblokir checkout sampai dikurangi; keranjang dengan produk yang sudah dihapus tidak lagi membuat halaman error
- **Checkout**: ringkasan menandai baris SOLD OUT merah + panel "Pesanan tidak dapat dibuat" + tombol "Buat Pesanan" diganti tombol diblokir — ditolak lebih awal, sebelum validasi akhir
- **Kasir POS**: kartu produk habis bertuliskan SOLD OUT (merah) dan tetap tidak bisa diklik
- **Admin Produk**: sel stok menampilkan badge merah "SOLD OUT" menggantikan angka 0
- Pengaman yang sudah ada tetap berlaku: penambahan keranjang, validasi checkout, pembuatan pesanan, POS, dan pesanan paket langganan semuanya memvalidasi ulang stok (anti-overselling, tidak percaya angka frontend)

## [0.7.0-alpha.1] — 2026-12-30

### Added — Upload Gambar Produk (fitur utama)
- **Upload gambar produk** pada form Tambah/Edit Produk: pilih file (PNG/JPG/WebP/GIF/SVG, maks 5 MB) → pratinjau langsung + tombol hapus gambar; gambar otomatis **diperkecil & dikompresi** (canvas, maks 900 px, JPEG ~82%) agar hemat penyimpanan
- Gambar produk tampil di: katalog & beranda pelanggan (kartu produk), detail produk, keranjang, **Kasir POS**, tabel & detail Produk admin, dashboard (stok menipis/terlaris), laporan terlaris, daftar promosi, produk vendor, dan rincian item pesanan admin (snapshot gambar ikut tersimpan saat pesanan dibuat)
- Bila tanpa gambar, produk tetap tampil dengan emoji ikon seperti semula

### Added — CRUD lengkap di semua menu (sesuai kebutuhan)
- **Produk**: tombol **Detail/Lihat** (modal lengkap: harga, stok, vendor, mutasi terakhir) + **Hapus permanen** (diblok bila produk sudah punya riwayat pesanan — disarankan nonaktifkan; otomatis dikeluarkan dari paket/wishlist/keranjang/mutasi)
- **Pelanggan**: **Tambah** pelanggan baru, **Edit** (nama/HP/email/alamat/poin), **Hapus** (diblok bila punya riwayat pesanan)
- **Promosi**: kupon **Edit** (kode/tipe/nilai/maks/min. belanja/status) + **Hapus** — form kupon kini modal rapi untuk tambah & edit
- **Pengelola**: **Detail akun** (profil, akses menu, aktivitas terakhir dari audit) + **Hapus akun** (diblok: akun sendiri, Owner terakhir, akun terhubung vendor)
- **Vendor**: **Hapus vendor** (diblok bila masih punya produk; akun portal mitra otomatis dinonaktifkan)
- **Langganan**: **Hapus paket** (diblok bila masih ada langganan aktif/jeda) + **Hapus catatan langganan** pelanggan
- **Pesanan**: **Hapus pesanan yang sudah dibatalkan** (beserta catatan mutasinya; pesanan valid tidak dapat dihapus)
- **Settlement**: **Hapus draft settlement** (yang sudah dibayar tersimpan sebagai riwayat)

### Fixed
- **Pulihkan Backup selalu gagal** — validasi format backup memeriksa `_v === 1` padahal state saat ini `_v === 5`; kini validasi berbasis struktur data (products + settings)
- Ikon log aktivitas dilengkapi untuk semua aksi baru (hapus produk/pelanggan/kupon/vendor/paket/langganan/pesanan/settlement, dll.)
- **PWA**: versi cache service worker dinaikkan ke v0.7.0 (sesuai aturan docs/08) dan `start_url` manifest dibuat relatif (`./index.html`) agar tetap berfungsi saat di-host di subdirektori (mis. GitHub Pages project site)

### Added — Deploy GitHub Pages
- Workflow `.github/workflows/pages.yml`: build + terbitkan `dist/` ke GitHub Pages otomatis setiap push ke `main` (Source: GitHub Actions). Panduan aktifasi sekali (Settings → Pages) ditambahkan ke README; tervalidasi aplikasi berjalan penuh di subdirektori (hash-routing + aset relatif)

## [0.1.0-alpha.1] — 2026-12-30

### Added — Phase 1 Foundation
- Identitas produk AND-MKT-001 (kode stabil, merek seed "Warung Sayur Kita" dapat diganti penuh via UI)
- Dynamic Branding: 16 elemen identitas + live preview + reset (T-14 terverifikasi)
- Business Configuration Engine: 8 feature flags (guest checkout, COD, transfer, flash sale, wishlist, loyalty, multi-vendor, POS) + kebijakan ongkir/minimal order/cut-off
- RBAC 5 role (owner/admin/kasir/gudang/customer) dengan matrix per halaman, deny-by-default
- Audit trail (login, CRUD, stok, status, pengaturan, ekspor)
- Router + guard + toast/modal/confirm system
- Seed data sintetis deterministik: 65 produk, 8 kategori, 23 pesanan, 6 pelanggan, 3 kupon

### Added — Phase 2 MVP
- Storefront: beranda (hero/kategori/flash/terlaris/baru), katalog (cari/filter/6 sort), detail produk, wishlist, notifikasi, bantuan/FAQ, tombol WhatsApp
- Keranjang: qty stepper, catatan per item, kupon (percent/shipping), estimasi ongkir
- Checkout: validasi, kirim/pickup + slot, COD/transfer, guest checkout
- Orders: nomor unik WSK-YYMMDD-NNN, snapshot harga, state machine tervalidasi, retur stok saat batal, timeline pelacakan, poin loyalti
- Admin: dashboard KPI + grafik SVG 7 hari, pesanan (filter/detail/transisi/invoice cetak/CSV), produk CRUD, inventori (adjustment + mutasi + peringatan), pelanggan (segmen), promosi (kupon), laporan (4 periode + terlaris + CSV), pengaturan (branding/bisnis/backup), log aktivitas
- PWA: manifest + service worker (network-first, cache shell) + ikon

### Fixed (temuan pengujian)
- Router guard memanggil toast yang salah (`App.util` → `App.ui`)
- View 404/403 berbentuk fungsi telanjang → diubah objek view standar

### Docs
- 16 dokumen (BRD, SRS, arsitektur, formula registry, branding, reuse, deployment, database, manual pelanggan & admin, security, roadmap, test report, quality gate, changelog) + SQL DRAFT Supabase (schema/seed/RLS)

### Status
DRAFT/DEMO — penyimpanan localStorage per-browser; autentikasi kelas-demo. Lihat keterbatasan di README & security.

## [0.2.0-alpha.1] — 2026-12-30 (Phase 3 — sebagian)

### Added — Manajemen & Operasional
- **Manajemen Pengelola** (`/admin/pengelola`, Owner saja): CRUD akun (nama/email/HP/role/sandi), aktif/nonaktif (login ditolak), reset sandi, matriks izin 12 halaman × 4 role, ekspor CSV
- **Kasir POS** (`/admin/kasir`, owner/admin/kasir): cari produk, grid klik-untuk-tambah, keranjang + stepper, tunai dengan hitung kembalian / transfer-QRIS, selesaikan → order `selesai` + struk cetak, statistik shift harian; stok terintegrasi toko online (anti-overselling; §16 master prompt)
- **Kelola Kategori** (CRUD di halaman Produk): tambah/edit/hapus kategori — hapus diblok bila masih berisi produk
- **Ubah Cepat produk** (⚡): stok + harga jual + promo sekaligus, perubahan stok otomatis jadi mutasi penyesuaian
- **Pengaturan → Tampilan**: unggah logo gambar (PNG/SVG/JPG/GIF/WebP ≤150KB, data URL) — tampil di header, sidebar admin & favicon; 6 preset warna (Sayuran/Samudra/Senja/Anggur/Stroberi/Monokrom); tema terang/gelap/sistem (tersimpan di settings + tombol cepat di bilah admin)
- **Integrasi Supabase** (`/admin/integrasi`, Owner): uji koneksi nyata (`/rest/v1/` + `/auth/v1/health`), status (TERHUBUNG/KREDENSIAL DITOLAK/TIDAK DAPAT DIHUBUNGI/BELUM DIKONFIGURASI), langkah setup SQL, catatan keamanan (anon key publik, larangan service_role), info data lokal, impor produk read-only saat terhubung

### Changed
- Sidebar admin: grup Operasional (Dashboard/Pesanan/**Kasir POS**/Produk/Inventori/Pelanggan/Promosi/Laporan) + Sistem (**Pengelola**/Pengaturan/**Integrasi Supabase**/Log) + Roadmap (Multi Vendor Phase 4)
- Tabel pesanan admin: badge khusus POS 🧾
- Tema kini disimpan di settings (bukan localStorage pribadi) — ikut pengaturan toko
- Invoice/struk: menandai sumber POS

### Fixed
- Header/footer/sidebar masih hardcode emoji logo — kini merender gambar bila logoUrl ada

### Docs
- Test report +12 skenario (T-34…T-50, 11 PASS + 1 NOT TESTED honestly), roadmap & quality gate diperbarui

## [0.3.0-alpha.1] — 2026-12-30 (Website management + kesiapan GitHub)

### Added — Manajemen Website (mini-CMS)
- **Modul Manajemen Website** (`/admin/website`, owner/admin) dengan 4 tab:
  - **Hero Beranda**: judul, sub-judul, 2 tombol CTA + link, teks lencana, 2 hiasan emoji — dengan **live preview**
  - **Fitur Unggulan**: kartu keunggulan beranda dapat ditambah/hapus/diedit (hingga 8)
  - **Pengumuman**: strip pengumuman tampil di seluruh halaman toko + aktif/nonaktif
  - **Tentang & SEO**: teks "Tentang Toko" beranda + meta description
- Konten tersimpan di `settings.website` → langsung dirender `storefront/home.js` & `chrome.js`

### Added — Konfigurasi lainnya
- **CRUD rekening transfer** (tambah/edit/hapus) — tampil di checkout, pelacakan & bantuan
- **CRUD slot pengiriman** (tambah/hapus, maks 8) — tampil sebagai opsi checkout
- **Riwayat pelanggan** (modal): info, segmen, KPI (pesanan/belanja/AOV), pesanan terakhir + seluruh riwayat pesanan

### Added — Kesiapan GitHub
- `README.md` root lengkap (badge, fitur, quickstart, struktur, pengujian, batasan)
- `LICENSE` (MIT), `.gitignore`, `.editorconfig`, `CONTRIBUTING.md`, `SECURITY.md`
- **GitHub Actions CI** (`.github/workflows/ci.yml`): build + test formula + verifikasi + artefak dist pada setiap push/PR
- Versi state `localStorage` dinaikkan ke `_v: 2` (re-seed otomatis saat upgrade)

### Fixed
- Duplikasi emoji 📣 pada pengumuman default
- `checkout.after()` crash saat keranjang kosong (fallback view tanpa form) — kini berhenti aman

### Verified
- Regresi penuh: **47 skenario browser PASS total** (12 baru T-51…T-62), sweep 23 rute nol error console, RBAC 13 halaman × role, POS, transisi status, website manager end-to-end (hero/pengumuman/fitur/SEO tampil di storefront)

## [0.3.1-alpha.1] — 2026-12-30 (hotfix navigasi dashboard)

### Fixed — KRITIS
- **Dashboard admin tanpa sidebar**: `adminDashboard` adalah satu-satunya halaman admin yang tidak dibungkus `App.admin.layout.shell()` — setelah login Owner mendarat di dashboard hanya tampil kartu KPI tanpa menu navigasi, sehingga menu manajemen (Pengelola, Website, Pengaturan, dll.) tidak terlihat. Kini dibungkus shell seperti halaman lain. (Laporan pengguna — terima kasih!)
- **Crash saat belum login**: `orders/account/checkout` memanggil `App.views.login.render()` tanpa argumen → TypeError `r.params`. Kini memakai objek rute kosong + guard defensif di view login.

### Verified
- Sweep penuh per status login: 11 rute tanpa login, 19 rute sebagai Owner, 5 rute Kasir, 4 rute Gudang — **nol error console**
- Sidebar tampil di **13/13 halaman admin** (desktop) + drawer hamburger di layar sempit
- 3 jalur ke dashboard admin diverifikasi: login (auto-redirect), avatar → "Dashboard Admin", dan URL `#/admin`

## [0.4.0-alpha.1] — 2026-12-30 (Phase 4 — Multi Vendor Marketplace)

### Added — Multi Vendor (§14 master prompt)
- **Manajemen Vendor** (`/admin/vendor`, owner/admin): daftar & CRUD vendor, status tervalidasi `pending → verified → active ⇄ suspended` (+ `ditolak`), komisi per vendor (0–50%), detail performa (produk, penjualan, payout, rating, portal), filter status, pencarian, ekspor CSV. **Penangguhan otomatis menonaktifkan produk vendor** dan aktivasi mengembalikannya (flag `suspendedByVendor`).
- **Pendaftaran mitra dari pelanggan** (`#/mitra`): halaman publik "Jadi Mitra" — manfaat, langkah, daftar mitra aktif, formulir pengajuan → vendor `pending` + notifikasi admin.
- **Portal Vendor** (role `vendor`, contoh `slamet@mitra.id`/`sayur123`): dashboard mitra (penjualan, produk, payout, settlement pending, grafik 7 hari, stok menipis, terlaris), Produk Saya (CRUD miliknya saja), Pesanan Saya (read-only — tombol transisi & ekspor data pelanggan disembunyikan + guard server-side-style), Settlement Saya. Sidebar khusus Portal Mitra; RBAC deny-by-default (vendor ditolak di semua halaman lain).
- **Settlement & Komisi** (`/admin/settlement`, owner/admin/vendor): pratinjau perhitungan per periode (7/30/90 hari) — gross/retur/komisi/net per vendor; "Hitung & Buat Settlement" (draft, duplikat periode draft lama diganti); "Tandai Dibayar" (paid + paidAt + notifikasi ke vendor + audit); riwayat lengkap; CSV.
- **Integrasi katalog**: produk milik vendor diberi badge "🤝 vendor" di kartu produk (saat flag multiVendor aktif), "Dijual oleh" di halaman produk; checkout menampilkan catatan koordinasi bila pesanan melewati >1 mitra; snapshot `vendorId` pada setiap item pesanan (online & POS).
- Sidebar admin: menu **Manajemen Vendor** + **Settlement & Komisi** (Operasional); placeholder Phase 4 diganti.

### Formula (F-10/F-11, di tests/formula-test.js)
- `komisi = round(gross × tarif% / 100)` ; `net payout = gross − komisi − retur`; pesanan dibatalkan dihitung sebagai retur.

### Fixed (temuan pengujian)
- Produk baru vendor tersimpan dengan nama toko (field `vendor` tertimpa di push) → kini nama vendor benar.
- Vendor diaktifkan kembali tidak mengembalikan produk yang dinonaktifkan saat penangguhan → kinya flag otomatis.

### Verified
- 15+ skenario browser baru (V1…V14: pengajuan mitra → verifikasi → aktivasi; suspend → produk hilang → aktif → kembali; settlement hitung/bayar; portal vendor; RBAC; snapshot vendorId; catatan multi-mitra checkout). **31 test formula PASS** (6 baru). Sweep 22 rute owner + 8 rute vendor — nol error console.

## [0.5.0-alpha.1] — 2026-12-30 (Phase 4 lanjutan + brand developer)

### Added — Langganan Belanja (§17)
- **Paket langganan** (harian/mingguan/bulanan) tampil di beranda & halaman **Langganan** (`#/langganan`): berlangganan, **jeda/lajut/batalkan** sendiri, **Pesan Sekarang** dari paket (order `source: subscription`, stok divalidasi & dipotong, jadwal berikutnya dihitung ulang)
- **Admin → Langganan Belanja** (owner/admin): CRUD paket (centang produk + qty, harga — validasi stok), aktif/nonaktif, daftar pelanggan berlangganan + jeda/lanjut/batal
- Formula: diskon paket = max(0, list harga efektif komponen − harga paket)

### Added — Loyalti: Tukar Poin (F-12)
- Halaman Langganan: **tukar poin → kupon flat** (20→Rp10rb, 50→Rp25rb, 100→Rp60rb), kupon flat (`type:'flat'`) didukung penuh di keranjang/checkout — ditolak bila poin kurang

### Added — Payment Gateway Adapter (§12, jujur)
- Panel di **Integrasi & Payment Gateway**: pilih penyedia (Midtrans/Xendit/DOKU/manual), merchant ID, **petunjuk** server key (nilai asli TIDAK disimpan), status "TERKONFIGURASI (mode draft)" — integrasi nyata menunggu akun penyedia + domain publik + webhook terverifikasi

### Added — Brand developer Aplikasiku.ND (identitas pengembang, §3)
- Kredit "Dikembangkan oleh **Aplikasiku.ND** — aplikasikund.com" di: footer storefront, sidebar admin, halaman masuk & daftar, invoice cetak (+ ND-SDF/MPU-AND, versi & status)
- `cfg.DEVELOPER` terpisah dari branding merek — tidak berubah saat rebrand

### Fixed
- Harga paket seed tidak masuk akal (di atas total komponen) → dikoreksi jadi diskon nyata
- Form paket admin hanya menampilkan 40 produk pertama → kini semua (65)

### Verified
- 15 skenario baru PASS (L1…L15: paket di beranda, berlangganan UI, pesan paket (order+diskon 2.500, jadwal +7 hari, stok terpotong), jeda→lanjut→batal, admin paket CRUD + pelanggan, redeem ditolak/lulus + kupon flat dipakai di keranjang, gateway simpan, sweep 16 rute owner + storefront nol error). **36 test formula PASS** (+5).

## [0.6.0-alpha.1] — 2026-12-30 (Pembayaran QRIS & transfer + UI bersih)

### Changed — permintaan Owner
- **Kredit developer & teks versi/framework disembunyikan dari seluruh UI** (sidebar admin, footer toko, halaman masuk/daftar, invoice) — identitas `cfg.DEVELOPER` tetap tersimpan di kode & repo docs untuk publikasi GitHub, hanya tidak lagi ditampilkan di aplikasi

### Added — Pembayaran QRIS & transfer bank berfungsi (§12, penyelesaian Phase 4)
- **Generator kode QR mandiri** (`core/qr.js`, ISO/IEC 18004: byte mode, ECC L, v1–6, mask 0) — **terverifikasi ganda**: matriks identik dengan pustaka referensi python-qrcode + decode-back OpenCV 6/6 PASS (`tests/qr-test.js` + `tests/qr-verify.py`)
- **Payload QRIS EMV** (TLV + CRC16-CCITT): merchant, kota, jumlah, ID transaksi = nomor pesanan; CRC terverifikasi
- **Checkout**: metode baru "📱 QRIS — scan & bayar" + transfer bank (rekening CRUD)
- **Pelacakan pesanan**: panel pembayaran (QRIS: modal kode QR dirender di canvas — ter-decode kembali via OpenCV dari aplikasi; transfer: daftar rekening) + tombol **"✅ Saya Sudah Bayar"** dengan unggah bukti (PNG/JPG/WebP ≤300KB) & catatan → status pembayaran `menunggu_verifikasi`
- **Admin Pesanan**: badge "💸 Perlu Verifikasi", bukti tampil di detail modal, tombol **"✓ Verifikasi Pembayaran"** → pesanan `dibayar` + audit lengkap (payment_confirm_customer → payment_verify)
- Akun merchant nyata (Midtrans/Xendit/QRIS NMID): tetap jujur — perlu KYC badan usaha oleh Owner; adapter konfigurasi gateway tersedia di menu Integrasi

### Verified
- Alur penuh teruji nyata: checkout QRIS → QR canvas decode-balik OK (payload+CRC benar) → konfirmasi pelanggan + bukti → notifikasi admin → verifikasi admin → `dibayar`; jalur transfer (rekening + konfirmasi tanpa bukti) ✓; sweep 12+16+4+3 rute nol error; dev credit tidak tampil di UI

## [0.6.1-alpha.1] — 2026-12-30 (QRIS manual + bukti via WhatsApp)

### Added — permintaan Owner
- **QRIS statis milik toko (manual)**: Owner tinggal **mengunggah gambar QRIS** dari m-banking/e-wallet toko (Pengaturan → Bisnis → "QRIS STATIS", PNG/JPG/WebP ≤300KB). Gambar inilah yang ditampilkan kepada pelanggan pada modal pembayaran — dana masuk langsung ke rekening merchant Owner. Tanpa gambar → fallback otomatis ke kode QR QRIS yang dibuat aplikasi (jumlah tertanam; decode-balik tetap terverifikasi). Hapus gambar → kembali ke QR otomatis.
- **Kirim bukti pembayaran via WhatsApp**: tombol/link "💬 Kirim Bukti via WA" di (1) panel pembayaran halaman pelacakan, (2) modal kode QRIS, dan (3) modal konfirmasi — membuka chat WA toko dengan pesan terisi otomatis (nomor pesanan, total, metode); pelanggan tinggal melampirkan screenshot bukti di chat. Catatan "Bisa keduanya": tandai di aplikasi + kirim bukti WA.

### Verified
- Unggah → tersimpan + audit `qris_image_upload`; modal QRIS pelanggan menampilkan gambar statis (bukan canvas); tautan WA benar (wa.me/6281234567890?text=… berisi no. pesanan, total, metode, instruksi lampirkan); hapus gambar → fallback canvas QR decode-balik valid (QRIS EMV, total belanja+ongkir); sweep 17 rute nol error.

## [0.6.2-alpha.1] — 2026-12-30 (hotfix tampilan: menu usang & kredit developer)

### Fixed — laporan Owner
- **Menu "Segera (Roadmap) — Payment Gateway Phase 4" dihapus dari sidebar** — pembayaran QRIS/transfer sudah berfungsi penuh sejak v0.6.0 sehingga placeholder usang. Sidebar kini 16 menu yang semuanya nyata.
- **Kredit developer "Dikembangkan oleh Aplikasiku.ND" dipulihkan** di sidebar admin & footer toko — sesuai permintaan sematan brand developer, HANYA teks teknis (versi/DRAFT/ND-SDF/MPU-AND) yang tetap disembunyikan.
- Catatan usang dibersihkan: flag multiVendor kini menjelaskan fitur yang sudah aktif (bukan "tahap desain"); notes roadmap Phase 3–4 di Promosi/Laporan/Inventori diganti penyebutan netral.

### Verified
- Sidebar: 16 menu nyata, tanpa placeholder; kredit dev muncul; teks teknis tidak tampil. Footer toko: kredit dev muncul, teks teknis tidak. Sweep 16 rute admin + 8 storefront — nol error console.
