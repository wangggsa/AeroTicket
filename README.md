# AeroTiket — Sistem Pemesanan Tiket Pesawat

**AeroTiket** adalah sistem pemesanan tiket pesawat dan manajemen operasional penerbangan berbasis web yang dikembangkan sebagai proyek akademik (*Final Project* mata kuliah **Sistem Basis Data**). Aplikasi ini memisahkan antarmuka pengguna (**Next.js 14**) dengan layanan **REST API (Express.js)** yang terhubung langsung ke basis data relasional **PostgreSQL**.

---

## 1. Project Overview

- **Nama Proyek:** AeroTiket (`aerotiket-monorepo`)
- **Deskripsi Sistem:** Platform terintegrasi untuk pencarian penerbangan, pemesanan tiket, pemilihan kursi, simulasi pembayaran akademik, proses check-in & boarding, pengelolaan data master maskapai/bandara/jadwal/tarif, pemrosesan refund, serta analitik eksekutif.
- **Tujuan Pengembangan:** Menerapkan perancangan basis data relasional, integritas referensial, aturan bisnis (*business rules*), dan kontrol akses berbasis peran (*Role-Based Access Control* / RBAC) ke dalam aplikasi web modern.
- **Permasalahan yang Diselesaikan:** Mengatasi keterbatasan pencatatan manual pada alur pemesanan tiket, mencegah pemesanan ganda pada kursi yang sama, menjaga konsistensi status tiket–pembayaran–refund, serta menyediakan visibilitas operasional dan pendapatan secara terstruktur.

---

## 2. Features

### Pelanggan (`PELANGGAN`)
- Registrasi dan login akun pelanggan (`/daftar`, `/masuk`).
- Pencarian penerbangan berdasarkan bandara asal, tujuan, tanggal, jumlah penumpang, dan kelas kabin (`/`, `/penerbangan`), termasuk kartu **Destinasi Populer Nusantara** interaktif.
- Pemilihan kursi visual sesuai ketersediaan aktual di basis data (`/pesan/[idPenerbangan]`).
- Pengisian data penumpang dan pembuatan pemesanan (kode PNR).
- Simulasi pembayaran akademik dan pemantauan status pembayaran (`/pembayaran/[kodeBooking]`).
- Riwayat pemesanan dan pengajuan/pemantauan status (`/pelanggan`).
- Tampilan dan cetak *boarding pass* digital (`/boarding-pass/[noTiket]`).
- Daftar notifikasi pelanggan (`/notifikasi`).

### Petugas Check-in (`PETUGAS_CHECKIN`)
- Pencarian tiket berdasarkan PNR, nomor tiket, atau nama penumpang (`/checkin`).
- Verifikasi kelayakan status tiket (`Aktif`) dan status pemesanan (`Lunas`).
- Pemrosesan check-in dan penandaan status *boarding*.
- Akses cepat ke halaman *boarding pass*.

### Admin (`ADMIN`)
- Dashboard operasional dengan grafik distribusi status penerbangan, status pemesanan, progres check-in, notifikasi refund menunggu, dan log aktivitas terbaru (`/admin`).
- Pengelolaan Data Master lengkap (**Create, Read, Update, Delete**) untuk Bandara, Maskapai, Pesawat, Rute, dan Layanan Tambahan (`/admin/master`).
- Pengelolaan Jadwal Penerbangan dan Tarif/Kuota Kelas Kabin (`/admin/penerbangan`).
- Pemrosesan pengajuan refund (`Menunggu` → `Disetujui`/`Ditolak`, dan `Disetujui` → `Selesai`) (`/admin/refund`).

### Manajemen (`MANAJEMEN`)
- Dashboard analitik eksekutif (`/manajemen`).
- Filter periode cepat (*Semua Periode*, *Hari Ini*, *7 Hari Terakhir*, *30 Hari Terakhir*, *Bulan Ini*) dan rentang tanggal kustom.
- 4 KPI utama (Total Pendapatan Lunas, Tiket Terjual, Pembatalan Disetujui, Rute Terpantau).
- Visualisasi Tren Pendapatan Harian, Perbandingan Pendapatan Maskapai, Rute Terlaris, serta tabel *Load Factor*.

---

## 3. Technology Stack

