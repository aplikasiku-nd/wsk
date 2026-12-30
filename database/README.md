# Database DRAFT — AND-MKT-001

Status: **DRAFT — belum dieksekusi pada production** (REQUIRES CONFIGURATION: proyek Supabase dev/staging).

## File

| File | Isi |
|---|---|
| `schema.sql` | DDL lengkap: 24 tabel + index + constraint + trigger + kerangka RPC `create_order` atomik + tabel state machine `order_transitions` |
| `seed.sql` | Data sintetis (tenant, branding JSON, kupon, kategori) — hanya dev/staging |
| `rls.sql` | RLS deny-by-default: katalog publik (tanpa `cost_price`), customer hanya data miliknya, admin per matrix role, vendor isolation, pola tenant isolation |

## Urutan eksekusi (Supabase SQL Editor, proyek DEV)

1. `schema.sql` (buat schema `and_mkt` + tabel)
2. `rls.sql` (aktifkan RLS + policy)
3. `seed.sql` (data demo)
4. Verifikasi: `select * from and_mkt.v_products_public limit 5;` sebagai anon — pastikan `cost_price` tidak ikut.

## Invariant penting yang dijaga skema

- `inventory`: `on_hand ≥ reserved ≥ 0` (CHECK)
- `order_items`: snapshot `unit_price` + `cost_price` (COGS stabil)
- `orders.status` hanya lewat daftar CHECK + transisi divalidasi tabel `order_transitions`
- `order_no` unik; `coupons.code` unik; `products.sku` unik
- `payments.idempotency_key` unik (anti-transaksi ganda webhook)

## Keterbatasan DRAFT yang harus dituntaskan sebelum produksi

- RPC `create_order` masih kerangka (validasi harga/lock/insert) — implementasi penuh di fase Supabase
- Trigger `audit_logs` untuk tabel sensitif belum dipasang (pola di schema baris akhir)
- Uji isolation lintar-tenant sesudah multi-tenant aktif
