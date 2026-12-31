-- ============================================================
-- AND-MKT-001 — SINKRONISASI MULTI-PERANGKAT (UPGRADE v0.8.0)
-- Untuk proyek Supabase LAMA maupun BARU (database kosong sekalipun):
-- tempel seluruh file ini di SQL Editor → Run. Aman dijalankan berulang.
-- Fungsi dibuat di schema public (langsung bisa dipanggil via REST,
-- TANPA perlu mengubah "Exposed schemas"); tabel data terkunci di and_mkt.
-- CATATAN v0.9.7: bila memakai Mode Toko Online (Cloud Storefront),
-- jalankan database/cloud-storefront.sql — sudah mencakup file ini
-- plus antrean pesanan pelanggan.
-- ============================================================

-- ---------- sinkronisasi cloud multi-perangkat (v0.8.0) ----------
-- Snapshot seluruh data toko (produk, pesanan, pelanggan, pengaturan, gambar)
-- disimpan sebagai SATU baris JSON per "kode sinkronisasi toko".
-- Tabel di schema and_mkt dengan RLS aktif TANPA policy (tertutup utk semua role)
-- — akses HANYA via fungsi security definer di bawah.
-- Fungsi dibuat di schema PUBLIC agar langsung bisa dipanggil via
-- /rest/v1/rpc/... tanpa perlu mengubah "Exposed schemas" di Supabase.
create schema if not exists and_mkt;   -- aman bila proyek belum pernah menjalankan all-in-one.sql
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
