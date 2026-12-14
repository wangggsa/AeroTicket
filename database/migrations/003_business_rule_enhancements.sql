-- =====================================================================
-- AeroTiket Migration 003: Penguatan Business Rules (BR-04, BR-12,
-- BR-14, BR-16, BR-26), Kebijakan Potongan Refund, & Index Performa
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. BR-04 & BR-26: Validasi Jadwal Pesawat Tidak Tumpang Tindih
--    dan Prefix Nomor Penerbangan Sesuai Kode IATA Maskapai
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_validasi_penerbangan()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_kode_maskapai CHAR(2);
    v_bentrok INT;
BEGIN
    -- Kunci baris pesawat agar pengecekan jadwal serentak aman (race-safe)
    SELECT m.kode_iata
      INTO v_kode_maskapai
      FROM pesawat p
      JOIN maskapai m ON m.id_maskapai = p.id_maskapai
     WHERE p.id_pesawat = NEW.id_pesawat
     FOR UPDATE OF p;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pesawat % tidak ditemukan.', NEW.id_pesawat;
    END IF;

    -- BR-26: 2 karakter awal no_penerbangan harus cocok dengan kode IATA maskapai
    IF LEFT(NEW.no_penerbangan, 2) <> v_kode_maskapai THEN
        RAISE EXCEPTION 'Kode maskapai pada nomor penerbangan (%) tidak sesuai dengan maskapai pesawat (%).',
            NEW.no_penerbangan, v_kode_maskapai;
    END IF;

    -- BR-04: Penerbangan non-Dibatalkan tidak boleh overlap waktu pada pesawat yang sama
    IF NEW.status <> 'Dibatalkan' THEN
        SELECT id_penerbangan
          INTO v_bentrok
          FROM penerbangan
         WHERE id_pesawat = NEW.id_pesawat
           AND status <> 'Dibatalkan'
           AND id_penerbangan IS DISTINCT FROM NEW.id_penerbangan
           AND waktu_berangkat < NEW.waktu_tiba
           AND waktu_tiba > NEW.waktu_berangkat
         LIMIT 1;

        IF FOUND THEN
            RAISE EXCEPTION 'Jadwal pesawat tumpang tindih dengan penerbangan ID %.', v_bentrok;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validasi_penerbangan
BEFORE INSERT OR UPDATE OF id_pesawat, no_penerbangan, waktu_berangkat, waktu_tiba, status
ON penerbangan
FOR EACH ROW
EXECUTE FUNCTION fn_validasi_penerbangan();

-- ---------------------------------------------------------------------
-- 2. BR-12: Validasi Kuota Tarif Terhadap Kursi Pesawat & Tiket Aktif
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_validasi_tarif()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_id_pesawat INT;
    v_jumlah_kursi_kelas BIGINT;
    v_tiket_terpakai BIGINT;
BEGIN
    SELECT id_pesawat
      INTO v_id_pesawat
      FROM penerbangan
     WHERE id_penerbangan = NEW.id_penerbangan;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Penerbangan % tidak ditemukan.', NEW.id_penerbangan;
    END IF;

    SELECT COUNT(*)
      INTO v_jumlah_kursi_kelas
      FROM kursi
     WHERE id_pesawat = v_id_pesawat
       AND id_kelas = NEW.id_kelas;

    IF NEW.kuota_kursi > v_jumlah_kursi_kelas THEN
        RAISE EXCEPTION 'Kuota kursi tarif (%) melebihi jumlah kursi fisik kelas tersebut pada pesawat (%).',
            NEW.kuota_kursi, v_jumlah_kursi_kelas;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        SELECT COUNT(*)
          INTO v_tiket_terpakai
          FROM tiket
         WHERE id_tarif = NEW.id_tarif
           AND status_tiket <> 'Batal';

        IF NEW.kuota_kursi < v_tiket_terpakai THEN
            RAISE EXCEPTION 'Kuota kursi (%) tidak dapat lebih kecil dari jumlah tiket aktif (%).',
                NEW.kuota_kursi, v_tiket_terpakai;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validasi_tarif
BEFORE INSERT OR UPDATE OF id_penerbangan, id_kelas, kuota_kursi
ON tarif
FOR EACH ROW
EXECUTE FUNCTION fn_validasi_tarif();

