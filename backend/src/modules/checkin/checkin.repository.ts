import crypto from "crypto";
import { query, withTransaction } from "../../config/db";
import { ApiError } from "../../shared/errors";
import type { UserRole } from "../auth/auth.types";

function buildBoardingPassCode(noPenerbangan: string, nomorKursi: string): string {
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  const raw = `BP-${noPenerbangan}-${rand}-${nomorKursi}`;
  return raw.slice(0, 20);
}

export async function searchTicketsForStaff(q: string) {
  const pattern = `%${q}%`;
  const res = await query<{
    id_tiket: number;
    no_tiket: string;
    status_tiket: string;
    kode_boarding_pass: string | null;
    waktu_check_in: Date | null;
    kode_booking: string;
    status_pemesanan: string;
    nama_lengkap: string;
    nomor_kursi: string;
    no_penerbangan: string;
    waktu_berangkat: Date;
    status_penerbangan: string;
    asal_kode: string;
    tujuan_kode: string;
  }>(
    `SELECT t.id_tiket, t.no_tiket, t.status_tiket, t.kode_boarding_pass, t.waktu_check_in,
            m.kode_booking, m.status AS status_pemesanan,
            pn.nama_lengkap, ku.nomor_kursi,
            p.no_penerbangan, p.waktu_berangkat, p.status AS status_penerbangan,
            ba.kode_iata AS asal_kode, bt.kode_iata AS tujuan_kode
       FROM tiket t
       JOIN pemesanan m ON m.id_pemesanan = t.id_pemesanan
       JOIN penumpang pn ON pn.id_penumpang = t.id_penumpang
       JOIN kursi ku ON ku.id_kursi = t.id_kursi
       JOIN penerbangan p ON p.id_penerbangan = t.id_penerbangan
       JOIN rute r ON r.id_rute = p.id_rute
       JOIN bandara ba ON ba.id_bandara = r.id_bandara_asal
       JOIN bandara bt ON bt.id_bandara = r.id_bandara_tujuan
      WHERE t.no_tiket ILIKE $1
         OR m.kode_booking ILIKE $1
         OR pn.nama_lengkap ILIKE $1
      ORDER BY p.waktu_berangkat DESC, t.id_tiket
      LIMIT 30`,
    [pattern]
  );

  return res.rows.map((r) => ({
    idTiket: r.id_tiket,
    noTiket: r.no_tiket,
    statusTiket: r.status_tiket,
    kodeBoardingPass: r.kode_boarding_pass,
    waktuCheckIn: r.waktu_check_in ? r.waktu_check_in.toISOString() : null,
    kodeBooking: r.kode_booking,
    statusPemesanan: r.status_pemesanan,
    namaLengkap: r.nama_lengkap,
    nomorKursi: r.nomor_kursi,
    noPenerbangan: r.no_penerbangan,
    waktuBerangkat: r.waktu_berangkat.toISOString(),
    statusPenerbangan: r.status_penerbangan,
    asalKode: r.asal_kode,
    tujuanKode: r.tujuan_kode,
  }));
}

