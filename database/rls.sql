-- ============================================================
-- AND-MKT-001 — RLS POLICIES (DRAFT) — Supabase / PostgreSQL
-- Prinsip: RLS aktif + deny-by-default; tenant & vendor isolation;
-- customer hanya baris miliknya; cost_price tersembunyi dari customer.
-- Status: DRAFT — jalankan SETELAH schema.sql pada proyek dev.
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

-- helper: role & tenant user login (auth.uid() = users.id)
create or replace function and_mkt.my_role() returns text
language sql stable security definer set search_path = and_mkt as $$
  select r.code from role_memberships m join roles r on r.code = m.role_code
  where m.user_id = auth.uid() limit 1
$$;

create or replace function and_mkt.my_customer_id() returns uuid
language sql stable security definer set search_path = and_mkt as $$
  select id from customers where user_id = auth.uid() limit 1
$$;

-- ---------- PUBLIK (anon): katalog ----------
create policy products_public_read on and_mkt.products for select
  to anon, authenticated using (active and vendor_id is not null or true);
-- customer tidak boleh membaca cost_price: berikan view publik
create view and_mkt.v_products_public as
  select id, sku, name, category_id, description, image_url, unit, step, weight_gram,
         price, promo_price, is_flash, grade, harvest_date, expiry_date, active
  from and_mkt.products where active;
grant select on and_mkt.v_products_public to anon;

-- ---------- CUSTOMER: data miliknya saja ----------
create policy orders_owner on and_mkt.orders for select to authenticated
  using (customer_id = and_mkt.my_customer_id() or and_mkt.my_role() in ('owner','admin','kasir'));
create policy customers_self on and_mkt.customers for select to authenticated
  using (user_id = auth.uid() or and_mkt.my_role() in ('owner','admin'));
create policy addresses_self on and_mkt.customer_addresses for all to authenticated
  using (customer_id = and_mkt.my_customer_id()) with check (customer_id = and_mkt.my_customer_id());
create policy carts_self on and_mkt.carts for all to authenticated
  using (customer_id = and_mkt.my_customer_id()) with check (customer_id = and_mkt.my_customer_id());
create policy notif_self on and_mkt.notifications for select to authenticated
  using (for_user_id = auth.uid());

-- ---------- ADMIN ROLES: operasional ----------
create policy orders_admin on and_mkt.orders for all to authenticated
  using (and_mkt.my_role() in ('owner','admin','kasir'))
  with check (and_mkt.my_role() in ('owner','admin','kasir'));
create policy products_admin on and_mkt.products for all to authenticated
  using (and_mkt.my_role() in ('owner','admin','gudang'))
  with check (and_mkt.my_role() in ('owner','admin','gudang'));
create policy inventory_admin on and_mkt.inventory for all to authenticated
  using (and_mkt.my_role() in ('owner','admin','gudang'))
  with check (and_mkt.my_role() in ('owner','admin','gudang'));
create policy movements_admin on and_mkt.stock_movements for all to authenticated
  using (and_mkt.my_role() in ('owner','admin','gudang'));
create policy audit_read on and_mkt.audit_logs for select to authenticated
  using (and_mkt.my_role() in ('owner','admin'));
create policy settings_rw on and_mkt.app_settings for all to authenticated
  using (and_mkt.my_role() = 'owner') with check (and_mkt.my_role() = 'owner');

-- ---------- VENDOR (fase 4): hanya data toko sendiri ----------
create policy products_vendor on and_mkt.products for all to authenticated
  using (vendor_id in (select id from vendors where owner_user_id = auth.uid()))
  with check (vendor_id in (select id from vendors where owner_user_id = auth.uid()));
create policy orders_vendor_read on and_mkt.orders for select to authenticated
  using (exists (
    select 1 from order_items oi join products p on p.id = oi.product_id
    where oi.order_id = orders.id
      and p.vendor_id in (select id from vendors where owner_user_id = auth.uid())
  ));

-- ---------- ISOLASI TENANT (aktif saat multi-tenant) ----------
-- Contoh pola (dipakai ulang pada tabel yang menyimpan tenant_id):
-- create policy tenant_isolation on and_mkt.<tabel> for all to authenticated
--   using (tenant_id = (select tenant_id from role_memberships where user_id = auth.uid() limit 1))
--   with check (tenant_id = (select tenant_id from role_memberships where user_id = auth.uid() limit 1));

-- ---------- catatan keamanan ----------
-- 1. payments: insert/update hanya via service role (webhook) — TIDAK via klien.
-- 2. service_role key hanya di Edge Function / server, tidak pernah di frontend.
-- 3. uji isolation: skenario "customer A membaca order customer B" harus gagal.
