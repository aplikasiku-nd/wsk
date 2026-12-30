-- ============================================================
-- AND-MKT-001 — SINKRONISASI CLOUD (v0.7.5) — Supabase SQL Editor
-- Perbaikan: "data di Supabase belum otomatis tersimpan sama di
--   perangkat lain (HP, tablet, komputer)". Sejak v0.7.5 aplikasi
--   OTOMATIS mengirim (push) snapshot state ke tabel and_mkt.app_state
--   setiap kali data berubah, dan menarik (pull) data terbaru saat
--   aplikasi dibuka / tab aktif kembali / berkala (45 detik).
--
-- Cara pakai:
--   * Proyek BARU  : tempel `database/all-in-one.sql` (sudah termasuk
--     bagian ini) — ATAU schema.sql + rls.sql lalu file ini.
--   * Proyek LAMA  : cukup tempel file INI sekali lalu Run.
-- Semua idempoten — aman dijalankan berulang.
--
-- Keamanan:
--   * Akses hanya lewat RPC sync_pull/sync_push yang memvalidasi
--     PASSPHRASE SINKRONISASI (min. 8 karakter) — perangkat pertama
--     yang sinkron MENETAPKAN passphrase; perangkat lain harus pakai
--     passphrase yang SAMA.
--   * Tabel app_state/sync_config: RLS aktif tanpa policy + tanpa
--     grant — akses langsung lewat REST ditolak (hanya lewat RPC).
--   * Lupa passphrase? Jalankan:  delete from and_mkt.sync_config;
--     lalu aktifkan ulang sinkronisasi dari aplikasi (perangkat
--     berikutnya yang push menetapkan passphrase baru).
--   * Gunakan passphrase panjang (≥16 karakter disarankan) — siapa
--     pun yang tahu URL+key+passphrase dapat membaca data toko.
-- ============================================================

create schema if not exists and_mkt;

-- ---------- 1) snapshot state aplikasi (satu baris per aplikasi) ----------
create table if not exists and_mkt.app_state (
  app_code   text primary key,                 -- 'AND-MKT-001'
  data       jsonb not null,                   -- snapshot state utuh
  revision   bigint not null default 0,        -- naik monoton tiap push
  updated_at timestamptz not null default now(),
  device     text                              -- label perangkat terakhir push
);

-- ---------- 2) kunci sinkronisasi (hash sha256 passphrase) ----------
create table if not exists and_mkt.sync_config (
  id         int primary key default 1 check (id = 1),
  token_hash text not null,                    -- sha256 hex (bukan passphrase asli)
  updated_at timestamptz not null default now()
);

-- ---------- 3) proteksi: RLS aktif + tanpa policy = tolak semua ----------
alter table and_mkt.app_state enable row level security;
alter table and_mkt.sync_config enable row level security;

-- tanpa grant langsung ke peran publik (anon/authenticated) —
-- akses HANYA lewat RPC di bawah (yang memeriksa passphrase):
revoke all on and_mkt.app_state from anon, authenticated;
revoke all on and_mkt.sync_config from anon, authenticated;

-- helper: passphrase cocok?
create or replace function and_mkt.sync_token_ok(p_token text) returns boolean
language sql stable security definer set search_path = and_mkt as $$
  select exists (
    select 1 from and_mkt.sync_config
    where token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'utf8')), 'hex')
  )
$$;

-- helper: jendela inisialisasi — cloud belum ber-passphrase &
-- token baru minimal 8 karakter (perangkat pertama menetapkan kunci)
create or replace function and_mkt.sync_can_init(p_token text) returns boolean
language sql stable security definer set search_path = and_mkt as $$
  select not exists (select 1 from and_mkt.sync_config)
     and length(coalesce(p_token, '')) >= 8
$$;

-- jalankan sebagai pemilik (bukan anon) — jangan diekspos sebagai RPC:
revoke execute on function and_mkt.sync_token_ok(text) from public, anon, authenticated;
revoke execute on function and_mkt.sync_can_init(text) from public, anon, authenticated;

-- ---------- 4) RPC yang dipanggil aplikasi (POST /rest/v1/rpc/…) ----------

-- PULL: ambil snapshot. p_meta=true → hanya revisi/waktu (payload ringan,
-- dipakai polling berkala). Passphrase salah → HTTP 403 (pesan jelas,
-- BUKAN hasil kosong yang menyesatkan). Sebelum cloud pertama diinisialisasi
-- (sync_config kosong), token ≥8 karakter boleh menarik (snapshot memang kosong).
create or replace function and_mkt.sync_pull(
  p_token text, p_meta boolean default false, p_app_code text default 'AND-MKT-001'
) returns table (data jsonb, revision bigint, updated_at timestamptz, device text)
language plpgsql stable security definer set search_path = and_mkt as $$
begin
  if not (and_mkt.sync_token_ok(p_token) or and_mkt.sync_can_init(p_token)) then
    raise exception 'SYNC_TOKEN_INVALID: passphrase sinkronisasi salah' using errcode = '42501';
  end if;
  return query
    select case when p_meta then null::jsonb else s.data end,
           s.revision, s.updated_at, s.device
    from and_mkt.app_state s
    where s.app_code = p_app_code;
end $$;

-- PUSH: kirim snapshot (upsert). Revisi server = max(revisi cloud,
-- revisi dasar perangkat) + 1 → monotonik, tidak pernah mundur.
-- Konflik antar perangkat: penulis terakhir menang (last-writer-wins).
create or replace function and_mkt.sync_push(
  p_token text, p_app_code text, p_data jsonb, p_base_revision bigint, p_device text
) returns table (v_revision bigint, v_updated_at timestamptz)
language plpgsql security definer set search_path = and_mkt as $$
begin
  if not (and_mkt.sync_token_ok(p_token) or and_mkt.sync_can_init(p_token)) then
    raise exception 'SYNC_TOKEN_INVALID: passphrase sinkronisasi salah' using errcode = '42501';
  end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'SYNC_DATA_INVALID: payload bukan objek JSON' using errcode = '22023';
  end if;

  insert into and_mkt.app_state as ast (app_code, data, revision, device)
    values (p_app_code, p_data, 1, p_device)
  on conflict (app_code) do update
    set data      = excluded.data,
        revision  = greatest(ast.revision, coalesce(p_base_revision, ast.revision)) + 1,
        device    = excluded.device,
        updated_at = now()
  returning ast.revision, ast.updated_at into v_revision, v_updated_at;

  -- perangkat pertama: kunci passphrase (setelah data tersimpan)
  if and_mkt.sync_can_init(p_token) then
    insert into and_mkt.sync_config (token_hash)
      values (encode(sha256(convert_to(p_token, 'utf8')), 'hex'));
  end if;

  return;
end $$;

-- ---------- 5) izin eksekusi RPC untuk aplikasi (anon key) ----------
grant usage on schema and_mkt to anon, authenticated;
grant execute on function and_mkt.sync_pull(text, boolean, text) to anon, authenticated;
grant execute on function and_mkt.sync_push(text, text, jsonb, bigint, text) to anon, authenticated;

-- ---------- verifikasi cepat (opsional, jalankan di SQL Editor) ----------
-- select and_mkt.sync_can_init('contoh-passphrase');   -- true bila belum dikunci
-- select * from and_mkt.app_state;                      -- harus error utk anon, ok utk owner
