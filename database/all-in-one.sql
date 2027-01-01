-- ============================================================
-- AND-MKT-001 — ALL-IN-ONE (schema + RLS + seed) — Supabase SQL Editor
-- Cukup tempel seluruh file ini SEKALI lalu klik Run — urutan sudah benar:
--   1) SCHEMA  (schema and_mkt + tabel + index + trigger + RPC + sinkronisasi)
--   2) RLS     (aktifkan RLS + policy — semua rujukan berprefix and_mkt.)
--   3) SEED    (data demo: tenant, toko, branding, kupon, kategori)
-- Idempoten: aman dijalankan ulang bila sebagian gagal.
-- ============================================================

-- ============================================================
-- BAGIAN 1/3 — SCHEMA
-- ============================================================
-- Status: DRAFT — belum dieksekusi pada production (REQUIRES CONFIGURATION)
-- Idempoten: aman dijalankan berulang (IF NOT EXISTS + ON CONFLICT).
-- Konvensi: schema and_mkt, UUID, timestamptz, app_id, tenant_id,
--           created_at/updated_at, RLS aktif (lihat rls.sql)
create schema if not exists and_mkt;

-- ---------- identitas & organisasi ----------
create table if not exists and_mkt.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists and_mkt.tenants (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references and_mkt.organizations(id),
  name text not null,
  created_at timestamptz default now()
);

create table if not exists and_mkt.app_registry (
  app_code text primary key,             -- 'AND-MKT-001' (stabil saat rebrand)
  engine text not null default 'AND Marketplace Engine',
  version text not null default '0.1.0-alpha.1',
  status text not null default 'DRAFT'
);

create table if not exists and_mkt.app_settings (
  id uuid primary key default gen_random_uuid(),
  app_code text references and_mkt.app_registry(app_code),
  tenant_id uuid references and_mkt.tenants(id),
  scope text not null check (scope in ('branding','biz','payments','delivery','notifications')),
  key text not null,
  value jsonb not null,
  version int not null default 1,
  updated_by uuid,
  updated_at timestamptz default now(),
  unique (tenant_id, scope, key)
);

-- ---------- pengguna & akses ----------
create table if not exists and_mkt.users (
  id uuid primary key default gen_random_uuid(),   -- = auth.users.id saat Supabase Auth
  tenant_id uuid references and_mkt.tenants(id),
  email text unique not null,
  phone text,
  name text not null,
  active boolean not null default true,
  created_at timestamptz default now()
);

create table if not exists and_mkt.roles (
  code text primary key,                  -- owner/admin/kasir/gudang/customer
  label text not null
);

create table if not exists and_mkt.role_memberships (
  user_id uuid references and_mkt.users(id),
  role_code text references and_mkt.roles(code),
  tenant_id uuid references and_mkt.tenants(id),
  store_id uuid,                          -- cakupan toko (opsional)
  primary key (user_id, role_code)
);

-- ---------- toko, gudang, vendor, supplier ----------
create table if not exists and_mkt.stores (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references and_mkt.tenants(id),
  name text not null,
  address text,
  whatsapp text, email text,
  active boolean default true,
  created_at timestamptz default now()
);

create table if not exists and_mkt.warehouses (
  id uuid primary key default gen_random_uuid(),
  store_id uuid references and_mkt.stores(id),
  name text not null,
  is_default boolean default false
);

create table if not exists and_mkt.vendors (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references and_mkt.tenants(id),
  owner_user_id uuid references and_mkt.users(id),
  store_name text not null,
  status text not null default 'pending' check (status in ('pending','verified','active','suspended')),
  commission_rate numeric(5,2) default 0,      -- % (formula disetujui Owner)
  created_at timestamptz default now()
);

create table if not exists and_mkt.suppliers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references and_mkt.tenants(id),
  name text not null, contact text, phone text,
  is_farmer boolean default false,             -- mitra petani/UMKM
  performance_score numeric(4,2)
);

-- ---------- katalog ----------
create table if not exists and_mkt.categories (
  id uuid primary key default gen_random_uuid(),
  store_id uuid references and_mkt.stores(id),
  parent_id uuid references and_mkt.categories(id),   -- subkategori
  name text not null, slug text not null, emoji text,
  sort int default 0
);

