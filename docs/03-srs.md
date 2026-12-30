# Software Requirement Specification (DRAFT) — AND-MKT-001

## 1. Functional requirements (implementasi saat ini)

### Storefront
| ID | Kebutuhan | Status |
|---|---|---|
| FR-01 | Beranda: hero promo, 8 kategori, flash sale, terlaris, produk baru | ✅ |
| FR-02 | Katalog: cari, filter kategori, 6 sort | ✅ |
| FR-03 | Detail produk: harga/promo, stok, satuan, grade, panen, kedaluwarsa, serupa | ✅ |
| FR-04 | Keranjang: qty, catatan, hapus, kupon, estimasi ongkir | ✅ |
| FR-05 | Checkout: validasi input, kirim/pickup, slot, COD/transfer, ringkasan, konfirmasi | ✅ |
| FR-06 | Pesanan: nomor unik, pelacakan timeline, konfirmasi terima, histori | ✅ |
| FR-07 | Wishlist, notifikasi, bantuan/FAQ, halaman sukses | ✅ |
| FR-08 | Masuk/daftar/profil + guest checkout (flag) | ✅ |
| FR-09 | WhatsApp: tanya produk, konfirmasi pesanan, bantuan | ✅ |

### Admin
| ID | Kebutuhan | Status |
|---|---|---|
| FR-20 | Dashboard KPI + grafik 7 hari + perlu perhatian | ✅ |
| FR-21 | Pesanan: filter/cari/pagination/detail/transisi sah/batal(retur)/invoice/CSV | ✅ |
| FR-22 | Produk CRUD + aktif/nonaktif + CSV | ✅ |
| FR-23 | Inventori: stok masuk/keluar beralasan, mutasi, peringatan, CSV | ✅ |
| FR-24 | Pelanggan: segmen, belanja, poin, CSV | ✅ |
| FR-25 | Promosi: kupon percent/shipping + flag | ✅ |
| FR-26 | Laporan periode + terlaris + CSV/cetak | ✅ |
| FR-27 | Branding settings + live preview + reset | ✅ |
| FR-28 | Bisnis config: 8 flag + kebijakan ongkir/order | ✅ |
| FR-29 | Backup/restore JSON + reset demo | ✅ |
| FR-30 | Audit log | ✅ |

## 2. Non-functional requirements

| ID | Kebutuhan | Target | Status |
|---|---|---|---|
| NFR-01 | Bahasa Indonesia & IDR | seluruh UI | ✅ |
| NFR-02 | Mobile-first + responsive + bottom nav | 360px+ | ✅ |
| NFR-03 | PWA: manifest + SW + offline fallback | installable saat serve http | ✅ file / NT uji perangkat |
| NFR-04 | Performa render halaman | <1s @ 65 produk | ✅ (mode demo) |
| NFR-05 | Keamanan RBAC/audit/anti-overselling | lihat 12-security | ✅/⚠️ |
| NFR-06 | Aksesibilitas: label, aria, kontras | dasar | ✅ |
| NFR-07 | Dark mode admin | opsional | ✅ |
| NFR-08 | Modular & maintainable | 28 modul JS terpisah | ✅ |
| NFR-09 | Rebrandable tanpa ubah kode | 16 elemen | ✅ T-14 |

## 3. Constraint & asumsi
- Standar Aplikasiku.ND (ND-SDF v1.0.0, MPU-AND v1.0.0), Quality Gate AND-GOV-007
- Fase DRAFT: localStorage per-browser (demo), auth kelas demo — keduanya batasan terdokumentasi
- Angka dashboard/laporan wajib dari transaksi nyata (bukan dummy) — dipenuhi

## 4. Traceability
Setiap FR terpetakan ke test ID di `docs/14-test-report.md` (T-01…T-33) dan ke modul di `docs/04-architecture.md`.
