-- =====================================================================
-- AeroTiket Seed 001: Data Master, Jadwal Demo, & Akun 4 Peran (PostgreSQL)
-- Jalankan SETELAH migrasi 001, 002, dan 003 diterapkan.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. BANDARA
-- ---------------------------------------------------------------------
INSERT INTO bandara (id_bandara, kode_iata, nama_bandara, kota, negara) VALUES
( 1, 'CGK', 'Bandara Internasional Soekarno-Hatta',                         'Tangerang',    'Indonesia'),
( 2, 'SUB', 'Bandara Internasional Juanda',                                 'Sidoarjo',     'Indonesia'),
( 3, 'DPS', 'Bandara Internasional I Gusti Ngurah Rai',                     'Denpasar',     'Indonesia'),
( 4, 'KNO', 'Bandara Internasional Kualanamu',                              'Deli Serdang', 'Indonesia'),
( 5, 'UPG', 'Bandara Internasional Sultan Hasanuddin',                      'Makassar',     'Indonesia'),
( 6, 'YIA', 'Bandara Internasional Yogyakarta',                             'Kulon Progo',  'Indonesia'),
( 7, 'BPN', 'Bandara Internasional Sultan Aji Muhammad Sulaiman Sepinggan', 'Balikpapan',   'Indonesia'),
( 8, 'PLM', 'Bandara Internasional Sultan Mahmud Badaruddin II',            'Palembang',    'Indonesia'),
( 9, 'SIN', 'Bandara Changi Singapura',                                     'Singapura',    'Singapura'),
(10, 'KUL', 'Bandara Internasional Kuala Lumpur',                           'Sepang',       'Malaysia');

-- ---------------------------------------------------------------------
-- 2. MASKAPAI
-- ---------------------------------------------------------------------
INSERT INTO maskapai (id_maskapai, kode_iata, nama_maskapai, negara_asal) VALUES
(1, 'GA', 'Garuda Indonesia',     'Indonesia'),
(2, 'JT', 'Lion Air',             'Indonesia'),
(3, 'QG', 'Citilink Indonesia',   'Indonesia'),
(4, 'ID', 'Batik Air',            'Indonesia'),
(5, 'QZ', 'Indonesia AirAsia',    'Indonesia'),
(6, 'IU', 'Super Air Jet',        'Indonesia'),
(7, 'SJ', 'Sriwijaya Air',        'Indonesia'),
(8, 'SQ', 'Singapore Airlines',   'Singapura');

-- ---------------------------------------------------------------------
-- 3. PESAWAT
-- ---------------------------------------------------------------------
INSERT INTO pesawat (id_pesawat, id_maskapai, no_registrasi, tipe_pesawat, kapasitas) VALUES
(1, 1, 'PK-GFR', 'Boeing 737-800',   162),
(2, 1, 'PK-GFU', 'Boeing 737-800',   162),
(3, 3, 'PK-GLM', 'Airbus A320-200',  180),
(4, 4, 'PK-LUX', 'Airbus A320-200',  144),
(5, 5, 'PK-AXZ', 'Airbus A320-200',  180),
(6, 6, 'PK-STB', 'Airbus A320-200',  180),
(7, 2, 'PK-LJZ', 'Boeing 737-900ER', 216);

-- ---------------------------------------------------------------------
-- 4. KELAS KABIN
-- ---------------------------------------------------------------------
INSERT INTO kelas_kabin (id_kelas, nama_kelas) VALUES
(1, 'Ekonomi'),
(2, 'Bisnis'),
(3, 'First Class');

-- ---------------------------------------------------------------------
-- 5. KURSI
-- ---------------------------------------------------------------------
INSERT INTO kursi (id_pesawat, id_kelas, nomor_kursi)
SELECT k.id_pesawat,
       CASE WHEN b.n <= k.baris_bisnis THEN 2 ELSE 1 END,
       b.n::text || h.kode
FROM (VALUES
        (1, 3, 28),
        (2, 3, 28),
        (3, 0, 30),
        (4, 3, 25),
        (5, 0, 30),
        (6, 0, 30),
        (7, 0, 36)
     ) AS k (id_pesawat, baris_bisnis, baris_akhir)