create table if not exists and_mkt.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid references and_mkt.stores(id),
  vendor_id uuid references and_mkt.vendors(id),       -- null = milik toko sendiri
  sku text not null unique,
  barcode text,
  name text not null,
  category_id uuid references and_mkt.categories(id),
  description text,
  image_url text,
  unit text not null,                       -- kg/ikat/buah/liter/...
  step int not null default 1,             -- kelipatan pesan
  weight_gram int default 0,
  cost_price numeric(14,2) not null,        -- RAHASIA: tidak boleh dibaca customer (RLS)
  price numeric(14,2) not null,
  promo_price numeric(14,2),
  is_flash boolean default false,
  grade char(1) default 'A',
  harvest_date date,
  expiry_date date,
  active boolean not null default true,
  sold int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists idx_products_store_cat_active on and_mkt.products (store_id, category_id) where active;
create index if not exists idx_products_name on and_mkt.products (name);

create table if not exists and_mkt.product_batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references and_mkt.products(id),
  batch_no text, received_at timestamptz,
  harvest_date date, expiry_date date,
  qty_in int not null, qty_remaining int not null,
  check (qty_remaining >= 0)
);

-- ---------- inventori ----------
create table if not exists and_mkt.inventory (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references and_mkt.products(id),
  warehouse_id uuid references and_mkt.warehouses(id),
  on_hand int not null default 0,
  reserved int not null default 0,
  damaged int not null default 0,
  min_stock int not null default 0,
  check (on_hand >= 0 and reserved >= 0 and reserved <= on_hand),
  unique (product_id, warehouse_id)
);

create table if not exists and_mkt.inventory_reservations (
  id uuid primary key default gen_random_uuid(),
  inventory_id uuid references and_mkt.inventory(id),
  order_id uuid,                            -- FK ditambah setelah orders
  qty int not null check (qty > 0),
  expires_at timestamptz,                  -- keranjang kedaluwarsa
  created_at timestamptz default now()
);

create table if not exists and_mkt.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references and_mkt.products(id),
  warehouse_id uuid references and_mkt.warehouses(id),
  delta int not null,                       -- + masuk, - keluar
  movement_type text not null check (movement_type in
    ('in','out','adjust','order','return','transfer','opname','damage')),
  ref text,                                 -- no. pesanan / PO / opname
  note text,
  by_user_id uuid references and_mkt.users(id),
  at timestamptz default now()
);
create index if not exists idx_movements_product_at on and_mkt.stock_movements (product_id, at desc);

-- ---------- pelanggan & keranjang ----------
create table if not exists and_mkt.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references and_mkt.users(id),          -- null = tamu
  tenant_id uuid references and_mkt.tenants(id),
  name text not null, phone text not null,
  email text,
  points int not null default 0,
  created_at timestamptz default now(),
  unique (tenant_id, phone)
);

create table if not exists and_mkt.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references and_mkt.customers(id) on delete cascade,
  label text, address text not null,
  lat numeric(10,7), lng numeric(10,7),
  is_default boolean default false
);

create table if not exists and_mkt.carts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references and_mkt.customers(id),
  session_key text,                          -- tamu
  coupon_code text,
  updated_at timestamptz default now()
);

create table if not exists and_mkt.cart_items (
  cart_id uuid references and_mkt.carts(id) on delete cascade,
  product_id uuid references and_mkt.products(id),
  qty int not null check (qty > 0),
  note text,
  primary key (cart_id, product_id)
);

-- ---------- pesanan ----------
create table if not exists and_mkt.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique,             -- PREFIX-YYMMDD-NNN
  customer_id uuid references and_mkt.customers(id),
  status text not null default 'menunggu_pembayaran'
    check (status in ('menunggu_pembayaran','menunggu_konfirmasi','dibayar','diproses',
                      'dikemas','dikirim','diterima','selesai','dibatalkan')),
  payment_status text not null default 'menunggu' check (payment_status in ('menunggu','diterima','refund')),
  delivery_status text,
  delivery_method text not null check (delivery_method in ('kirim','pickup')),
  delivery_slot text, delivery_fee numeric(14,2) default 0,
  subtotal numeric(14,2) not null,
  discount_total numeric(14,2) default 0,
  coupon_code text,
  service_fee numeric(14,2) default 0,
  total numeric(14,2) not null,
  note text, address_snapshot jsonb,
  created_at timestamptz default now()
);
create index if not exists idx_orders_customer_created on and_mkt.orders (customer_id, created_at desc);
create index if not exists idx_orders_status_created on and_mkt.orders (status, created_at);

create table if not exists and_mkt.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references and_mkt.orders(id) on delete cascade,
  product_id uuid references and_mkt.products(id),
  qty int not null check (qty > 0),
  unit_price numeric(14,2) not null,          -- SNAPSHOT
  cost_price numeric(14,2) not null,          -- SNAPSHOT utk COGS
  subtotal numeric(14,2) not null,
  note text
);

