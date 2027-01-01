# Database DRAFT — AND-MKT-001

Status: **DRAFT — belum dieksekusi pada production** (REQUIRES CONFIGURATION: proyek Supabase dev/staging).

## File

| File | Isi |
|---|---|
| **`all-in-one.sql`** ⭐ | **Paling gampang: gabungan schema + RLS + seed dalam satu file, urutan sudah benar — tempel sekali di SQL Editor lalu Run** |
| `schema.sql` | DDL lengkap: 39 tabel + index + constraint + trigger + kerangka RPC `create_order` atomik + tabel state machine `order_transitions` — **idempoten** (aman dijalankan ulang) |
| `rls.sql` | RLS deny-by-default: katalog publik (tanpa `cost_price`), customer hanya data miliknya, admin per matrix role, vendor isolation, pola tenant isolation — **idempoten** |
| `seed.sql` | Data sintetis (tenant, branding JSON, kupon, kategori) — hanya dev/staging, **idempoten** (tidak menduplikasi saat diulang) |
| `sync-upgrade.sql` | Sinkronisasi snapshot multi-perangkat (v0.8.0): schema + tabel `and_mkt.app_snapshots` + RPC `and_mkt_sync_save/load/info` — mandiri & idempoten (jalan di database kosong) |
| `cloud-storefront.sql` | **SATU FILE untuk semua kebutuhan cloud** (v0.11.0) — snapshot multi-perangkat + antrean pesanan pelanggan + **backup otomatis (30 versi) & pemulihan** + **event realtime Supabase** (publication `supabase_realtime` + grant). Mandiri & idempoten; aman dari database kosong maupun di atas SQL lama (v0.8/v0.9.7/v0.10). **Tervalidasi 27/27 uji fungsional di PostgreSQL asli** |

## Cara menjalankan (Supabase SQL Editor, proyek DEV)

**Cara cepat — satu tempel:**
1. Buka Supabase → **SQL Editor** → *New query*
2. Tempel seluruh isi **`all-in-one.sql`** → klik **Run**
3. Selesai — schema `and_mkt`, RLS, dan data demo siap.

**Cara bertahap (3 file terpisah):**
1. `schema.sql` → Run
2. `rls.sql` → Run
3. `seed.sql` → Run (opsional, data demo)
4. Verifikasi: `select * from and_mkt.v_products_public limit 5;` — pastikan kolom `cost_price` **tidak** ikut.

Semua file idempoten — boleh dijalankan ulang kapan pun tanpa error "already exists".

## Troubleshooting

### `ERROR: 42P01: relation "vendors" does not exist`
Penyebab: policy RLS versi lama merujuk `vendors` / `order_items` / `products` **tanpa prefix schema `and_mkt.`** — PostgreSQL mencarinya di schema `public` (tidak ada). **Sudah diperbaiki** di `rls.sql`/`all-in-one.sql` — jalankan ulang `rls.sql` versi terbaru.
Bila masih muncul, kemungkinan skrip lama tertempel di editor — pastikan memakai `and_mkt.vendors` (bukan `vendors`) di semua policy.

### `syntax error at or near "on"` (CREATE INDEX)
Versi lama menulis `create index if not exists on tabel ...` — saat memakai `IF NOT EXISTS`, **nama index wajib**. Sudah diperbaiki (setiap index kini bernama eksplisit `idx_...`).

### `already exists` saat menjalankan ulang
Skrip versi lama tidak idempoten. Semua file kini memakai `if not exists` / `on conflict do nothing` / guard keberadaan — jalankan versi terbaru sekali lagi untuk "mengejar" yang gagal.

## Invariant penting yang dijaga skema

- `inventory`: `on_hand ≥ reserved ≥ 0` (CHECK)
- `order_items`: snapshot `unit_price` + `cost_price` (COGS stabil)
- `orders.status` hanya lewat daftar CHECK + transisi divalidasi tabel `order_transitions`
- `order_no` unik; `coupons.code` unik; `products.sku` unik
- `payments.idempotency_key` unik (anti-transaksi ganda webhook)

## Keterbatasan DRAFT yang harus dituntaskan sebelum produksi

- RPC `create_order` masih kerangka (validasi harga/lock/insert) — implementasi penuh di fase Supabase
- Trigger `audit_logs` untuk tabel sensitif belum dipasang (pola di schema bagian akhir)
- Uji isolation lintar-tenant sesudah multi-tenant aktif
- Schema `and_mkt` (di luar `public`) memerlukan GRANT eksplisit di Supabase, mis.
  `grant usage on schema and_mkt to authenticated;` — hanya berikan SELECT `v_products_public` ke `anon`.
