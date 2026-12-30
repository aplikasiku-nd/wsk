-- ============================================================
-- AND-MKT-001 — RLS POLICIES (DRAFT) — Supabase / PostgreSQL
-- Prinsip: RLS aktif + deny-by-default; tenant & vendor isolation;
-- customer hanya baris miliknya; cost_price tersembunyi dari customer.
-- Status: DRAFT — jalankan SETELAH schema.sql pada proyek dev.
-- Idempoten: aman dijalankan berulang (policy di-drop lalu dibuat ulang).
-- PENTING: seluruh rujukan tabel WAJIB berprefix schema `and_mkt.`
--          (policy dievaluasi dengan search_path default = public,
--          tanpa prefix akan error 42P01 relation does not exist).
-- ============================================================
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
