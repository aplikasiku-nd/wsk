# System Architecture — AND-MKT-001

## Arsitektur saat ini (build demo — "Presentation-first, adapter-ready")

```
┌──────────────────────────── Browser ────────────────────────────┐
│  index.html (self-contained: CSS + JS modular digabung build.py) │
│  ├─ core/util.js      helper murni (format, ikon, csv, hash)    │
│  ├─ core/config.js    konstanta + default branding + flags      │
│  ├─ core/db.js        DATA ADAPTER ← (titik ganti ke Supabase)  │
│  │    └─ localStorage (demo)  →  Supabase (produksi)            │
│  ├─ core/seed.js      data sintetis deterministik               │
│  ├─ core/auth.js      sesi + RBAC + audit + notifikasi         │
│  ├─ core/cart.js      kalkulasi total (Formula Registry)         │
│  ├─ core/orders.js    state transition pesanan tervalidasi      │
│  ├─ core/router.js    hash router + guard akses                │
│  ├─ storefront/*      9 view pelanggan                          │
│  └─ admin/*           10 view pengelola (sidebar dashboard)     │
└──────────────────────────────────────────────────────────────────┘
```

**Prinsip**: seluruh logika bisnis berada di modul `core/` yang tidak bergantung UI; view hanya merender state. Adapter data (`db.js`) satu pintu — UI tidak pernah tahu datanya dari localStorage atau Supabase, sehingga migrasi tidak menyentuh 19 modul view.

## Arsitektur target produksi (per master prompt §4)

```
Cloudflare Pages (static: dist/)
        │
        ├── Supabase Auth (email/OTP, JWT)
        ├── PostgreSQL + RLS (schema and_mkt)
        │      ├─ tabel sesuai docs/09-database (organizations…audit_logs)
        │      ├─ RLS: tenant_id + role + app_id pada tiap tabel
        │      └─ RPC atomic: reserve_stock, create_order, apply_coupon
        ├── Supabase Storage (bucket produk publik terbatas, invoice privat)
        ├── Edge Functions (webhook pembayaran, hitung ongkir eksternal)
        └── REST API + API key pihak ketiga sesuai kebutuhan
```

Pemisahan environment: `dev` / `staging` / `prod` via proyek Supabase terpisah + variabel `VITE_SUPABASE_URL/ANON_KEY` pada Cloudflare Pages.

## User flow utama (terverifikasi di test report)

```
PELANGGAN
  Beranda → Katalog (filter/cari/sort) → Detail produk
     → + Keranjang (qty/step) → Keranjang (kupon, catatan)
     → Checkout (data, zona/slot, COD/transfer) → Konfirmasi
     → Sukses (orderNo) → Pelacakan timeline
     → "Sudah diterima" → Selesai (+poin loyalti)

ADMIN
  Login → Dashboard KPI → Pesanan (filter)
     → Detail → transisi status sah → (retur batal = stok kembali)
     → Produk CRUD → Inventori (adj + mutasi)
     → Laporan (periode, terlaris, CSV) → Pengaturan (branding/bisnis)
```

## Matrix modul & pemilik

| Modul | File inti | Fase | Status |
|---|---|---|---|
| Router & guard | core/router.js | 1 | ✅ aktif |
| Auth & RBAC | core/auth.js | 1 | ✅ aktif (5 role) |
| Dynamic branding | storefront/chrome.js + admin/settings.js | 1 | ✅ aktif |
| Konfigurasi bisnis | admin/settings.js | 1 | ✅ aktif (8 flag) |
| Storefront | storefront/*.js | 2 | ✅ aktif |
| Cart & checkout | core/cart.js + storefront/checkout.js | 2 | ✅ aktif |
| Order & tracking | core/orders.js | 2 | ✅ aktif |
| Admin dashboard | admin/*.js | 2 | ✅ aktif |
| Inventori dasar | admin/inventory.js | 2 | ✅ aktif |
| POS | — | 3 | 🚧 desain |
| Multi vendor | — | 4 | 🚧 desain (flag tersedia) |
| Supabase | database/*.sql | 4 | 📄 SQL DRAFT |

## Keputusan teknis (aman & dapat dibalik)

1. **Hash router** — tanpa dependensi; file:// friendly. Dapat diganti history router saat serve http.
2. **Emoji sebagai ikon produk** — tanpa aset biner; ganti ke URL Storage nanti tanpa ubah struktur data (`emoji`→`imageUrl`).
3. **PRNG deterministik untuk seed** — data demo konsisten antar-reset, memudahkan regresi.
4. **CSS variables untuk branding** — rebrand tanpa kompilasi ulang.
5. **Rupiah integer (tanpa desimal)** — sesuai kebiasaan pasar Indonesia; pembulatan `Math.round` di semua titik uang.
