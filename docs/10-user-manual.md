# Panduan Pelanggan — Warung Sayur Kita (demo)

## Mulai belanja
Tanpa perlu login kamu sudah bisa melihat katalog dan memesan. Masuk (`#/masuk`) bila ingin riwayat pesanan, wishlist permanen, dan poin loyalti.

**Daftar akun gratis TANPA email** (`#/daftar`, v0.9.4) — cukup 3 hal: **nama lengkap**, **No. WhatsApp**, dan **kata sandi** (min. 6). Nomor WhatsApp-mu otomatis jadi identitas untuk **Masuk** — satu kolom "Email atau No. WhatsApp" (akun lama/staf tetap bisa via email; nomor boleh format 08…, 62…, atau +62 dengan spasi/strip). Akun demo pelanggan untuk pengembangan: `budi@contoh.id` / `sayur123` (tidak ditampilkan di halaman toko).

## Alur belanja
1. **Cari produk** — ketik di kolom pencarian atas (mis. "sayur", "beras") atau pilih kategori. Kategori bisa tampil dengan **gambar asli** (bila toko mengunggah) atau emoji. (Kategori yang sedang dinonaktifkan toko tidak tampil — beserta produk-produknya.)
2. **Buka produk** — tekan kartu produk untuk detail: harga, stok, satuan, tanggal panen, grade, dan produk serupa.
3. **Masukkan keranjang** — tombol **+ Keranjang**. Di halaman produk atur jumlah lewat stepper (− / +), estimasi harga tampil langsung.
4. **Keranjang** (`#/keranjang`) — ubah jumlah, tulis catatan khusus per item (mis. "pilih yang segar"), hapus item.
5. **Kupon** — masukkan kode, mis. `SEGAR10` (10% maks Rp20rb, min. Rp50rb) atau `ONGKIR0` (gratis ongkir, min. Rp30rb). Diskon langsung terlihat di ringkasan.
5b. **Menu paketan (🎁 Paket Hemat)** — di beranda & bagian atas katalog ada chip paket mis. "🎁 Rp5.000": klik untuk melihat isi paket. Ada tiga macam: *sesuai harga* (semua produk serba 5 ribu / di bawah batas), *pilihan toko* (produk kurasi khusus yang dipilih sendiri oleh toko — harga boleh macam-macam), atau **💝 bayar seikhlasnya** — kamu yang menentukan harganya: tekan tombol **💝 Seikhlasnya** lalu **ketik sendiri harga yang kamu bayar** (boleh lebih/kurang dari harga tertera; 0 = gratis), estimasi totalnya tampil langsung. Di dalam paket kamu tetap bisa memilih kategori; tekan **✖ Keluar paket** untuk kembali ke katalog biasa.
5d. **📍 Alamat tersimpan** — di **Akun Saya** kamu bisa menyimpan beberapa alamat (Rumah, Kantor, dll.): tekan **+ Tambah Alamat** (label + alamat), **⭐ Jadikan Utama**, ✏️ Edit, atau 🗑️ Hapus. Saat checkout, tinggal **pilih dari dropdown** — atau "✍️ Tulis alamat baru…" (centang "Simpan ke daftar alamat" agar masuk daftar). Slot pengiriman yang **penuh** otomatis tampil "— PENUH" dan tidak bisa dipilih.