- **Frontend:** Next.js `14.2.23` (App Router), React `^18.3.1`, TypeScript `^5.7.2`
- **UI & Styling:** Tailwind CSS `^3.4.17`, `tailwindcss-animate` `^1.0.7`, `lucide-react` `^0.471.1`, `clsx` `^2.1.1`, `tailwind-merge` `^2.6.0`
- **State & Validation (Frontend):** `@tanstack/react-query` `^5.65.1`, `zod` `^3.24.1`
- **Backend:** Express `^4.21.2`, TypeScript `^5.7.2`, `tsx` `^4.19.2`, `zod` `^3.24.1`
- **Database & Driver:** PostgreSQL, `pg` `^8.13.1`
- **Authentication & Security:** `jsonwebtoken` `^9.0.2`, `bcryptjs` `^2.4.3`, `helmet` `^8.0.0`, `cors` `^2.8.5`, `express-rate-limit` `^7.5.0`
- **API Docs & Testing:** `swagger-ui-express` `^5.0.1`, `vitest` `^2.1.8`, `supertest` `^7.0.0`, `prettier` `^3.4.2`

---

## 4. System Architecture

```mermaid
flowchart LR
  User["Pengguna (Browser)"] -->|"HTTP / UI"| FE["Next.js 14 Frontend (:3000)"]
  FE -->|"REST API + JWT Bearer"| BE["Express.js REST API (:5000)"]
  BE -->|"JWT Auth & RBAC Middleware"| RBAC["authorizeRoles(...)"]
  RBAC -->|"Parameterized SQL (pg)"| DB[("PostgreSQL Database")]
```

---

## 5. Project Structure

```text
AirportTicket/
├── DESIGN.md                 # Spesifikasi resmi sistem desain AeroTiket
├── package.json              # Konfigurasi monorepo workspaces (frontend & backend)
├── database/
│   ├── migrations/           # 001_initial_schema.sql, 002_..., 003_...
│   ├── seeds/                # 001_seed_master_and_demo.sql
│   └── source/               # SQL sumber referensi FP SBD
├── backend/
│   └── src/
│       ├── app.ts            # Konfigurasi Express, Helmet, CORS, Rate Limit, Routes
│       ├── server.ts         # Entry point HTTP server
│       ├── config/           # Koneksi pg, env, dan Swagger
│       ├── db/               # Runner migrate.ts dan seed.ts
│       ├── middlewares/      # authenticateJwt, authorizeRoles, errorHandler
│       └── modules/          # auth, admin, flights, bookings, payments, checkin, refunds, notifications, reports
└── frontend/
    └── src/
        ├── app/              # Halaman App Router (Public, Pelanggan, Check-in, Admin, Manajemen)
        ├── components/       # AppShell & UI primitives (Button, Input, Select, Dialog, StatusBadge, dll.)
        ├── features/         # Konteks autentikasi & tipe domain
        └── lib/              # apiRequest client, formatters, cn()
```

---

## 6. Database Design

- **DBMS:** PostgreSQL
- **Tabel Utama:** `pengguna`, `pelanggan`, `bandara`, `maskapai`, `pesawat`, `kelas_kabin`, `rute`, `penerbangan`, `tarif_penerbangan`, `kursi`, `layanan_tambahan`, `pemesanan`, `penumpang`, `tiket`, `pembayaran`, `refund`, `notifikasi`, `audit_logs`.
- **Alur Transaksi Utama:**
  1. Pelanggan memilih `penerbangan`, `tarif_penerbangan`, dan `kursi` yang tersedia.
  2. Sistem membuat `pemesanan` (PNR), data `penumpang`, dan `tiket` awal.
  3. Simulasi `pembayaran` mengubah status pemesanan menjadi `Lunas`.
  4. Petugas Check-in memvalidasi `tiket` (`Aktif` + `Lunas`) untuk proses `Check-in` hingga `Digunakan` (*boarding*).

---

## 7. Prerequisites

- **Node.js** v18+ (disarankan v20 LTS)
- **npm** v9+
- **PostgreSQL** v14+
- **pgAdmin 4** (opsional)
- **Code Editor** (VS Code atau sejenisnya)

---

## 8. Environment Configuration

- **Backend (`backend/.env`):** Menyimpan konfigurasi server, koneksi PostgreSQL (`DATABASE_URL` / `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`), serta konfigurasi JWT (`JWT_SECRET`, `JWT_EXPIRES_IN`).
- **Frontend (`frontend/.env.local`):** Menyimpan URL dasar API backend:
  ```env
  NEXT_PUBLIC_API_URL=http://localhost:5000/api
  ```
- **Catatan Keamanan:** Jangan pernah mengunggah file `.env` atau `.env.local` yang berisi kredensial/secret ke repository publik.

---

## 9. Database Setup

1. Buat database baru di PostgreSQL (misalnya `airport_final_project` atau sesuai konfigurasi `backend/.env`).
2. Jalankan migrasi dan seed melalui script workspace dari root proyek:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
   Script tersebut mengeksekusi file di `database/migrations/` (`001_initial_schema.sql`, `002_auth_rbac_and_audit_tables.sql`, `003_business_rule_enhancements.sql`) serta `database/seeds/001_seed_master_and_demo.sql`.