JOIN generate_series(1, 36) AS b (n) ON b.n <= k.baris_akhir
JOIN (VALUES ('A', 1), ('B', 2), ('C', 3), ('D', 4), ('E', 5), ('F', 6)) AS h (kode, urut)
  ON b.n > k.baris_bisnis OR h.kode IN ('A', 'C', 'D', 'F')
ORDER BY k.id_pesawat, b.n, h.urut;

-- ---------------------------------------------------------------------
-- 6. RUTE
-- ---------------------------------------------------------------------
INSERT INTO rute (id_rute, id_bandara_asal, id_bandara_tujuan, jarak_km) VALUES
( 1,  1,  2,  663),
( 2,  2,  1,  663),
( 3,  1,  3,  980),
( 4,  3,  1,  980),
( 5,  1,  4, 1420),
( 6,  4,  1, 1420),
( 7,  1,  5, 1440),
( 8,  5,  1, 1440),
( 9,  1,  6,  450),
(10,  6,  1,  450),
(11,  2,  3,  390),
(12,  3,  2,  390),
(13,  1,  9,  883),
(14,  9,  1,  883),
(15,  1, 10, 1170),
(16, 10,  1, 1170),
(17,  1,  7, 1280),
(18,  7,  1, 1280);

-- ---------------------------------------------------------------------
-- 7. PENERBANGAN (14 asli + 6 jadwal tambahan pasca 10 Des 2026)
-- ---------------------------------------------------------------------
INSERT INTO penerbangan
    (id_penerbangan, no_penerbangan, id_rute, id_pesawat, waktu_berangkat, waktu_tiba,
     status, terminal_keberangkatan, gate_keberangkatan, terminal_kedatangan, gate_kedatangan)
VALUES
( 1, 'GA312',  1, 1, '2026-12-05 06:00:00', '2026-12-05 07:35:00', 'Tiba',       'T3',       'E5', 'T1',       'B3'),
( 2, 'GA313',  2, 1, '2026-12-05 09:10:00', '2026-12-05 10:45:00', 'Tiba',       'T1',       'B4', 'T3',       'E8'),
( 3, 'GA420',  3, 2, '2026-12-06 07:00:00', '2026-12-06 09:10:00', 'Berangkat',  'T3',       'F2', 'Domestik', NULL),
( 4, 'QG800',  9, 3, '2026-12-06 13:15:00', '2026-12-06 14:20:00', 'Terjadwal',  'T1',       'A3', 'T1',       NULL),
( 5, 'ID6521', 5, 4, '2026-12-07 08:20:00', '2026-12-07 11:00:00', 'Terjadwal',  'T2',       'D4', 'T1',       NULL),
( 6, 'QZ506', 15, 5, '2026-12-08 08:55:00', '2026-12-08 10:55:00', 'Terjadwal',  'T2',       'F6', 'T2',       NULL),
( 7, 'IU702',  3, 6, '2026-12-09 05:45:00', '2026-12-09 07:55:00', 'Terjadwal',  'T1',       'B2', 'Domestik', NULL),
( 8, 'JT770',  7, 7, '2026-12-07 06:15:00', '2026-12-07 08:50:00', 'Tertunda',   'T1',       'A5', 'T1',       NULL),
( 9, 'GA633', 11, 2, '2026-12-10 11:00:00', '2026-12-10 11:55:00', 'Terjadwal',  'T1',       'B6', 'Domestik', NULL),
(10, 'ID6534', 1, 4, '2026-12-10 17:30:00', '2026-12-10 19:05:00', 'Terjadwal',  'T2',       'C3', 'T1',       NULL),
(11, 'QG945',  4, 3, '2026-12-12 14:05:00', '2026-12-12 15:45:00', 'Terjadwal',  'Domestik', '7',  'T1',       NULL),
(12, 'QZ252', 13, 5, '2026-12-14 07:30:00', '2026-12-14 09:20:00', 'Terjadwal',  'T2',       'F4', 'T1',       NULL),
(13, 'GA150', 10, 1, '2026-12-15 10:00:00', '2026-12-15 11:10:00', 'Terjadwal',  'T1',       'G2', 'T3',       NULL),
(14, 'IU504', 17, 6, '2026-12-11 12:40:00', '2026-12-11 14:45:00', 'Dibatalkan', 'T1',       'B1', 'T1',       NULL),
(15, 'GA318',  1, 1, '2026-12-16 07:00:00', '2026-12-16 08:35:00', 'Terjadwal',  'T3',       'E2', 'T1',       NULL),
(16, 'GA422',  3, 2, '2026-12-17 09:00:00', '2026-12-17 11:10:00', 'Terjadwal',  'T3',       'F4', 'Domestik', NULL),
(17, 'QG802',  9, 3, '2026-12-16 14:00:00', '2026-12-16 15:05:00', 'Terjadwal',  'T1',       'A4', 'T1',       NULL),
(18, 'ID6525', 5, 4, '2026-12-19 08:30:00', '2026-12-19 11:10:00', 'Terjadwal',  'T2',       'D2', 'T1',       NULL),
(19, 'QZ508', 15, 5, '2026-12-20 09:00:00', '2026-12-20 11:00:00', 'Terjadwal',  'T2',       'F1', 'T2',       NULL),
(20, 'JT772',  7, 7, '2026-12-15 06:30:00', '2026-12-15 09:05:00', 'Terjadwal',  'T1',       'A2', 'T1',       NULL);

