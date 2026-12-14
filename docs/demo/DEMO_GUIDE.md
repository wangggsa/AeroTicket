# Panduan Demonstrasi Proyek Akhir — AeroTiket

## 1. Akun Demo (Dari `database/seeds/001_seed_master_and_demo.sql`)

| Peran             | Email                             | Kata Sandi           |
| ----------------- | --------------------------------- | -------------------- |
| `PELANGGAN`       | `rizky.pratama@gmail.com`         | `demo-password-1`    |
| `PETUGAS_CHECKIN` | `petugas.checkin@aerotiket.local` | `AeroTiketStaff123!` |
| `ADMIN`           | `admin@aerotiket.local`           | `AeroTiketStaff123!` |
| `MANAJEMEN`       | `manajemen@aerotiket.local`       | `AeroTiketStaff123!` |

## 2. Skenario Demo End-to-End

1. **Admin (`/admin`)**: Tambah jadwal penerbangan baru atau kelola data master; uji penolakan `BR-04` (jadwal pesawat tumpang tindih) dan `BR-26` (prefix kode maskapai).
2. **Pelanggan (`/`)**: Cari penerbangan (`CGK` → `SUB`), pilih tarif, pilih kursi pada Visual Seat Map (`/pesan/[idPenerbangan]`), isi data penumpang (`KTP`/`KIA`/`PASPOR`) & layanan tambahan, lalu buat pemesanan.
3. **Simulasi Pembayaran (`/pembayaran/[kodeBooking]`)**: Uji skenario `Gagal` (verifikasi tetap `Menunggu` & bisa retry `BR-14`), lalu uji `Berhasil` (status `Lunas`, tiket menjadi `Aktif`).
4. **Check-in & Boarding Pass (`/pembayaran/[kodeBooking]`, `/checkin`, `/boarding-pass/[noTiket]`)**: Lakukan Check-in Online atau proses via Petugas Check-in, lalu cetak/simpan Boarding Pass PDF.
5. **Pembatalan & Refund (`/pembayaran/[kodeBooking]`, `/admin/refund`)**: Batalkan tiket `Aktif`, lihat pengajuan refund potongan 30%, lalu setujui/selesaikan dari panel Admin.
6. **Manajemen (`/manajemen`)**: Tampilkan KPI pendapatan, performa maskapai, rute terlaris, dan _load factor_ kursi.