---

## 10. Installation & Running Guide

1. **Install Dependencies** (dari root `AirportTicket`):
   ```bash
   npm install
   ```
2. **Konfigurasi Environment:** Siapkan `backend/.env` dan `frontend/.env.local`.
3. **Jalankan Backend** (Terminal 1):
   ```bash
   npm run dev:backend
   ```
   Backend berjalan di `http://localhost:5000` (Swagger UI di `http://localhost:5000/api-docs`).
4. **Jalankan Frontend** (Terminal 2):
   ```bash
   npm run dev:frontend
   ```
   Frontend berjalan di `http://localhost:3000`.

---

## 11. API Overview

| Modul | Prefix | Contoh Endpoint Utama |
|---|---|---|
| **Authentication** | `/api/auth` | `POST /login`, `POST /register`, `POST /logout`, `GET /me` |
| **Flights** | `/api/flights` | `GET /meta`, `GET /`, `GET /:id` |
| **Bookings** | `/api/bookings` | `POST /`, `GET /my`, `GET /:kodeBooking` |
| **Payments** | `/api/payments` | `POST /` (simulasi pembayaran akademik) |
| **Check-in** | `/api/checkin` | `GET /search?q=`, `POST /`, `POST /board` |
| **Refunds** | `/api/refunds` | `GET /`, `PATCH /:id/process` |
| **Notifications** | `/api/notifications` | `GET /` |
| **Admin** | `/api/admin` | `GET /overview`, CRUD (`GET`/`POST`/`PUT`/`DELETE`) untuk `bandara`, `maskapai`, `pesawat`, `rute`, `layanan-tambahan`, `penerbangan`, `tarif`, serta `GET /kelas-kabin` |
| **Reports** | `/api/reports` | `GET /dashboard?startDate=&endDate=` |

---

## 12. User Roles

| Role | Akses Halaman Frontend | Akses Endpoint API |
|---|---|---|
| `PELANGGAN` | `/pelanggan`, `/pesan/[id]`, `/pembayaran/[kode]`, `/boarding-pass/[noTiket]`, `/notifikasi` | `/api/bookings/*`, `/api/payments/*`, `/api/notifications/*`, `/api/flights/*` |
| `PETUGAS_CHECKIN` | `/checkin`, `/boarding-pass/[noTiket]` | `/api/checkin/*` |
| `ADMIN` | `/admin`, `/admin/master`, `/admin/penerbangan`, `/admin/refund` | `/api/admin/*`, `/api/refunds/*` |
| `MANAJEMEN` | `/manajemen` | `/api/reports/dashboard` |

---

## 13. Testing & Verification

- **Backend Build (`npm run build --workspace=backend`):** **PASS** (exit code `0`).
- **Frontend Lint (`npm run lint --workspace=frontend`):** **PASS** (0 warnings/errors).
- **Frontend Build & Typecheck (`npm run build --workspace=frontend`, `npm run typecheck --workspace=frontend`):** **PASS** (15/15 routes compiled, exit code `0`).
- **API & RBAC Integration Test:** Terverifikasi untuk `PUT /api/admin/bandara/:id` (`200`, `400`, `404`), `401` tanpa token, `403` lintas role, `GET /api/admin/overview` (`200`), dan `GET /api/reports/dashboard` (`200`).
- **Belum Diuji (*Not Tested*):** Pengujian fungsional langsung untuk 6 endpoint `PUT` lainnya, E2E mutasi booking–pembayaran–check-in, serta inspeksi visual browser interaktif (`chrome_devtools` MCP tidak tersedia).

---

## 14. Design System

Mengacu pada [DESIGN.md](file:///d:/ITS/SEMESTER%201/Sistem%20Basis%20Data/Final%20Project/AirportTicket/DESIGN.md): **Apple-inspired Hybrid Design × Airline Booking × Enterprise Operations**, *Light Mode Only* (`#F7F8FA` background, `#FFFFFF` surface, `#7651C8` primary accent, `#191B23` foreground, font `Inter`, `tabular-nums`, radius `8px`).

---

## 15. Limitations & Future Development

- **Keterbatasan Saat Ini:** Pembayaran menggunakan simulasi akademik (bukan payment gateway nyata); belum ada konfigurasi deployment produksi; pengujian browser visual interaktif belum dijalankan otomatis.
- **Pengembangan Potensial:** Integrasi payment gateway nyata, notifikasi email/push real-time, serta suite pengujian E2E otomatis (Playwright/Cypress).

---

## 16. Academic Context

Proyek ini dikembangkan sebagai **Final Project** mata kuliah **Sistem Basis Data** (Institut Teknologi Sepuluh Nopember / ITS). Lisensi repository belum ditetapkan secara eksplisit.