-- ---------------------------------------------------------------------
-- 8. TARIF
-- ---------------------------------------------------------------------
INSERT INTO tarif
    (id_tarif, id_penerbangan, id_kelas, harga, kuota_kursi, bagasi_kabin_kg, bagasi_tercatat_kg)
VALUES
( 1,  1, 1, 1350000.00, 150,  7.00, 20.00),
( 2,  1, 2, 3100000.00,  12, 10.00, 30.00),
( 3,  2, 1, 1420000.00, 150,  7.00, 20.00),
( 4,  2, 2, 3250000.00,  12, 10.00, 30.00),
( 5,  3, 1, 1890000.00, 150,  7.00, 20.00),
( 6,  3, 2, 4350000.00,  12, 10.00, 30.00),
( 7,  4, 1,  685000.00, 180,  7.00,  0.00),
( 8,  5, 1, 1780000.00, 132,  7.00, 20.00),
( 9,  5, 2, 3950000.00,  12, 10.00, 30.00),
(10,  6, 1,  925000.00, 180,  7.00,  0.00),
(11,  7, 1, 1150000.00, 180,  7.00,  0.00),
(12,  8, 1, 1640000.00, 216,  7.00, 20.00),
(13,  9, 1,  790000.00, 150,  7.00, 20.00),
(14,  9, 2, 1850000.00,  12, 10.00, 30.00),
(15, 10, 1, 1250000.00, 132,  7.00, 20.00),
(16, 10, 2, 2900000.00,  12, 10.00, 30.00),
(17, 11, 1, 1210000.00, 180,  7.00,  0.00),
(18, 12, 1, 1480000.00, 180,  7.00,  0.00),
(19, 13, 1,  780000.00, 150,  7.00, 20.00),
(20, 13, 2, 1950000.00,  12, 10.00, 30.00),
(21, 14, 1, 1390000.00, 180,  7.00,  0.00),
(22, 15, 1, 1380000.00, 150,  7.00, 20.00),
(23, 15, 2, 3150000.00,  12, 10.00, 30.00),
(24, 16, 1, 1920000.00, 150,  7.00, 20.00),
(25, 16, 2, 4400000.00,  12, 10.00, 30.00),
(26, 17, 1,  695000.00, 180,  7.00,  0.00),
(27, 18, 1, 1820000.00, 132,  7.00, 20.00),
(28, 18, 2, 3990000.00,  12, 10.00, 30.00),
(29, 19, 1,  950000.00, 180,  7.00,  0.00),
(30, 20, 1, 1660000.00, 216,  7.00, 20.00);

