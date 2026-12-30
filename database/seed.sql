-- ============================================================
-- AND-MKT-001 — SEED (DRAFT) — data sintetis untuk DEV/STAGING
-- JANGAN menjalankan di production. Data = contoh fiktif, bukan transaksi nyata.
-- Idempoten: aman dijalankan berulang (ON CONFLICT + guard keberadaan).
-- Jalankan SETELAH schema.sql dan rls.sql.
-- ============================================================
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