create table if not exists and_mkt.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references and_mkt.orders(id) on delete cascade,
  status text not null,
  note text,
  by_user_id uuid references and_mkt.users(id),
  at timestamptz default now()
);

-- state machine tervalidasi (transisi sah)
create table if not exists and_mkt.order_transitions (
  from_status text, to_status text, primary key (from_status, to_status)
);
insert into and_mkt.order_transitions values
  ('menunggu_pembayaran','dibayar'), ('menunggu_pembayaran','dibatalkan'),
  ('menunggu_konfirmasi','diproses'), ('menunggu_konfirmasi','dibatalkan'),
  ('dibayar','diproses'),
  ('diproses','dikemas'),
  ('dikemas','dikirim'),
  ('dikirim','diterima'),
  ('diterima','selesai')
on conflict (from_status, to_status) do nothing;

-- ---------- pembayaran & pengiriman ----------
create table if not exists and_mkt.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references and_mkt.orders(id),
  method text not null check (method in ('cod','transfer','qris','va','gateway','tempo')),
  amount numeric(14,2) not null,
  status text not null default 'menunggu',
  proof_url text,                            -- bukti transfer (bucket privat)
  idempotency_key text unique,
  created_at timestamptz default now()
);

create table if not exists and_mkt.payment_events (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid references and_mkt.payments(id),
  event_type text, payload jsonb,
  signature_valid boolean,                   -- webhook terautentikasi
  received_at timestamptz default now()
);

create table if not exists and_mkt.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  store_id uuid references and_mkt.stores(id),
  name text, radius_km numeric(6,2),
  flat_fee numeric(14,2), per_km_fee numeric(14,2),
  min_order numeric(14,2), free_ongkir_min numeric(14,2)
);

create table if not exists and_mkt.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references and_mkt.orders(id),
  courier_name text, slot text,
  status text, proof_photo_url text,
  created_at timestamptz default now()
);

-- ---------- promosi & engagement ----------
create table if not exists and_mkt.promotions (
  id uuid primary key default gen_random_uuid(),
  name text, type text, value numeric, max_discount numeric,
  min_buy numeric, period_start timestamptz, period_end timestamptz,
  active boolean default true
);

create table if not exists and_mkt.coupons (
  code text primary key,
  promotion_id uuid references and_mkt.promotions(id),
  used_count int default 0,
  max_use int,                               -- batas penggunaan
  active boolean default true
);

create table if not exists and_mkt.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references and_mkt.products(id),
  customer_id uuid references and_mkt.customers(id),
  rating int check (rating between 1 and 5), comment text,
  at timestamptz default now()
);

create table if not exists and_mkt.loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references and_mkt.customers(id),
  delta int not null, ref text, at timestamptz default now()
);

create table if not exists and_mkt.notifications (
  id uuid primary key default gen_random_uuid(),
  for_user_id uuid, for_role text,
  title text not null, body text, ico text,
  read boolean default false, at timestamptz default now()
);

-- ---------- keuangan & audit ----------
create table if not exists and_mkt.financial_transactions (
  id uuid primary key default gen_random_uuid(),
  kind text not null,                        -- revenue/cogs/fee/refund/commission/settlement
  order_id uuid references and_mkt.orders(id),
  amount numeric(14,2) not null,
  at timestamptz default now()
);

create table if not exists and_mkt.vendor_settlements (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid references and_mkt.vendors(id),
  period_start date, period_end date,
  gross numeric(14,2), commission numeric(14,2), refund numeric(14,2),
  payout numeric(14,2), status text
);

create table if not exists and_mkt.audit_logs (
  id uuid primary key default gen_random_uuid(),
  by_user_id uuid references and_mkt.users(id),
  action text not null, detail jsonb,
  at timestamptz default now()
);
create index if not exists idx_audit_logs_at on and_mkt.audit_logs (at desc);

-- ---------- trigger audit & updated_at ----------
create or replace function and_mkt.touch_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists trg_products_touch on and_mkt.products;
create trigger trg_products_touch before update on and_mkt.products
  for each row execute function and_mkt.touch_updated_at();

