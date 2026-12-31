-- ============================================================
-- AND-MKT-001 — CLOUD STOREFRONT / ANTREAN PESANAN (UPGRADE v0.9.7)
-- WAJIB untuk "Mode Toko Online": pesanan & akun pelanggan yang
-- dibuat pengunjung (termasuk mode samar/incognito) dikirim ke
-- ANTREAN ini, lalu dimerge otomatis ke data toko oleh perangkat
-- yang login sebagai Owner/Admin (halaman Pesanan / dashboard).
--
-- FILE INI MANDIRI (self-contained): sudah mencakup fungsi
-- sinkronisasi snapshot (and_mkt_sync_save/load/info — sama dengan
-- sync-upgrade.sql v0.8.0). Cukup tempel SELURUH file ini di SQL
-- Editor Supabase → Run — sekali saja. Aman dijalankan berulang
-- (idempoten: create if not exists / create or replace), dan aman
-- bila all-in-one.sql / sync-upgrade.sql sudah pernah dijalankan.
--
-- Arsitektur:
--   • Snapshot toko  : and_mkt.app_snapshots (satu baris JSON per
--     kode toko) — HANYA ditimpa perangkat admin (login staf).
--   • Antrean cloud  : and_mkt.incoming_queue — pesanan/akun dari
--     perangkat pelanggan masuk di sini (append-only), lalu diambil
--     & ditandai selesai oleh perangkat admin. Pesanan tidak pernah
--     hilang karena "last-writer-wins" snapshot.
-- Tabel terkunci RLS tanpa policy; akses HANYA lewat fungsi
-- security definer di schema public (dipanggil via /rest/v1/rpc).
-- ============================================================

-- schema & tabel (abaikan bila sudah ada dari all-in-one.sql)
create schema if not exists and_mkt;

-- ---------- sinkronisasi snapshot multi-perangkat (v0.8.0) ----------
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
create table if not exists and_mkt.incoming_queue (
  id uuid primary key default gen_random_uuid(),
  sync_code text not null,
  kind text not null,             -- 'order' | 'account'
  payload jsonb not null,
  received_at timestamptz not null default now()
);
alter table and_mkt.incoming_queue enable row level security;
create index if not exists idx_incoming_queue_code on and_mkt.incoming_queue (sync_code, received_at);

-- ---------- kirim ke antrean (dipakai aplikasi pelanggan) ----------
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

-- ---------- daftar antrean (dipakai perangkat admin) ----------
-- Mengembalikan array [{id, kind, payload, received_at}] urutan terlama
-- dulu (maks 200) — merge dilakukan sisi aplikasi admin.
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

-- ---------- tandai antrean selesai (hapus baris yang sudah dimerge) ----------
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
