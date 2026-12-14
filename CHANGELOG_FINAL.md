# Changelog Final — AeroTiket

Dokumen ini merangkum riwayat pengembangan proyek **AeroTiket** dari fondasi awal hingga **Phase 4.1 (QA Completion & Verification)**.

---

## 1. Project Foundation
- Struktur monorepo `aerotiket-monorepo` dengan dua workspace: `frontend` (Next.js 14 App Router) dan `backend` (Express + TypeScript + `pg`).
- Autentikasi berbasis JWT (`jsonwebtoken`) dan hashing password (`bcryptjs`) dengan 4 role: `PELANGGAN`, `PETUGAS_CHECKIN`, `ADMIN`, dan `MANAJEMEN`.

---

## 2. Database & Backend Development
- **Migrasi & Seed:** `001_initial_schema.sql`, `002_auth_rbac_and_audit_tables.sql`, `003_business_rule_enhancements.sql`, dan `001_seed_master_and_demo.sql`.
- **Penambahan Endpoint CRUD Update (`PUT`):**
  - `PUT /api/admin/bandara/:id`
  - `PUT /api/admin/maskapai/:id`
  - `PUT /api/admin/pesawat/:id`
  - `PUT /api/admin/rute/:id`
  - `PUT /api/admin/layanan-tambahan/:id`
  - `PUT /api/admin/penerbangan/:id`
  - `PUT /api/admin/tarif/:id`
- **Penambahan Endpoint Analitik Admin:**
  - `GET /api/admin/overview` (dilindungi `authenticateJwt` + `authorizeRoles("ADMIN")`) untuk agregasi status penerbangan, status pemesanan, progres check-in, status refund, dan 8 log aktivitas terbaru dari `audit_logs`.

---

## 3. Frontend Development
- **Shared UI Primitives (`frontend/src/components/ui/`):** `Button`, `Input`, `Select`, `StatusBadge`, `Alert`, `Dialog`, `EmptyState`, `LoadingSkeleton`, `ErrorState`.
- **AppShell (`frontend/src/components/layout/AppShell.tsx`):** Navigasi berbasis role, mobile drawer, dan proteksi halaman (`requiredRole`).
- **Fitur Edit Modal:** Penambahan modal edit (`Dialog`) pada `/admin/master` (Bandara, Maskapai, Pesawat, Rute, Layanan Tambahan) dan `/admin/penerbangan` (Jadwal Penerbangan & Tarif).

---

## 4. Design System & UI/UX Redesign
- Penetapan [DESIGN.md](file:///d:/ITS/SEMESTER%201/Sistem%20Basis%20Data/Final%20Project/AirportTicket/DESIGN.md) sebagai *single source of truth* (**Light Mode Only**).
- Pembaruan token pada `tailwind.config.ts` dan `globals.css`: `#F7F8FA` (background), `#FFFFFF` (surface), `#7651C8` (primary), `#191B23` (foreground), `#F5F7FA` (table header), `tabular-nums`, dan `.animate-fade-in-up` dengan dukungan `prefers-reduced-motion`.
- Standardisasi tinggi tombol aksi utama (`size="lg"` / `44px`) dan responsivitas tabel (`overflow-x-auto`) untuk viewport `390px`–`1440px`.

---

## 5. Customer Experience
- **Homepage (`/`):** Hero section, form pencarian penerbangan, dan kartu **Destinasi Populer Nusantara** interaktif.
- **Pencarian (`/penerbangan`):** Standardisasi tombol **Pilih Kursi** (`min-w-[136px]`).
- **Booking, Pembayaran, Boarding Pass, Notifikasi:** Pemesanan dengan seat map visual, simulasi pembayaran akademik, cetak boarding pass, dan daftar notifikasi.

---

## 6. Operational Features
- **Check-in (`/checkin`):** Pencarian PNR/tiket/nama, tombol Proses Check-in & Tandai Boarding sesuai status.
- **Admin (`/admin`, `/admin/master`, `/admin/penerbangan`, `/admin/refund`):**
  - Dashboard `/admin` dengan Donut Chart status penerbangan, Bar Chart status pemesanan, Progress Bar check-in, banner refund menunggu, dan tabel aktivitas terbaru.
  - Tombol **Tandai Selesai** pada `/admin/refund` ditingkatkan menjadi `Button variant="primary" size="lg"` dengan ikon `CheckCircle2`.
  - Penghapusan duplikasi `<h1>` di halaman operasional karena `AppShell` sudah merender `<h1>{title}</h1>`.
- **Manajemen (`/manajemen`):** Filter periode cepat, KPI *Total Pendapatan Lunas* dengan `break-words` & `tabular-nums`, chart tren harian, perbandingan maskapai, rute terlaris, dan tabel *Load Factor*.

---

## 7. Quality Assurance (Kronologi)
- **Phase 1–3:** Build backend (`tsc`), lint frontend (`next lint`), build frontend (`next build` 15/15 routes), dan typecheck (`tsc --noEmit`) seluruhnya **PASS**.
- **Phase 4 & 4.1:** Pengujian API `PUT /api/admin/bandara/:id` (`401`, `403`, `404`, `400`, `200` + restore), `GET /api/admin/overview` (`200`), dan `GET /api/reports/dashboard` (`200`) **PASS**. Pengujian browser visual interaktif berstatus **NOT TESTED** karena `chrome_devtools` MCP tidak tersedia.

---

## 8. Bugs Fixed

| Bug | Dampak | Root Cause | Solusi | File |
|---|---|---|---|---|
| `GET /api/admin/overview` error `500` | Dashboard `/admin` gagal memuat ringkasan | Query memakai `id_log` & `status_pemesanan` (seharusnya `id_audit` & `status`) | Diperbaiki ke `a.id_audit AS id_log` dan `pemesanan.status` | `backend/src/modules/admin/admin.repository.ts` |
| Duplikasi judul `<h1>` | Judul halaman tampil ganda di portal operasional | `AppShell` dan halaman sama-sama merender `<h1>` | Menghapus `<h1>` duplikat di dalam halaman operasional | `admin/*.tsx`, `checkin/page.tsx`, `manajemen/page.tsx` |

---

## 9. Added, Modified, Removed & Replaced
- **Added:** 7 endpoint `PUT` di `/api/admin/*`, `GET /api/admin/overview`, Edit modals di `/admin/master` & `/admin/penerbangan`, visualisasi chart di `/admin` & `/manajemen`, kartu Destinasi Populer di `/`, `README.md`, `CHANGELOG_FINAL.md`.
- **Modified:** `DESIGN.md`, `tailwind.config.ts`, `globals.css`, `admin.repository.ts`, `admin.controller.ts`, `admin.routes.ts`, serta halaman frontend Phase 1–3.
- **Removed:** `<h1>` duplikat pada halaman operasional; selain itu tidak ditemukan penghapusan fitur yang dapat diverifikasi.
- **Replaced:** Tema gelap lama digantikan sepenuhnya oleh *Light Mode Only* sesuai `DESIGN.md`.

---

## 10. Current Project Status
- **Siap Digunakan & Didemonstrasikan (`READY WITH MINOR ISSUES`):** Seluruh fitur utama, CRUD, RBAC, dan dashboard analitik terkompilasi dan terhubung ke PostgreSQL. Pengujian browser visual interaktif dan E2E mutasi penuh perlu dilakukan secara manual di `http://localhost:3000`.