-- RPC inti: create_order (transaksi atomik) — DRAFT kerangka
create or replace function and_mkt.create_order(
  p_customer_id uuid, p_items jsonb, p_delivery jsonb, p_payment text
) returns text
language plpgsql security definer set search_path = and_mkt as $$
declare v_order_no text; v_subtotal numeric(14,2) := 0; v_fee numeric(14,2); v_total numeric(14,2);
begin
  -- 1) validasi & hitung harga dari master (BUKAN dari klien) + lock stok
  -- 2) kurangi inventory + tulis stock_movements
  -- 3) insert orders + order_items (snapshot harga) + history
  -- 4) return order_no
  -- Detail implementasi pada fase Supabase; invariant: on_hand-reserved >= qty
  return v_order_no;
end $$;

-- ---------- langganan belanja (§17, v0.5.0) ----------
create table if not exists and_mkt.packages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  emoji text,
  frequency text not null check (frequency in ('harian','mingguan','bulanan')),
  price numeric(14,2) not null,
  description text,
  items jsonb not null,          -- [{productId, qty}]
  active boolean default true,
  created_at timestamptz default now()
);

create table if not exists and_mkt.subscriptions (
  id uuid primary key default gen_random_uuid(),
  package_id uuid references and_mkt.packages(id),
  customer_id uuid references and_mkt.customers(id),
  status text not null default 'aktif' check (status in ('aktif','jeda','batal')),
  address_snapshot text, note text,
  started_at timestamptz default now(),
  next_delivery_at timestamptz,    -- dihitung dari frequency
  cancelled_at timestamptz,
  orders_created int default 0
);
create index if not exists idx_subs_customer_status on and_mkt.subscriptions (customer_id, status);

-- payment gateway adapter (§12): hanya petunjuk, kunci rahasia di server
-- konfigurasi disimpan di app_settings scope='payments'

-- ---------- sinkronisasi cloud multi-perangkat (v0.8.0) ----------
-- Snapshot seluruh data toko (produk, pesanan, pelanggan, pengaturan, gambar)
-- disimpan sebagai SATU baris JSON per "kode sinkronisasi toko".
-- Tabel di schema and_mkt dengan RLS aktif TANPA policy (tertutup utk semua role)
-- — akses HANYA via fungsi security definer di bawah.
-- Fungsi dibuat di schema PUBLIC agar langsung bisa dipanggil via
-- /rest/v1/rpc/... tanpa perlu mengubah "Exposed schemas" di Supabase.
create table if not exists and_mkt.app_snapshots (
  sync_code text primary key,
  data jsonb not null,
  device_label text,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);
alter table and_mkt.app_snapshots enable row level security;

create or replace function public.and_mkt_sync_save(p_code text, p_data jsonb, p_device text default null)
returns boolean
language plpgsql security definer set search_path = and_mkt as $$
begin
  if p_code is null or length(btrim(p_code)) < 16 then
    raise exception 'kode sinkronisasi tidak valid';
  end if;
  insert into and_mkt.app_snapshots (sync_code, data, device_label, version, updated_at)
  values (btrim(p_code), p_data, coalesce(btrim(p_device), 'unknown'), 1, now())
  on conflict (sync_code) do update
    set data = excluded.data,
        device_label = excluded.device_label,
        version = and_mkt.app_snapshots.version + 1,
        updated_at = now();
  return true;
end $$;
revoke all on function public.and_mkt_sync_save(text, jsonb, text) from public;
grant execute on function public.and_mkt_sync_save(text, jsonb, text) to anon, authenticated;

create or replace function public.and_mkt_sync_load(p_code text)
returns jsonb
language sql stable security definer set search_path = and_mkt as $$
  select case when p_code is null or length(btrim(p_code)) < 16 then null
    else (select data from and_mkt.app_snapshots where sync_code = btrim(p_code)) end
$$;
revoke all on function public.and_mkt_sync_load(text) from public;
grant execute on function public.and_mkt_sync_load(text) to anon, authenticated;

create or replace function public.and_mkt_sync_info(p_code text)
returns jsonb
language sql stable security definer set search_path = and_mkt as $$
  select case when p_code is null or length(btrim(p_code)) < 16 then null
    else (select jsonb_build_object('version', version, 'updated_at', updated_at,
                    'device', coalesce(device_label, ''))
          from and_mkt.app_snapshots where sync_code = btrim(p_code)) end
$$;
revoke all on function public.and_mkt_sync_info(text) from public;
grant execute on function public.and_mkt_sync_info(text) to anon, authenticated;

