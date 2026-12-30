# Database Design (DRAFT) — Supabase / PostgreSQL

Skema lengkap DDL: `database/schema.sql` • seed: `database/seed.sql` • RLS: `database/rls.sql`. Konvensi: schema `and_mkt` (terpisah dari aplikasi lain di ekosistem), `uuid` PK, `timestamptz`, `created_at/updated_at`, `app_id` untuk isolasi aplikasi, `tenant_id` untuk multi-tenant masa depan.

## ERD ringkas (kardinalitas)

```
organizations 1─n tenants 1─n stores 1─n warehouses
tenants 1─n users n─n roles(role_memberships) → permissions
stores 1─n categories 1─n products 1─n product_batches
products 1─n product_variants / product_prices / inventory
inventory 1─n inventory_reservations / stock_movements
customers 1─n addresses 1─n carts 1─n cart_items
customers 1─n orders 1─n order_items
orders 1─n order_status_history / payments 1─n payment_events / refunds / shipments
orders n─1 delivery_zones; promotions 1─n coupons
orders 1─n vendor_settlements (multi-vendor, fase 4)
semua tabel → audit_logs (trigger)
```

## Data dictionary inti (kolom penting)

**products** — `id uuid PK`, `app_id`, `tenant_id`, `store_id`, `sku text unique`, `barcode`, `name`, `category_id fk`, `description`, `image_url`, `unit text`, `step int`, `weight_gram int`, `cost_price numeric(14,2)`, `price numeric(14,2)`, `promo_price`, `is_flash bool`, `grade char(1)`, `harvest_date date`, `expiry_date date`, `active bool`, `sold int`. *Catatan: cost_price TIDAK boleh tampil ke pelanggan (RLS mencegah select oleh role customer).*

**inventory** — `product_id fk`, `warehouse_id fk`, `on_hand int, reserved int, damaged int, check(min)` — *invariant: `on_hand ≥ reserved ≥ 0` dijaga oleh RPC `reserve_stock()` (row lock + `FOR UPDATE`).*

**orders** — `id`, `order_no unique`, `customer_id fk`, `status text CHECK (state machine)`, `payment_status`, `delivery_status` (dipisah), `subtotal/discount_total/delivery_fee/service_fee/total numeric`, `coupon_code`, `snapshot jsonb` (harga & item saat pesan), `delivery_method/slot`, `payment_method`, `created_at`.

**order_items** — `order_id fk`, `product_id`, `qty`, `unit_price numeric` (*snapshot*), `cost_price numeric` (*snapshot untuk COGS*), `note text`.

**stock_movements** — `product_id`, `warehouse_id`, `delta int`, `type in('in','out','adjust','order','return','transfer','opname')`, `ref text`, `by_user_id`, `at`. *Sumber kebenaran histori stok.*

**audit_logs** — `by_user_id`, `action text`, `detail jsonb`, `at` — diisi trigger pada tabel sensitif.

**app_settings** — `app_id`, `scope text ('branding'|'biz'|'payments'|'delivery')`, `key`, `value jsonb`, `version int`, `updated_by` — * Dynamic branding & feature flags tingkat database.*

## Invariant & transaction boundary (RPC)

| RPC | Atomicitas |
|---|---|
| `create_order(cart, customer, opts)` | validasi stok → reservasi → insert order+items → kurangi stok → movement → notifikasi — **satu transaksi**; gagal = rollback penuh |
| `reserve_stock(items)` | `SELECT … FOR UPDATE` per produk; tolak jika `on_hand − reserved < qty` (anti-overselling/anti-stok-negatif) |
| `transition_order(order_no, to)` | cek state machine di DB ( tabel `order_transitions`), tulis `order_status_history`, retur stok jika `dibatalkan` |
| `apply_coupon(code, subtotal)` | kunci baris kupon, cek `min_buy`, hitung diskon server-side |

Indeks: `products(store_id, category_id, active)`, `orders(customer_id, created_at desc)`, `orders(status, created_at)`, `stock_movements(product_id, at desc)`, `coupons(code unique)`.