-- ---------------------------------------------------------------------
-- 3. BR-14 & BR-16: Batas Waktu Pembayaran, Status Tiket 'Menunggu',
--    dan Konsistensi Status Pemesanan Lunas vs Pembayaran Berhasil
-- ---------------------------------------------------------------------
ALTER TABLE pemesanan
    ADD COLUMN batas_waktu_bayar TIMESTAMP;

ALTER TABLE tiket
    DROP CONSTRAINT chk_tiket_status,
    ADD CONSTRAINT chk_tiket_status
        CHECK (status_tiket IN ('Menunggu', 'Aktif', 'Check-in', 'Digunakan', 'Batal'));

ALTER TABLE tiket
    DROP CONSTRAINT chk_tiket_checkin_data,
    ADD CONSTRAINT chk_tiket_checkin_data
        CHECK (
            (status_tiket IN ('Check-in', 'Digunakan')
             AND kode_boarding_pass IS NOT NULL
             AND waktu_check_in IS NOT NULL)
            OR (status_tiket IN ('Menunggu', 'Aktif')
                AND kode_boarding_pass IS NULL
                AND waktu_check_in IS NULL)
            OR status_tiket = 'Batal'
        );

CREATE OR REPLACE FUNCTION fn_validasi_status_pemesanan()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_pembayaran_valid BOOLEAN;
BEGIN
    IF NEW.status = 'Lunas' AND (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM 'Lunas') THEN
        SELECT EXISTS (
            SELECT 1
              FROM pembayaran
             WHERE id_pemesanan = NEW.id_pemesanan
               AND status = 'Berhasil'
               AND jumlah = NEW.total_tagihan
        ) INTO v_pembayaran_valid;

        IF NOT v_pembayaran_valid THEN
            RAISE EXCEPTION 'Pemesanan tidak dapat berstatus Lunas tanpa pembayaran Berhasil sebesar total tagihan (%).',
                NEW.total_tagihan;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validasi_status_pemesanan
BEFORE UPDATE OF status
ON pemesanan
FOR EACH ROW
EXECUTE FUNCTION fn_validasi_status_pemesanan();

CREATE OR REPLACE FUNCTION fn_validasi_aktivasi_tiket()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_status_pemesanan VARCHAR(15);
BEGIN
    IF NEW.status_tiket IN ('Aktif', 'Check-in', 'Digunakan') THEN
        SELECT status
          INTO v_status_pemesanan
          FROM pemesanan
         WHERE id_pemesanan = NEW.id_pemesanan;

        IF v_status_pemesanan <> 'Lunas' THEN
            RAISE EXCEPTION 'Tiket berstatus % hanya berlaku untuk pemesanan yang sudah Lunas (status saat ini: %).',
                NEW.status_tiket, v_status_pemesanan;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validasi_aktivasi_tiket
BEFORE INSERT OR UPDATE OF status_tiket, id_pemesanan
ON tiket
FOR EACH ROW
EXECUTE FUNCTION fn_validasi_aktivasi_tiket();

-- ---------------------------------------------------------------------
-- 4. Kebijakan Potongan Refund (Maskapai Batal 0%, Telat 10%, Sendiri 30%)
-- ---------------------------------------------------------------------
ALTER TABLE refund
    ADD COLUMN kategori_refund VARCHAR(30) NOT NULL DEFAULT 'PERMINTAAN_SENDIRI',
    ADD COLUMN persentase_potongan DECIMAL(5,2) NOT NULL DEFAULT 30.00,
    ADD CONSTRAINT chk_refund_kategori
        CHECK (kategori_refund IN ('PEMBATALAN_MASKAPAI', 'KETERLAMBATAN', 'PERMINTAAN_SENDIRI')),
    ADD CONSTRAINT chk_refund_potongan
        CHECK (persentase_potongan >= 0 AND persentase_potongan <= 100);

-- ---------------------------------------------------------------------
-- 5. Index Performa untuk Pencarian Jadwal, Pemesanan, dan Pembayaran
-- ---------------------------------------------------------------------
CREATE INDEX idx_penerbangan_waktu_berangkat ON penerbangan(waktu_berangkat);
CREATE INDEX idx_penerbangan_rute_status ON penerbangan(id_rute, status);
CREATE INDEX idx_tiket_pemesanan ON tiket(id_pemesanan);
CREATE INDEX idx_pembayaran_pemesanan_status ON pembayaran(id_pemesanan, status);