export async function performCheckin(params: {
  noTiket: string;
  actorRole: UserRole;
  actorIdPengguna: number;
  actorIdPelanggan: number | null;
}) {
  return withTransaction(async (client) => {
    const tRes = await client.query<{
      id_tiket: number;
      no_tiket: string;
      status_tiket: string;
      id_pelanggan: number;
      id_pengguna_pelanggan: number | null;
      status_pemesanan: string;
      kode_booking: string;
      no_penerbangan: string;
      status_penerbangan: string;
      nomor_kursi: string;
    }>(
      `SELECT t.id_tiket, t.no_tiket, t.status_tiket,
              m.id_pelanggan, pl.id_pengguna AS id_pengguna_pelanggan,
              m.status AS status_pemesanan, m.kode_booking,
              p.no_penerbangan, p.status AS status_penerbangan, ku.nomor_kursi
         FROM tiket t
         JOIN pemesanan m ON m.id_pemesanan = t.id_pemesanan
         JOIN pelanggan pl ON pl.id_pelanggan = m.id_pelanggan
         JOIN penerbangan p ON p.id_penerbangan = t.id_penerbangan
         JOIN kursi ku ON ku.id_kursi = t.id_kursi
        WHERE t.no_tiket = $1
        FOR UPDATE OF t`,
      [params.noTiket]
    );

    const row = tRes.rows[0];
    if (!row) {
      throw new ApiError(404, "Tiket tidak ditemukan.");
    }
    if (params.actorRole === "PELANGGAN" && row.id_pelanggan !== params.actorIdPelanggan) {
      throw new ApiError(403, "Anda tidak memiliki izin melakukan check-in untuk tiket ini.");
    }
    if (row.status_pemesanan !== "Lunas") {
      throw new ApiError(409, "Check-in hanya dapat dilakukan untuk pemesanan yang sudah Lunas.");
    }
    if (row.status_tiket !== "Aktif") {
      throw new ApiError(
        409,
        `Tiket berstatus ${row.status_tiket} tidak memenuhi syarat untuk check-in.`
      );
    }
    if (!["Terjadwal", "Tertunda"].includes(row.status_penerbangan)) {
      throw new ApiError(
        409,
        `Penerbangan berstatus ${row.status_penerbangan} tidak dapat melakukan check-in.`
      );
    }

    const kodeBoardingPass = buildBoardingPassCode(row.no_penerbangan, row.nomor_kursi);
    const updRes = await client.query<{
      kode_boarding_pass: string;
      waktu_check_in: Date;
      status_tiket: string;
    }>(
      `UPDATE tiket
          SET status_tiket = 'Check-in',
              kode_boarding_pass = $1,
              waktu_check_in = CURRENT_TIMESTAMP
        WHERE id_tiket = $2
        RETURNING kode_boarding_pass, waktu_check_in, status_tiket`,
      [kodeBoardingPass, row.id_tiket]
    );

    if (row.id_pengguna_pelanggan) {
      await client.query(
        `INSERT INTO notifikasi (id_pengguna, judul, pesan, kategori, referensi_kode)
         VALUES ($1, 'Check-in Berhasil', $2, 'CHECK_IN', $3)`,
        [
          row.id_pengguna_pelanggan,
          `Check-in tiket ${row.no_tiket} (${row.no_penerbangan}) berhasil. Kode Boarding Pass: ${kodeBoardingPass}.`,
          row.no_tiket,
        ]
      );
    }

    await client.query(
      `INSERT INTO audit_logs (id_pengguna, aksi, entitas, id_entitas, ringkasan)
       VALUES ($1, 'CHECK_IN_TIKET', 'tiket', $2, $3)`,
      [
        params.actorIdPengguna,
        String(row.id_tiket),
        `Check-in tiket ${row.no_tiket} (${kodeBoardingPass})`,
      ]
    );

    return {
      noTiket: row.no_tiket,
      kodeBoardingPass: updRes.rows[0].kode_boarding_pass,
      waktuCheckIn: updRes.rows[0].waktu_check_in.toISOString(),
      statusTiket: updRes.rows[0].status_tiket,
    };
  });
}

export async function markTicketBoarded(noTiket: string, actorIdPengguna: number) {
  return withTransaction(async (client) => {
    const tRes = await client.query<{ id_tiket: number; status_tiket: string }>(
      `SELECT id_tiket, status_tiket FROM tiket WHERE no_tiket = $1 FOR UPDATE`,
      [noTiket]
    );
    const row = tRes.rows[0];
    if (!row) {
      throw new ApiError(404, "Tiket tidak ditemukan.");
    }
    if (row.status_tiket !== "Check-in") {
      throw new ApiError(409, "Hanya tiket berstatus Check-in yang dapat ditandai Digunakan.");
    }

    await client.query(`UPDATE tiket SET status_tiket = 'Digunakan' WHERE id_tiket = $1`, [
      row.id_tiket,
    ]);

    await client.query(
      `INSERT INTO audit_logs (id_pengguna, aksi, entitas, id_entitas, ringkasan)
       VALUES ($1, 'BOARDING_TIKET', 'tiket', $2, $3)`,
      [actorIdPengguna, String(row.id_tiket), `Tiket ${noTiket} ditandai Digunakan (boarding)`]
    );

    return { noTiket, statusTiket: "Digunakan" };
  });
}

