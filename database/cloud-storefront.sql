-- ============================================================
-- AND-MKT-001 — CLOUD STOREFRONT + REALTIME + BACKUP (UPGRADE v0.11.0)
-- SATU FILE UNTUK SEMUA kebutuhan cloud aplikasi ini. Tempel SELURUH
-- file di Supabase SQL Editor → Run. Sekali saja; idempoten (aman
-- dijalankan berulang — termasuk dari versi v0.8/v0.9.7/v0.10 lama,
-- dan aman di database kosong).
--
-- Objek yang dibuat (semua yang dipakai aplikasi):
--   • and_mkt.app_snapshots   — snapshot data toko (1 baris JSON per kode)
--   • and_mkt.incoming_queue  — antrean pesanan/akun pelanggan online
--   • and_mkt.snapshot_backups— BACKUP OTOMATIS tiap penyimpanan (maks 30)
--   • and_mkt.sync_events     — event realtime (notifikasi instan antar perangkat)
--   • RPC public.and_mkt_sync_save / load / info / backups / restore
--   • RPC public.and_mkt_queue_push / list / done
--   • Publication supabase_realtime + tabel sync_events → realtime aktif
--
-- Catatan keamanan: tabel terkunci RLS tanpa policy (kecuali sync_events
-- yang hanya berisi metadata versi — dibaca anon agar realtime jalan;
-- kode toko memang publik by design di Mode Toko Online). Akses data
-- HANYA lewat fungsi security definer di schema public.
-- ============================================================

create schema if not exists and_mkt;

-- ---------- 1. SNAPSHOT TOKO (multi-perangkat, v0.8.0) ----------
create table if not exists and_mkt.app_snapshots (
  sync_code text primary key,
  data jsonb not null,
  device_label text,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);
alter table and_mkt.app_snapshots enable row level security;

-- ---------- 2. ANTREAN PESANAN PELANGGAN ONLINE (v0.9.7) ----------
create table if not exists and_mkt.incoming_queue (
  id uuid primary key default gen_random_uuid(),
  sync_code text not null,
  kind text not null,             -- 'order' | 'account'
  payload jsonb not null,
  received_at timestamptz not null default now()
);
alter table and_mkt.incoming_queue enable row level security;
create index if not exists idx_incoming_queue_code on and_mkt.incoming_queue (sync_code, received_at);

-- ---------- 3. BACKUP SNAPSHOT OTOMATIS (v0.11.0) ----------
-- Setiap and_mkt_sync_save juga menulis backup; otomatis dipangkas
-- menjadi 30 versi terakhir per toko. Dapat dipulihkan kapan pun via
-- and_mkt_sync_restore (tombol di Pengaturan → Sinkronisasi).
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

-- ---------- 4. EVENT REALTIME (v0.11.0) ----------
-- Baris event ditulis fungsi save/queue_push/restore; aplikasi
-- berlangganan via Supabase Realtime (postgres_changes) agar perangkat
-- lain menarik data TERBARU secara INSTAN tanpa menunggu polling.
-- Hanya metadata (kode toko + jenis + versi) — tanpa data sensitif.
create table if not exists and_mkt.sync_events (
  id bigserial primary key,
  sync_code text not null,
  kind text not null,             -- 'snapshot' | 'queue'
  version bigint,
  at timestamptz not null default now()
);
alter table and_mkt.sync_events enable row level security;
create index if not exists idx_sync_events_code on and_mkt.sync_events (sync_code, id desc);
-- realtime butuh SELECT utk role anon/authenticated (RLS policy terbuka —
-- isi tabel hanya versi, bukan data toko)
do $$
begin
  begin
    drop policy if exists "sync events read" on and_mkt.sync_events;
    create policy "sync events read" on and_mkt.sync_events
      for select to anon, authenticated using (true);
  exception when others then null;
  end;
end $$;

-- daftarkan tabel ke publication realtime Supabase (idempoten; di luar
-- Supabase/vanilla PostgreSQL blok ini aman di-skip)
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
-- Supabase Realtime (postgres_changes) memerlukan role anon/authenticated
-- punya USAGE pada schema + SELECT pada tabel (dijaga RLS policy di atas).
-- Tabel and_mkt LAINNYA tetap terkunci (tanpa grant & tanpa policy).
grant usage on schema and_mkt to anon, authenticated;
grant select on and_mkt.sync_events to anon, authenticated;

-- ============================================================
-- FUNGSI RPC (schema public — dipanggil via /rest/v1/rpc)
-- ============================================================

-- ---------- simpan snapshot (+backup otomatis +event realtime) ----------
create or replace function public.and_mkt_sync_save(p_code text, p_data jsonb, p_device text default null)
returns boolean
language plpgsql security definer set search_path = and_mkt as $$
declare
  v_code text := btrim(coalesce(p_code, ''));
  v_version bigint;
begin
  if p_code is null or length(v_code) < 16 then
    raise exception 'kode sinkronisasi tidak valid';
  end if;
  insert into and_mkt.app_snapshots (sync_code, data, device_label, version, updated_at)
  values (v_code, p_data, coalesce(btrim(p_device), 'unknown'), 1, now())
  on conflict (sync_code) do update
    set data = excluded.data,
        device_label = excluded.device_label,
        version = and_mkt.app_snapshots.version + 1,
        updated_at = now();
  select version into v_version from and_mkt.app_snapshots where sync_code = v_code;
  -- backup otomatis (maks 30 terakhir per toko)
  insert into and_mkt.snapshot_backups (sync_code, version, device_label, data)
  values (v_code, v_version, coalesce(btrim(p_device), 'unknown'), p_data);
  delete from and_mkt.snapshot_backups
   where sync_code = v_code
     and id not in (select id from and_mkt.snapshot_backups
                     where sync_code = v_code order by created_at desc limit 30);
  -- event realtime utk perangkat lain
  insert into and_mkt.sync_events (sync_code, kind, version) values (v_code, 'snapshot', v_version);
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

-- ---------- daftar backup (metadata saja, utk UI admin) ----------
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

-- ---------- pulihkan backup → jadi versi terbaru ----------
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

-- ---------- antrean pesanan (v0.9.7) ----------
create or replace function public.and_mkt_queue_push(p_code text, p_kind text, p_payload jsonb)
returns boolean
language plpgsql security definer set search_path = and_mkt as $$
declare v_code text := btrim(coalesce(p_code, ''));
begin
  if p_code is null or length(v_code) < 16 then
    raise exception 'kode sinkronisasi tidak valid';
  end if;
  if p_kind not in ('order', 'account') then
    raise exception 'jenis antrean tidak dikenal';
  end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'payload tidak valid';
  end if;
  insert into and_mkt.incoming_queue (sync_code, kind, payload)
  values (v_code, p_kind, p_payload);
  -- event realtime: perangkat admin langsung menarik antrean
  insert into and_mkt.sync_events (sync_code, kind) values (v_code, 'queue');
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
