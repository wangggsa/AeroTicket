# Database AeroTiket (PostgreSQL)

Folder ini memisahkan file sumber akademik asli (`source/`) dari migrasi berurutan (`migrations/`) dan seed data PostgreSQL (`seeds/`).

## Struktur

- `source/` — Berkas asli yang disediakan (dipertahankan tanpa modifikasi):
  - `create_table_triggers.sql`
  - `03_airport_data_postgres.sql`
- `migrations/` — Skrip DDL berurutan yang aman dijalankan dari database kosong:
  1. `001_initial_schema.sql` — 16 tabel inti, 16 PK, 20 FK, 17 unique keys/partial indexes, 36 CHECK constraint, 3 trigger functions + 3 triggers.
  2. `002_auth_rbac_and_audit_tables.sql` — Tabel `pengguna` (4 role), relasi `pelanggan.id_pengguna`, `revoked_tokens`, `notifikasi`, dan `audit_logs`.
  3. `003_business_rule_enhancements.sql` — Penguatan BR-04 (overlap jadwal pesawat), BR-12 (kuota tarif vs kursi pesawat & tiket aktif), BR-14 & BR-16 (status `Menunggu` pada tiket + validasi `Lunas`), BR-26 (prefix kode maskapai pada nomor penerbangan), kebijakan potongan refund 3-tier, dan index performa.
- `seeds/` — Data awal PostgreSQL:
  - `001_seed_master_and_demo.sql` — Data master, 14 penerbangan asli + 6 penerbangan tambahan (pasca 10 Des 2026), hash bcrypt untuk seluruh akun demo (`PELANGGAN`, `PETUGAS_CHECKIN`, `ADMIN`, `MANAJEMEN`), dan sinkronisasi sequence.

## Cara Menjalankan via pgAdmin 4 atau CLI

1. Buat database kosong di PostgreSQL (mis. `aerotiket_db`).
2. Jalankan migrasi secara berurutan: `001_initial_schema.sql` → `002_auth_rbac_and_audit_tables.sql` → `003_business_rule_enhancements.sql`.
3. Jalankan `seeds/001_seed_master_and_demo.sql`.
4. Atau gunakan script workspace dari `AirportTicket/`:
   - `npm run db:migrate`
   - `npm run db:seed`

## Kebijakan Potongan Refund

| Kategori              | Kondisi                                | Potongan | Refund Diterima         |
| --------------------- | -------------------------------------- | -------- | ----------------------- |
| `PEMBATALAN_MASKAPAI` | Penerbangan `Dibatalkan` oleh maskapai | 0%       | 100% dari `harga_akhir` |
| `KETERLAMBATAN`       | Penerbangan `Tertunda`                 | 10%      | 90% dari `harga_akhir`  |
| `PERMINTAAN_SENDIRI`  | Pembatalan sukarela oleh penumpang     | 30%      | 70% dari `harga_akhir`  |