-- ---------------------------------------------------------------------
-- 9. PENGGUNA (Akun 4 Peran dengan Bcrypt Hash)
--    Pelanggan 1-6: demo-password-1 .. demo-password-6
--    Staf (Check-in, Admin, Manajemen): AeroTiketStaff123!
-- ---------------------------------------------------------------------
INSERT INTO pengguna (id_pengguna, nama, email, password_hash, role, is_active) VALUES
(1, 'Rizky Pratama',         'rizky.pratama@gmail.com',          '$2a$10$ICk7QsJlhnQDyfZ/CSc2k.6hemntdO95D8dCT9bvTPj0d9u3ucKAq', 'PELANGGAN',       TRUE),
(2, 'Siti Nurhaliza Putri',  'siti.nurhaliza@gmail.com',         '$2a$10$J7L6tupkv9C8VtqYdCl13Oby2gkpFsbRFfNwQIU96kCtI3jSSF1yG', 'PELANGGAN',       TRUE),
(3, 'Dewi Lestari',          'dewi.lestari@yahoo.co.id',         '$2a$10$GpRCFTu7Xw9mRA5fhbnUye47kFlZ83qANXS5G3rDP3zprUAGkhusG', 'PELANGGAN',       TRUE),
(4, 'I Made Wirawan',        'made.wirawan@gmail.com',           '$2a$10$WFf49G3U8O04NGSXTCtG4.a1Tsn80MHDPBzxOrN/JrtWJcSvzn9ai', 'PELANGGAN',       TRUE),
(5, 'Budi Santoso',          'budi.santoso@outlook.com',         '$2a$10$5E3gV3I/mxw16.HRCXON8Oyqyx8P1GrXGv9TrLGOoLrYlkKEsWQ2C', 'PELANGGAN',       TRUE),
(6, 'Tan Wei Ming',          'weiming.tan@gmail.com',            '$2a$10$3LP8izl2FlYr837PAIXuQepQM/S66vJK/wIUPbOJdoqkBl0BGbbP2', 'PELANGGAN',       TRUE),
(7, 'Petugas Check-in Demo', 'petugas.checkin@aerotiket.local',  '$2a$10$551q6c.gmrA2CtObdrWG5usonlbk4ervluFlX969O0KqmIEndcaV6', 'PETUGAS_CHECKIN', TRUE),
(8, 'Admin AeroTiket Demo',  'admin@aerotiket.local',            '$2a$10$551q6c.gmrA2CtObdrWG5usonlbk4ervluFlX969O0KqmIEndcaV6', 'ADMIN',           TRUE),
(9, 'Manajemen AeroTiket',   'manajemen@aerotiket.local',        '$2a$10$551q6c.gmrA2CtObdrWG5usonlbk4ervluFlX969O0KqmIEndcaV6', 'MANAJEMEN',       TRUE);

-- ---------------------------------------------------------------------
-- 10. PELANGGAN
-- ---------------------------------------------------------------------
INSERT INTO pelanggan (id_pelanggan, id_pengguna, nama, email, no_telepon, password_hash) VALUES
(1, 1, 'Rizky Pratama',         'rizky.pratama@gmail.com',    '081234560101', '$2a$10$ICk7QsJlhnQDyfZ/CSc2k.6hemntdO95D8dCT9bvTPj0d9u3ucKAq'),
(2, 2, 'Siti Nurhaliza Putri',  'siti.nurhaliza@gmail.com',   '081234560102', '$2a$10$J7L6tupkv9C8VtqYdCl13Oby2gkpFsbRFfNwQIU96kCtI3jSSF1yG'),
(3, 3, 'Dewi Lestari',          'dewi.lestari@yahoo.co.id',   '081234560103', '$2a$10$GpRCFTu7Xw9mRA5fhbnUye47kFlZ83qANXS5G3rDP3zprUAGkhusG'),
(4, 4, 'I Made Wirawan',        'made.wirawan@gmail.com',     '081234560104', '$2a$10$WFf49G3U8O04NGSXTCtG4.a1Tsn80MHDPBzxOrN/JrtWJcSvzn9ai'),
(5, 5, 'Budi Santoso',          'budi.santoso@outlook.com',   '081234560105', '$2a$10$5E3gV3I/mxw16.HRCXON8Oyqyx8P1GrXGv9TrLGOoLrYlkKEsWQ2C'),
(6, 6, 'Tan Wei Ming',          'weiming.tan@gmail.com',      '+60123450106', '$2a$10$3LP8izl2FlYr837PAIXuQepQM/S66vJK/wIUPbOJdoqkBl0BGbbP2');

-- ---------------------------------------------------------------------
-- 11. PENUMPANG
-- ---------------------------------------------------------------------
INSERT INTO penumpang
    (id_penumpang, nama_lengkap, jenis_identitas, no_identitas, tanggal_lahir,
     kewarganegaraan, tanggal_kadaluarsa_identitas, negara_penerbit)
