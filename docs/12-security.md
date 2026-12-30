# Security Audit Report (DRAFT) — AND-MKT-001 v0.1.0-alpha.1

Lingkup: build demo (offline, localStorage). Ini laporan jujur — bukan sertifikasi. Status per kontrol: ✅ PASS (terverifikasi di build) / ⚠️ PARTIAL / 🕐 PLANNED (fase berikutnya).

## Kontrol yang BERJALAN pada build demo

| Kontrol | Status | Bukti/Catatan |
|---|---|---|
| RBAC deny-by-default | ✅ | matrix per halaman; kasir ditolak di produk/pengaturan (T-21) |
| Guard rute admin | ✅ | redirect ke login (T-22) |
| Hash sandi (SHA-256 + salt email) | ⚠️ | kelas demo — produksi wajib Supabase Auth (bcrypt/argon2 di server) |
| Validasi input form (nama/HP/email/sandi/produk/kupon) | ✅ | panjang min, regex, duplikat |
| Kalkulasi total server-side-style | ✅ | harga dari master, bukan frontend (T-31) |
| Anti overselling / stok negatif | ✅ | cek stok di cart & create (T-32) |
| Snapshot harga saat pesanan | ✅ | histori tak berubah walau harga naik |
| State machine pesanan | ✅ | transisi非法 ditolak (T-05) |
| Audit trail | ✅ | login, CRUD, stok, status, settings, ekspor (T-33) |
| Escape HTML pada semua render data (`U.esc`) | ✅ | anti-XSS reflektif |
| Tidak menyimpan PIN/CVV/kartu | ✅ | tidak ada field kartu sama sekali |
| Tidak ada kunci rahasia di kode/ZIP | ✅ | build tanpa kunci; tidak ada service_role |

## Kontrol yang PLANNED untuk produksi (butuh Supabase)

| Kontrol | Rencana |
|---|---|
| RLS per tabel (tenant/vendor/customer isolation) | `database/rls.sql` — customer hanya baris miliknya |
| Supabase Auth + JWT + MFA opsional | ganti login demo |
| Rate limiting | Cloudflare WAF + Supabase Auth rate limit |
| CSP header, SRI | meta CSP + Cloudflare headers |
| Webhook payment: signature + idempotency + replay | Edge Function dengan validasi HMAC (Phase 4) |
| Secure upload (tipe/ukuran) | Storage policy + validasi magic-number |
| Backup & recovery teruji | Supabase backups + drill restore |
| Review dependensi | npm audit berkala (build ini tanpa dependensi runtime) |

## Risiko diketahui mode demo (diterima untuk fase DRAFT)

1. **localStorage** — data dapat dibaca/dimodifikasi pengguna teknis di perangkat sendiri; bukan ancaman antar-pengguna karena tidak ada backend bersama, tetapi tidak layak untuk data pelanggan nyata.
2. **Hash sandi klien** — siapa pun yang membaca state bisa melihat hash; produksi wajib pindah ke auth server.
3. **Tidak ada HTTPS kebutuhan khusus** — file:// offline; saat serve, gunakan host ber-SSL.
4. **Print invoice & ekspor CSV** — akses dibatasi role admin/owner; pencatatan audit ekspor aktif.

## Rekomendasi prioritas

1. Migrasi auth → Supabase Auth **sebelum** memakai data pelanggan nyata.
2. RLS aktif sejak hari pertama database dibuat (migrasi retro lebih mahal).
3. Lindungi `cost_price` dari role customer via kolom-granular policy saat produksi.
