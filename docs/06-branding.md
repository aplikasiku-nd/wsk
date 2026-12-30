# Dynamic Branding & White Label — Panduan Rebrand

**Prinsip (master prompt §3):** nama "Warung Sayur Kita" hanyalah *seed identitas*, **bukan bagian dari logika inti**. Tidak ada satu pun nama toko yang di-hardcode pada kode aplikasi — semua dibaca dari `settings` (localStorage, kelak dari tabel `app_settings` Supabase).

## Cara Mengganti Identitas (tanpa menyentuh kode)

1. Login sebagai **Owner** → **Pengaturan → 🎨 Branding**
2. Ubah: nama aplikasi, nama toko, nama perusahaan, tagline, logo (emoji), 3 warna (utama/sekunder/aksen), nomor WA, email, alamat, website, prefix invoice
3. **Live preview** di sisi kanan memperlihatkan kartu produk & hero dengan identitas baru secara real-time
4. Klik **💾 Simpan Branding** → seluruh aplikasi berubah: header, sidebar admin, footer, invoice cetak, SEO title, warna tombol, badge, dan chart
5. Tombol **↺ Reset ke identitas awal** mengembalikan seed "Warung Sayur Kita"

## Yang DIJAMIN tetap utuh setelah rebrand (§3 master prompt)

- Data pelanggan, produk, transaksi, dan histori pesanan
- Hak akses (RBAC) dan sesi pengguna
- Konfigurasi bisnis (feature flags, kebijakan ongkir, kupon)
- Poin loyalti dan audit trail

## Mekanisme teknis

| Elemen | Implementasi |
|---|---|
| Warna | CSS custom properties `--brand/--secondary/--accent` di `:root` — diubah via `App.brands.apply()` |
| Turunan warna | Dihitung otomatis dari warna utama (tint/shade) — tombol hover, badge, hero gradient ikut |
| Nama & tagline | Slot `data-brand="name"/"tagline"` + render ulang chrome |
| Title & SEO | `document.title = appName + tagline` |
| Logo | Emoji dari settings (kelak: URL gambar di Supabase Storage) |
| Invoice | `settings.storeName/companyName/address` pada print invoice |
| PWA | `manifest.name` — perlu regenerasi file saat rebrand produksi |

**Terminologi identitas yang dipisah (§3):**
- *Identitas teknis aplikasi*: kode stabil `AND-MKT-001`, versi, struktur modul — tidak pernah berubah saat rebrand
- *Identitas pengembang*: Aplikasiku.ND
- *Identitas organisasi*: `companyName` (badan usaha)
- *Identitas merek*: `appName/storeName/tagline/logo/warna` — milik pemilik merek, bisa berganti kapan saja

Simulasi rebrand yang sudah **terverifikasi** pada build ini: `Warung Sayur Kita → Toko Buah Segar` (logo 🍇, tagline baru, warna utama #9C27B0) — data 65 produk, 23 pesanan, 6 pelanggan tetap utuh (bukti di `docs/14-test-report.md` T-14).