VALUES
(1, 'Rizky Pratama',          'KTP',    '3578011203950001', '1995-03-12', 'Indonesia', NULL,         NULL),
(2, 'Siti Nurhaliza Putri',   'KTP',    '3578015507980002', '1998-07-15', 'Indonesia', NULL,         NULL),
(3, 'Andi Wijaya',            'KTP',    '3173022309900003', '1990-09-23', 'Indonesia', NULL,         NULL),
(4, 'Dewi Lestari',           'KTP',    '3374014811870004', '1987-11-08', 'Indonesia', NULL,         NULL),
(5, 'Budi Santoso',           'PASPOR', 'C5821904',         '1982-02-27', 'Indonesia', '2031-05-20', 'Indonesia'),
(6, 'I Made Wirawan',         'KTP',    '5171033006920005', '1992-06-30', 'Indonesia', NULL,         NULL),
(7, 'Kadek Ayu Pramesti',     'KIA',    '5171045804160006', '2016-04-18', 'Indonesia', NULL,         NULL),
(8, 'Tan Wei Ming',           'PASPOR', 'A31746825',        '1988-08-19', 'Malaysia',  '2030-11-02', 'Malaysia'),
(9, 'Nur Aisyah Rahmawati',   'KTP',    '3201015209010007', '2001-09-12', 'Indonesia', NULL,         NULL);

-- ---------------------------------------------------------------------
-- 12. PEMESANAN
-- ---------------------------------------------------------------------
INSERT INTO pemesanan (id_pemesanan, id_pelanggan, kode_booking, tanggal_pesan, status, total_tagihan, batas_waktu_bayar) VALUES
( 1, 1, 'KQ7M2X', '2026-11-20 14:32:10', 'Lunas',    2920000.00, NULL),
( 2, 2, 'X4N8TZ', '2026-11-28 09:10:45', 'Lunas',    8700000.00, NULL),
( 3, 3, 'M3P9VC', '2026-12-01 20:45:12', 'Lunas',    1000000.00, NULL),
( 4, 4, 'R6D2HY', '2026-11-25 11:05:30', 'Lunas',    1680000.00, NULL),
( 5, 5, 'H8L5WE', '2026-11-30 16:20:00', 'Lunas',    1035000.00, NULL),
( 6, 6, 'N2C7BJ', '2026-12-02 22:12:09', 'Menunggu', 1480000.00, '2026-12-13 23:59:59'),
( 7, 1, 'F5Y3RA', '2026-11-18 08:00:00', 'Batal',    1640000.00, NULL),
( 8, 2, 'W9S4KT', '2026-11-23 12:58:31', 'Lunas',    1640000.00, NULL),
( 9, 4, 'D7G1QP', '2026-11-27 15:35:20', 'Batal',    1390000.00, NULL),
(10, 5, 'B3V6MZ', '2026-12-03 19:45:03', 'Lunas',    2900000.00, NULL);

-- ---------------------------------------------------------------------
-- 13. LAYANAN TAMBAHAN
-- ---------------------------------------------------------------------
INSERT INTO layanan_tambahan
    (id_layanan, nama_layanan, harga, kategori_layanan, berat_kg, deskripsi)
VALUES
(1, 'Bagasi Tercatat 10 kg',      150000.00, 'BAGASI_TERCATAT', 10.00, 'Tambahan bagasi tercatat 10 kg'),
(2, 'Bagasi Tercatat 20 kg',      280000.00, 'BAGASI_TERCATAT', 20.00, 'Tambahan bagasi tercatat 20 kg'),
(3, 'Bagasi Tercatat 30 kg',      400000.00, 'BAGASI_TERCATAT', 30.00, 'Tambahan bagasi tercatat 30 kg'),
(4, 'Bagasi Kabin Tambahan 5 kg', 100000.00, 'BAGASI_KABIN',     5.00, 'Tambahan bagasi kabin 5 kg'),
(5, 'Nasi Ayam Bakar',             55000.00, 'MAKANAN',          NULL, 'Makanan panas dengan nasi, ayam bakar, dan sambal'),
(6, 'Nasi Goreng Spesial',         50000.00, 'MAKANAN',          NULL, 'Nasi goreng dengan telur, ayam, dan acar'),
(7, 'Asuransi Perjalanan',         35000.00, 'ASURANSI',         NULL, 'Perlindungan perjalanan untuk satu penerbangan'),
(8, 'Layanan Prioritas',           75000.00, 'LAINNYA',          NULL, 'Check-in dan boarding prioritas');