-- ---------- antrean pesanan cloud storefront (v0.9.7) ----------
-- Pesanan/akun pelanggan dari perangkat pengunjung (termasuk mode samar)
-- masuk ke antrean ini, lalu dimerge otomatis oleh perangkat admin.
create table if not exists and_mkt.incoming_queue (
  id uuid primary key default gen_random_uuid(),
  sync_code text not null,
  kind text not null,             -- 'order' | 'account'
  payload jsonb not null,
  received_at timestamptz not null default now()
);
alter table and_mkt.incoming_queue enable row level security;
create index if not exists idx_incoming_queue_code on and_mkt.incoming_queue (sync_code, received_at);

create or replace function public.and_mkt_queue_push(p_code text, p_kind text, p_payload jsonb)
returns boolean
language plpgsql security definer set search_path = and_mkt as $$
begin
  if p_code is null or length(btrim(p_code)) < 16 then
    raise exception 'kode sinkronisasi tidak valid';
  end if;
  if p_kind not in ('order', 'account') then
    raise exception 'jenis antrean tidak dikenal';
  end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'payload tidak valid';
  end if;
  insert into and_mkt.incoming_queue (sync_code, kind, payload)
  values (btrim(p_code), p_kind, p_payload);
  return true;
end $$;
revoke all on function public.and_mkt_queue_push(text, text, jsonb) from public;
grant execute on function public.and_mkt_queue_push(text, text, jsonb) to anon, authenticated;

create or replace function public.and_mkt_queue_list(p_code text)
returns jsonb
language sql stable security definer set search_path = and_mkt as $$
  select case
    when p_code is null or length(btrim(p_code)) < 16 then '[]'::jsonb
    else coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'kind', q.kind, 'payload', q.payload,
        'received_at', q.received_at) order by q.received_at)
      from (
        select * from and_mkt.incoming_queue
        where sync_code = btrim(p_code)
        order by received_at
        limit 200
      ) q
    ), '[]'::jsonb)
  end
$$;
revoke all on function public.and_mkt_queue_list(text) from public;
grant execute on function public.and_mkt_queue_list(text) to anon, authenticated;

create or replace function public.and_mkt_queue_done(p_code text, p_ids jsonb)
returns boolean
language plpgsql security definer set search_path = and_mkt as $$
begin
  if p_code is null or p_ids is null or jsonb_typeof(p_ids) <> 'array' then
    return false;
  end if;
  delete from and_mkt.incoming_queue
   where sync_code = btrim(p_code)
     and id in (select e::uuid from jsonb_array_elements_text(p_ids) as e);
  return true;
end $$;
revoke all on function public.and_mkt_queue_done(text, jsonb) from public;
grant execute on function public.and_mkt_queue_done(text, jsonb) to anon, authenticated;