export async function getBoardingPass(
  noTiket: string,
  actorRole: UserRole,
  actorIdPelanggan: number | null
) {
  const res = await query<{
    no_tiket: string;
    status_tiket: string;
    kode_boarding_pass: string | null;
    waktu_check_in: Date | null;
    id_pelanggan: number;
    kode_booking: string;
    nama_lengkap: string;
    nomor_kursi: string;
    nama_kelas: string;
    no_penerbangan: string;
    nama_maskapai: string;
    waktu_berangkat: Date;
    waktu_tiba: Date;
    terminal_keberangkatan: string | null;
    gate_keberangkatan: string | null;
    asal_kode: string;
    asal_kota: string;
    tujuan_kode: string;
    tujuan_kota: string;
  }>(
    `SELECT t.no_tiket, t.status_tiket, t.kode_boarding_pass, t.waktu_check_in,
            m.id_pelanggan, m.kode_booking, pn.nama_lengkap, ku.nomor_kursi, kk.nama_kelas,
            p.no_penerbangan, mk.nama_maskapai, p.waktu_berangkat, p.waktu_tiba,
            p.terminal_keberangkatan, p.gate_keberangkatan,
            ba.kode_iata AS asal_kode, ba.kota AS asal_kota,
            bt.kode_iata AS tujuan_kode, bt.kota AS tujuan_kota
       FROM tiket t
       JOIN pemesanan m ON m.id_pemesanan = t.id_pemesanan
       JOIN penumpang pn ON pn.id_penumpang = t.id_penumpang
       JOIN kursi ku ON ku.id_kursi = t.id_kursi
       JOIN kelas_kabin kk ON kk.id_kelas = ku.id_kelas
       JOIN penerbangan p ON p.id_penerbangan = t.id_penerbangan
       JOIN pesawat ps ON ps.id_pesawat = p.id_pesawat
       JOIN maskapai mk ON mk.id_maskapai = ps.id_maskapai
       JOIN rute r ON r.id_rute = p.id_rute
       JOIN bandara ba ON ba.id_bandara = r.id_bandara_asal
       JOIN bandara bt ON bt.id_bandara = r.id_bandara_tujuan
      WHERE t.no_tiket = $1
      LIMIT 1`,
    [noTiket]
  );

  const r = res.rows[0];
  if (!r) return null;
  if (actorRole === "PELANGGAN" && r.id_pelanggan !== actorIdPelanggan) {
    throw new ApiError(403, "Anda tidak memiliki akses ke boarding pass ini.");
  }
  if (!["Check-in", "Digunakan"].includes(r.status_tiket) || !r.kode_boarding_pass) {
    throw new ApiError(409, "Boarding pass hanya tersedia setelah tiket selesai check-in.");
  }

  return {
    noTiket: r.no_tiket,
    statusTiket: r.status_tiket,
    kodeBoardingPass: r.kode_boarding_pass,
    waktuCheckIn: r.waktu_check_in ? r.waktu_check_in.toISOString() : null,
    kodeBooking: r.kode_booking,
    namaLengkap: r.nama_lengkap,
    nomorKursi: r.nomor_kursi,
    namaKelas: r.nama_kelas,
    noPenerbangan: r.no_penerbangan,
    namaMaskapai: r.nama_maskapai,
    waktuBerangkat: r.waktu_berangkat.toISOString(),
    waktuTiba: r.waktu_tiba.toISOString(),
    terminalKeberangkatan: r.terminal_keberangkatan,
    gateKeberangkatan: r.gate_keberangkatan,
    asal: { kodeIata: r.asal_kode, kota: r.asal_kota },
    tujuan: { kodeIata: r.tujuan_kode, kota: r.tujuan_kota },
  };
}