-- ---------------------------------------------------------------------
-- 14. TIKET (Tiket #9 berstatus 'Menunggu' sesuai pemesanan #6 & BR-16)
-- ---------------------------------------------------------------------
INSERT INTO tiket
    (id_tiket, id_pemesanan, id_penumpang, id_penerbangan, id_tarif, id_kursi, no_tiket,
     harga_akhir, status_tiket, bagasi_kabin_gratis_kg, bagasi_tercatat_gratis_kg,
     kode_boarding_pass, waktu_check_in)
VALUES
( 1,  1, 1,  1,  1, (SELECT id_kursi FROM kursi WHERE id_pesawat = 1 AND nomor_kursi = '14C'),
      '1262145803421', 1350000.00, 'Digunakan',  7.00, 20.00, 'BP-GA312-1205-14C', '2026-12-05 04:12:08'),
( 2,  1, 1,  2,  3, (SELECT id_kursi FROM kursi WHERE id_pesawat = 1 AND nomor_kursi = '14C'),
      '1262145803422', 1420000.00, 'Digunakan',  7.00, 20.00, 'BP-GA313-1205-14C', '2026-12-05 07:45:22'),
( 3,  2, 2,  3,  6, (SELECT id_kursi FROM kursi WHERE id_pesawat = 2 AND nomor_kursi = '2A'),
      '1262150093571', 4350000.00, 'Digunakan', 10.00, 30.00, 'BP-GA420-1206-02A', '2026-12-05 19:20:33'),
( 4,  2, 3,  3,  6, (SELECT id_kursi FROM kursi WHERE id_pesawat = 2 AND nomor_kursi = '2C'),
      '1262150093572', 4350000.00, 'Digunakan', 10.00, 30.00, 'BP-GA420-1206-02C', '2026-12-05 19:22:05'),
( 5,  3, 4,  4,  7, (SELECT id_kursi FROM kursi WHERE id_pesawat = 3 AND nomor_kursi = '12A'),
      '1262158841107',  685000.00, 'Check-in',   7.00,  0.00, 'BP-QG800-1206-12A', '2026-12-06 09:20:14'),
( 6,  4, 6,  9, 13, (SELECT id_kursi FROM kursi WHERE id_pesawat = 2 AND nomor_kursi = '20A'),
      '1262161274883',  790000.00, 'Aktif',      7.00, 20.00, NULL, NULL),
( 7,  4, 7,  9, 13, (SELECT id_kursi FROM kursi WHERE id_pesawat = 2 AND nomor_kursi = '20B'),
      '1262161274884',  790000.00, 'Aktif',      7.00, 20.00, NULL, NULL),
( 8,  5, 5,  6, 10, (SELECT id_kursi FROM kursi WHERE id_pesawat = 5 AND nomor_kursi = '15F'),
      '8072164502917',  925000.00, 'Aktif',      7.00,  0.00, NULL, NULL),
( 9,  6, 8, 12, 18, (SELECT id_kursi FROM kursi WHERE id_pesawat = 5 AND nomor_kursi = '9A'),
      '8072170021358', 1480000.00, 'Menunggu',   7.00,  0.00, NULL, NULL),
(10,  7, 1,  8, 12, (SELECT id_kursi FROM kursi WHERE id_pesawat = 7 AND nomor_kursi = '20C'),
      '9902139917640', 1640000.00, 'Batal',      7.00, 20.00, NULL, NULL),
(11,  8, 2,  8, 12, (SELECT id_kursi FROM kursi WHERE id_pesawat = 7 AND nomor_kursi = '20C'),
      '9902151036295', 1640000.00, 'Aktif',      7.00, 20.00, NULL, NULL),
(12,  9, 9, 14, 21, (SELECT id_kursi FROM kursi WHERE id_pesawat = 6 AND nomor_kursi = '8D'),
      '8212148836072', 1390000.00, 'Batal',      7.00,  0.00, NULL, NULL),
(13, 10, 3, 10, 16, (SELECT id_kursi FROM kursi WHERE id_pesawat = 4 AND nomor_kursi = '2D'),
      '9882169038451', 2900000.00, 'Aktif',     10.00, 30.00, NULL, NULL);

-- ---------------------------------------------------------------------
-- 15. TIKET LAYANAN
-- ---------------------------------------------------------------------
INSERT INTO tiket_layanan (id_tiket, id_layanan, jumlah, harga_saat_pesan, berat_kg_saat_pesan) VALUES
(1, 1, 1, 150000.00, 10.00),
(5, 2, 1, 280000.00, 20.00),
(5, 7, 1,  35000.00, NULL),
(6, 6, 1,  50000.00, NULL),
(7, 6, 1,  50000.00, NULL),
(8, 8, 1,  75000.00, NULL),
(8, 7, 1,  35000.00, NULL);

-- ---------------------------------------------------------------------
-- 16. PEMBAYARAN
-- ---------------------------------------------------------------------
INSERT INTO pembayaran (id_pembayaran, id_pemesanan, metode, jumlah, waktu_bayar, status) VALUES
( 1,  1, 'Virtual Account', 2920000.00, '2026-11-20 14:40:02', 'Berhasil'),
( 2,  2, 'Kartu Kredit',    8700000.00, '2026-11-28 09:12:30', 'Berhasil'),
( 3,  3, 'E-Wallet',        1000000.00, '2026-12-01 20:47:55', 'Berhasil'),
( 4,  4, 'Transfer',        1680000.00, '2026-11-25 11:20:18', 'Berhasil'),
( 5,  5, 'Kartu Kredit',    1035000.00, '2026-11-30 16:25:41', 'Berhasil'),
( 6,  6, 'Virtual Account', 1480000.00, '2026-12-02 22:13:00', 'Menunggu'),
( 7,  7, 'E-Wallet',        1640000.00, '2026-11-18 08:05:12', 'Berhasil'),
( 8,  8, 'Virtual Account', 1640000.00, '2026-11-23 13:02:44', 'Berhasil'),
( 9,  9, 'Transfer',        1390000.00, '2026-11-27 15:40:09', 'Berhasil'),
(10, 10, 'Kartu Kredit',    2900000.00, '2026-12-03 19:50:27', 'Berhasil');

-- ---------------------------------------------------------------------
-- 17. REFUND (dengan kategori_refund & persentase_potongan)
-- ---------------------------------------------------------------------
INSERT INTO refund
    (id_refund, id_tiket, id_pembayaran, jumlah_refund, alasan,
     tanggal_pengajuan, tanggal_diproses, status_refund, kategori_refund, persentase_potongan)
VALUES
(1, 10, 7, 1148000.00, 'Pembatalan oleh penumpang, dikenakan potongan biaya 30%',
    '2026-11-22 10:15:00', '2026-11-24 09:30:00', 'Selesai',   'PERMINTAAN_SENDIRI',  30.00),
(2, 12, 9, 1390000.00, 'Penerbangan dibatalkan oleh maskapai',
    '2026-12-04 08:00:00', '2026-12-05 11:00:00', 'Disetujui', 'PEMBATALAN_MASKAPAI',  0.00);

-- ---------------------------------------------------------------------
-- 18. SINKRONISASI SEQUENCE
-- ---------------------------------------------------------------------
DO $$
DECLARE
    r   record;
    seq text;
BEGIN
    FOR r IN
        SELECT * FROM (VALUES
            ('bandara',          'id_bandara'),
            ('maskapai',         'id_maskapai'),
            ('pesawat',          'id_pesawat'),
            ('kelas_kabin',      'id_kelas'),
            ('kursi',            'id_kursi'),
            ('rute',             'id_rute'),
            ('penerbangan',      'id_penerbangan'),
            ('tarif',            'id_tarif'),
            ('pengguna',         'id_pengguna'),
            ('pelanggan',        'id_pelanggan'),
            ('penumpang',        'id_penumpang'),
            ('pemesanan',        'id_pemesanan'),
            ('layanan_tambahan', 'id_layanan'),
            ('tiket',            'id_tiket'),
            ('pembayaran',       'id_pembayaran'),
            ('refund',           'id_refund'),
            ('notifikasi',       'id_notifikasi'),
            ('audit_logs',       'id_audit')
        ) AS t (tbl, col)
    LOOP
        seq := pg_get_serial_sequence(r.tbl, r.col);
        IF seq IS NOT NULL THEN
            EXECUTE format(
                'SELECT setval(%L, COALESCE((SELECT MAX(%I) FROM %I), 1), (SELECT MAX(%I) FROM %I) IS NOT NULL)',
                seq, r.col, r.tbl, r.col, r.tbl);
        END IF;
    END LOOP;
END $$;