-- ---------- backup snapshot otomatis (v0.11.0) ----------
create table if not exists and_mkt.snapshot_backups (
  id bigserial primary key,
  sync_code text not null,
  version bigint not null,
  device_label text,
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table and_mkt.snapshot_backups enable row level security;
create index if not exists idx_snapshot_backups_code on and_mkt.snapshot_backups (sync_code, created_at desc);

-- ---------- event realtime (v0.11.0) ----------
create table if not exists and_mkt.sync_events (
  id bigserial primary key,
  sync_code text not null,
  kind text not null,             -- 'snapshot' | 'queue'
  version bigint,
  at timestamptz not null default now()
);
alter table and_mkt.sync_events enable row level security;
create index if not exists idx_sync_events_code on and_mkt.sync_events (sync_code, id desc);
do $$
begin
  begin
    drop policy if exists "sync events read" on and_mkt.sync_events;
    create policy "sync events read" on and_mkt.sync_events
      for select to anon, authenticated using (true);
  exception when others then null;
  end;
end $$;
do $$
begin
  begin
    if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
      create publication supabase_realtime;
    end if;
  exception when others then null;
  end;
  begin
    if not exists (select 1 from pg_publication_tables
                    where pubname = 'supabase_realtime' and schemaname = 'and_mkt' and tablename = 'sync_events') then
      alter publication supabase_realtime add table and_mkt.sync_events;
    end if;
  exception when others then null;
  end;
end $$;
grant usage on schema and_mkt to anon, authenticated;
grant select on and_mkt.sync_events to anon, authenticated;

create or replace function public.and_mkt_sync_backups(p_code text)
returns jsonb
language sql stable security definer set search_path = and_mkt as $$
  select case
    when p_code is null or length(btrim(p_code)) < 16 then '[]'::jsonb
    else coalesce((
      select jsonb_agg(jsonb_build_object(
        'version', b.version, 'device', coalesce(b.device_label, ''), 'at', b.created_at)
        order by b.created_at desc)
      from (
        select version, device_label, created_at from and_mkt.snapshot_backups
        where sync_code = btrim(p_code)
        order by created_at desc limit 30
      ) b
    ), '[]'::jsonb)
  end
$$;
revoke all on function public.and_mkt_sync_backups(text) from public;
grant execute on function public.and_mkt_sync_backups(text) to anon, authenticated;

create or replace function public.and_mkt_sync_restore(p_code text, p_version bigint)
returns boolean
language plpgsql security definer set search_path = and_mkt as $$
declare
  v_code text := btrim(coalesce(p_code, ''));
  b and_mkt.snapshot_backups%rowtype;
  v_version bigint;
begin
  if p_code is null or length(v_code) < 16 then
    raise exception 'kode sinkronisasi tidak valid';
  end if;
  select * into b from and_mkt.snapshot_backups
   where sync_code = v_code and version = p_version
   order by created_at desc limit 1;
  if b.id is null then
    raise exception 'backup versi % tidak ditemukan', p_version;
  end if;
  insert into and_mkt.app_snapshots (sync_code, data, device_label, version, updated_at)
  values (v_code, b.data, 'restore', 1, now())
  on conflict (sync_code) do update
    set data = excluded.data,
        device_label = 'restore',
        version = and_mkt.app_snapshots.version + 1,
        updated_at = now();
  select version into v_version from and_mkt.app_snapshots where sync_code = v_code;
  insert into and_mkt.sync_events (sync_code, kind, version) values (v_code, 'snapshot', v_version);
  return true;
end $$;
revoke all on function public.and_mkt_sync_restore(text, bigint) from public;
grant execute on function public.and_mkt_sync_restore(text, bigint) to anon, authenticated;

-- ============================================================
-- BAGIAN 2/3 — RLS POLICIES
-- ============================================================
-- Prinsip: RLS aktif + deny-by-default; tenant & vendor isolation;
-- customer hanya baris miliknya; cost_price tersembunyi dari customer.
-- Status: DRAFT — jalankan SETELAH schema.sql pada proyek dev.
-- Idempoten: aman dijalankan berulang (policy di-drop lalu dibuat ulang).
-- PENTING: seluruh rujukan tabel WAJIB berprefix schema `and_mkt.`
--          (policy dievaluasi dengan search_path default = public,
--          tanpa prefix akan error 42P01 relation does not exist).
alter table and_mkt.products enable row level security;
alter table and_mkt.orders enable row level security;
alter table and_mkt.order_items enable row level security;
alter table and_mkt.order_status_history enable row level security;
alter table and_mkt.customers enable row level security;
alter table and_mkt.customer_addresses enable row level security;
alter table and_mkt.carts enable row level security;
alter table and_mkt.cart_items enable row level security;
alter table and_mkt.inventory enable row level security;
alter table and_mkt.stock_movements enable row level security;
alter table and_mkt.payments enable row level security;
alter table and_mkt.notifications enable row level security;
alter table and_mkt.audit_logs enable row level security;
alter table and_mkt.app_settings enable row level security;
alter table and_mkt.vendors enable row level security;
alter table and_mkt.vendor_settlements enable row level security;

-- helper: role & tenant user login (auth.uid() = users.id)
create or replace function and_mkt.my_role() returns text
language sql stable security definer set search_path = and_mkt as $$
  select r.code from and_mkt.role_memberships m join and_mkt.roles r on r.code = m.role_code
  where m.user_id = auth.uid() limit 1
$$;

create or replace function and_mkt.my_customer_id() returns uuid
language sql stable security definer set search_path = and_mkt as $$
  select id from and_mkt.customers where user_id = auth.uid() limit 1
$$;

-- ---------- PUBLIK (anon): katalog ----------
drop policy if exists products_public_read on and_mkt.products;
create policy products_public_read on and_mkt.products for select
  to anon, authenticated using (active);
-- customer tidak boleh membaca cost_price: berikan view publik
create or replace view and_mkt.v_products_public as
  select id, sku, name, category_id, description, image_url, unit, step, weight_gram,
         price, promo_price, is_flash, grade, harvest_date, expiry_date, active
  from and_mkt.products where active;
grant select on and_mkt.v_products_public to anon;

-- ---------- CUSTOMER: data miliknya saja ----------
drop policy if exists orders_owner on and_mkt.orders;
create policy orders_owner on and_mkt.orders for select to authenticated
  using (customer_id = and_mkt.my_customer_id() or and_mkt.my_role() in ('owner','admin','kasir'));
drop policy if exists customers_self on and_mkt.customers;
create policy customers_self on and_mkt.customers for select to authenticated
  using (user_id = auth.uid() or and_mkt.my_role() in ('owner','admin'));
drop policy if exists addresses_self on and_mkt.customer_addresses;
create policy addresses_self on and_mkt.customer_addresses for all to authenticated
  using (customer_id = and_mkt.my_customer_id()) with check (customer_id = and_mkt.my_customer_id());
drop policy if exists carts_self on and_mkt.carts;
create policy carts_self on and_mkt.carts for all to authenticated
  using (customer_id = and_mkt.my_customer_id()) with check (customer_id = and_mkt.my_customer_id());
drop policy if exists notif_self on and_mkt.notifications;
create policy notif_self on and_mkt.notifications for select to authenticated
  using (for_user_id = auth.uid());

-- ---------- ADMIN ROLES: operasional ----------
drop policy if exists orders_admin on and_mkt.orders;
create policy orders_admin on and_mkt.orders for all to authenticated
  using (and_mkt.my_role() in ('owner','admin','kasir'))
  with check (and_mkt.my_role() in ('owner','admin','kasir'));
drop policy if exists products_admin on and_mkt.products;
create policy products_admin on and_mkt.products for all to authenticated
  using (and_mkt.my_role() in ('owner','admin','gudang'))
  with check (and_mkt.my_role() in ('owner','admin','gudang'));
drop policy if exists inventory_admin on and_mkt.inventory;
create policy inventory_admin on and_mkt.inventory for all to authenticated
  using (and_mkt.my_role() in ('owner','admin','gudang'))
  with check (and_mkt.my_role() in ('owner','admin','gudang'));
drop policy if exists movements_admin on and_mkt.stock_movements;
create policy movements_admin on and_mkt.stock_movements for all to authenticated
  using (and_mkt.my_role() in ('owner','admin','gudang'));
drop policy if exists audit_read on and_mkt.audit_logs;
create policy audit_read on and_mkt.audit_logs for select to authenticated
  using (and_mkt.my_role() in ('owner','admin'));
drop policy if exists settings_rw on and_mkt.app_settings;
create policy settings_rw on and_mkt.app_settings for all to authenticated
  using (and_mkt.my_role() = 'owner') with check (and_mkt.my_role() = 'owner');

-- ---------- VENDOR (fase 4): hanya data toko sendiri ----------
-- FIX 42P01: rujukan tabel diberi prefix schema and_mkt.
drop policy if exists products_vendor on and_mkt.products;
create policy products_vendor on and_mkt.products for all to authenticated
  using (vendor_id in (select id from and_mkt.vendors where owner_user_id = auth.uid()))
  with check (vendor_id in (select id from and_mkt.vendors where owner_user_id = auth.uid()));
drop policy if exists orders_vendor_read on and_mkt.orders;
create policy orders_vendor_read on and_mkt.orders for select to authenticated
  using (exists (
    select 1 from and_mkt.order_items oi join and_mkt.products p on p.id = oi.product_id
    where oi.order_id = orders.id
      and p.vendor_id in (select id from and_mkt.vendors where owner_user_id = auth.uid())
  ));
drop policy if exists vendors_self on and_mkt.vendors;
create policy vendors_self on and_mkt.vendors for select to authenticated
  using (owner_user_id = auth.uid() or and_mkt.my_role() in ('owner','admin'));

-- ---------- ISOLASI TENANT (aktif saat multi-tenant) ----------
-- Contoh pola (dipakai ulang pada tabel yang menyimpan tenant_id):
-- create policy tenant_isolation on and_mkt.<tabel> for all to authenticated
--   using (tenant_id = (select tenant_id from and_mkt.role_memberships where user_id = auth.uid() limit 1))
--   with check (tenant_id = (select tenant_id from and_mkt.role_memberships where user_id = auth.uid() limit 1));

-- ---------- catatan keamanan ----------
-- 1. payments: insert/update hanya via service role (webhook) — TIDAK via klien.
-- 2. service_role key hanya di Edge Function / server, tidak pernah di frontend.
-- 3. uji isolation: skenario "customer A membaca order customer B" harus gagal.
-- 4. Untuk schema and_mkt (di luar public), Supabase memerlukan GRANT eksplisit,
--    mis: grant usage on schema and_mkt to anon, authenticated;
--        grant select on and_mkt.v_products_public to anon;
--    Tabel internal JANGAN di-grant ke anon (akses lewat RLS + authenticated saja).

-- ============================================================
-- BAGIAN 3/3 — SEED (DEMO)
-- ============================================================
-- JANGAN menjalankan di production. Data = contoh fiktif, bukan transaksi nyata.
-- Idempoten: aman dijalankan berulang (ON CONFLICT + guard keberadaan).
-- Jalankan SETELAH schema.sql dan rls.sql.
insert into and_mkt.app_registry (app_code, engine, version, status)
values ('AND-MKT-001', 'AND Marketplace Engine', '0.7.1-alpha.1', 'DRAFT')
on conflict (app_code) do update set version = excluded.version;

insert into and_mkt.roles (code, label) values
  ('owner','Owner'), ('admin','Administrator'), ('kasir','Kasir'),
  ('gudang','Gudang'), ('customer','Pelanggan')
on conflict (code) do nothing;

-- tenant, toko demo, branding, kupon, kategori — hanya bila belum ada (idempoten)
do $$
declare v_org uuid; v_tenant uuid; v_store uuid;
begin
  if exists (select 1 from and_mkt.stores where name = 'Warung Sayur Kita') then
    raise notice 'Seed demo sudah ada — lewati (idempoten).';
    return;
  end if;

  insert into and_mkt.organizations (name, legal_name) values ('CV Segar Nusantara (contoh)', 'CV Segar Nusantara') returning id into v_org;
  insert into and_mkt.tenants (org_id, name) values (v_org, 'Warung Sayur Kita') returning id into v_tenant;
  insert into and_mkt.stores (tenant_id, name, address, whatsapp, email) values (
    v_tenant, 'Warung Sayur Kita',
    'Jl. Pasar Segar No. 12, Kec. Sukamaju, Jakarta Selatan',
    '6281234567890', 'hello@warungsayurkita.id') returning id into v_store;

  -- branding & bisnis settings (Dynamic Branding di database)
  insert into and_mkt.app_settings (app_code, tenant_id, scope, key, value) values
    ('AND-MKT-001', v_tenant, 'branding', 'branding', $json${
      "appName":"Warung Sayur Kita","storeName":"Warung Sayur Kita",
      "tagline":"Segar setiap hari, dari kebun ke meja Anda","logoEmoji":"🥬",
      "primaryColor":"#2E7D32","secondaryColor":"#81C784","accentColor":"#FFB300",
      "whatsapp":"6281234567890","email":"hello@warungsayurkita.id",
      "address":"Jl. Pasar Segar No. 12","invoicePrefix":"WSK"}$json$),
    ('AND-MKT-001', v_tenant, 'biz', 'features', $json${
      "multiVendor":true,"guestCheckout":true,"codPayment":true,"transferPayment":true,
      "flashSale":true,"wishlist":true,"loyalty":true,"posModule":true}$json$),
    ('AND-MKT-001', v_tenant, 'delivery', 'policy', $json${
      "flatFee":15000,"freeOngkirMin":100000,"minOrder":0,
      "cutoffNote":"Pesan sebelum pukul 15.00 WIB, dikirim hari yang sama.",
      "slots":["07.00–10.00","10.00–13.00","13.00–16.00","16.00–19.00"]}$json$);

  -- kupon
  insert into and_mkt.coupons (code, used_count, max_use, active) values
    ('SEGAR10', 0, null, true), ('ONGKIR0', 0, null, true), ('BARU15', 0, null, true)
  on conflict (code) do nothing;

  -- kategori (8)
  insert into and_mkt.categories (store_id, name, slug, emoji) values
    (v_store,'Sayuran','sayuran','🥬'), (v_store,'Buah','buah','🍎'),
    (v_store,'Bumbu Dapur','bumbu','🧄'), (v_store,'Daging & Ikan','daging','🥩'),
    (v_store,'Telur & Susu','telur','🥚'), (v_store,'Sembako','sembako','🍚'),
    (v_store,'Makanan & Minuman','makanan','🍞'), (v_store,'Rumah Tangga','rumah','🧼');
end $$;

-- produk & pesanan: gunakan data sintetis yang sama dengan src/js/core/seed.js
-- (65 produk, 23 pesanan 7 hari terakhir, 6 pelanggan, 5 akun)
-- Skrip generator: tests/generate-seed-sql.js (menghasilkan INSERT massal dari seed.js)

-- akun uji (di Supabase Auth, bukan tabel): owner@warungsayurkita.id dll.
-- Buat lewat dashboard Supabase → Authentication, lalu isi users + role_memberships.