5c. **🍳 Menu Hari Ini & Resep Masak** — di beranda selalu ada satu **Menu Hari Ini** (bergilir otomatis setiap hari): tonton videonya (klik gambar ▶), lihat **daftar bahan persis seperti di video** lalu tekan **🛒 Beli Semua Bahan yang Tersedia** — semua bahan yang dijual toko langsung masuk keranjang sekali klik. Bahan yang **belum dijual di toko** (mis. terasi, merica, kecap) tampil berlabel kuning **"belum tersedia"** — tidak ikut keranjang, cukup sediakan sendiri; bahan yang stoknya habis otomatis dilewati (ada keterangannya). Ingin masak lain? Gulir ke **🎬 Video Masak Lainnya** (di beranda, halaman Resep Masak, dan bawah tiap detail resep) atau buka menu **🍳 Resep Masak** di footer — semua video resep toko ada di sana, bisa difilter **🎬 Ada video**.
6. **Checkout** — isi nama, nomor HP (WA), alamat; pilih **Diantar kurir** (pilih slot waktu) atau **Ambil di toko**; pilih **COD** (bayar saat tiba) atau **Transfer** (nomor rekening tampil setelah pesanan dibuat). Tekan **Buat Pesanan** lalu konfirmasi.
7. **Sukses** — catat nomor pesanan (format `WSK-YYMMDD-NNN`). Untuk **QRIS**: buka halaman Pelacakan → **📱 Lihat Kode QRIS** → pindai dengan e-wallet/m-banking apa pun (bila toko mengunggah QRIS statisnya, masukkan totalnya sesuai yang tertera), lalu tekan **✅ Saya Sudah Bayar**. Untuk **transfer**: transfer ke rekening yang tertera di halaman pelacakan, lalu tekan tombol yang sama — admin akan memverifikasi dan pesananmu langsung diproses.
8. **Kirim bukti lewat WhatsApp** — setelah bayar (QRIS/transfer), kamu juga bisa menekan **💬 Kirim Bukti via WA**: chat WhatsApp toko terbuka dengan pesan yang sudah terisi (nomor pesanan, total, metode) — tinggal **lampirkan screenshot bukti pembayaran** di chat itu. Bisa keduanya: tekan "Saya Sudah Bayar" di aplikasi *dan* kirim buktinya via WA.
8. **Lacak pesanan** (`#/pesanan`) — timeline 8 tahap: dibuat → diproses → dikemas → dikirim → diterima → selesai. Saat kurir datang, tekan **Pesanan sudah saya terima**. Khusus pesanan **Ambil di Toko**, label menyesuaikan: "Siap Diambil di Toko" → "Sudah Diambil" dengan tombol **Pesanan sudah saya ambil**.
8c. **📨 Notifikasi WhatsApp otomatis**: bila tokonya mengaktifkan notifikasi WA, kamu otomatis menerima pesan WhatsApp setiap kali status pesananmu berubah — pembayaran diterima, sedang diproses, sudah dikemas, sedang diantar (atau *siap diambil* untuk pesanan ambil di toko), selesai, hingga pembatalan. Tidak perlu menanyakan "pesanan saya mana?" lagi.

8b. **Penyesuaian saat pengepakan (⚖ produk segar)** — berat sayur/daging/ikan jarang pas persis: bila toko menimbang ulang, harga item dihitung **proporsional** (lebih sedikit = lebih murah; kelebihan timbangan **tidak ditambahkan** ke tagihanmu) dan total diperbarui (badge "diperbarui ⚖"). Bila suatu item tidak bisa disediakan, muncul panel kuning **"🔁 Penggantian perlu keputusanmu"** di halaman pelacakan: tekan **✅ Setuju Ganti** (item ditukar, total menyesuaikan) atau **✖ Tolak** (item **di-refund**, total otomatis dikurangi). Ongkir & poinmu tidak berubah.
9. **Poin loyalti** — 1 poin per Rp10.000; tampil di halaman Akun Saya.

## Butuh bantuan?
Halaman **Bantuan** (`#/bantuan`): FAQ pengiriman/pembayaran/retur + tombol chat WhatsApp langsung ke toko. Komplain produk segar maksimal 2×24 jam sejak barang diterima.

> Data pada mode demo tersimpan di browser kamu sendiri; tombol "Reset Data Demo" ada di dashboard owner.


## Jadi Mitra (penjual)
Buka halaman **Jadi Mitra** (`#/mitra`) dari footer toko: lihat manfaat & mitra yang sudah bergabung, lalu isi formulir (nama usaha, pemilik, WhatsApp, email, asal produk, deskripsi). Pengajuan berstatus *Menunggu Verifikasi* — admin menghubungi via WhatsApp. Setelah disetujui kamu dapat **portal mitra** (login role Vendor): kelola produk sendiri, pantau pesanan & penjualan, dan lihat settlement/payout periodemu (komisi marketplace transparan per penjualan).
