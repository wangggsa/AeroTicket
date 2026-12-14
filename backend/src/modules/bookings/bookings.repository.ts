import crypto from "crypto";
import { query, withTransaction } from "../../config/db";
import { ApiError } from "../../shared/errors";
import type { BookingCreatedResult, CreatedTicketSummary } from "./bookings.types";
import type { CreateBookingInput } from "./bookings.validator";

function generatePnrCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return code;
}

function generateTicketNumber(): string {
  let digits = "";
  for (let i = 0; i < 13; i++) {
    digits += String(crypto.randomInt(0, 10));
  }
  return digits;
}

export async function createBooking(
  idPelanggan: number,
  idPengguna: number,
  input: CreateBookingInput
): Promise<BookingCreatedResult> {
  return withTransaction(async (client) => {
    const tarifRes = await client.query<{
      id_tarif: number;
      id_penerbangan: number;
      harga: string;
      status_penerbangan: string;
      no_penerbangan: string;
    }>(
      `SELECT t.id_tarif, t.id_penerbangan, t.harga, p.status AS status_penerbangan, p.no_penerbangan
         FROM tarif t
         JOIN penerbangan p ON p.id_penerbangan = t.id_penerbangan
        WHERE t.id_tarif = $1 AND t.id_penerbangan = $2
        FOR UPDATE OF t`,
      [input.idTarif, input.idPenerbangan]
    );

    const tarif = tarifRes.rows[0];
    if (!tarif) {
      throw new ApiError(404, "Tarif atau penerbangan tidak ditemukan.");
    }
    if (!["Terjadwal", "Tertunda"].includes(tarif.status_penerbangan)) {
      throw new ApiError(409, "Penerbangan tidak tersedia untuk pemesanan.");
    }

    const hargaTiket = Number(tarif.harga);

    // Kumpulkan seluruh layanan tambahan unik yang diminta
    const allAddonIds = Array.from(new Set(input.penumpang.flatMap((p) => p.layananIds ?? [])));
    const addonPriceMap = new Map<number, number>();
    if (allAddonIds.length > 0) {
      const addonRes = await client.query<{ id_layanan: number; harga: string }>(
        `SELECT id_layanan, harga FROM layanan_tambahan WHERE id_layanan = ANY($1::int[])`,
        [allAddonIds]
      );
      for (const row of addonRes.rows) {
        addonPriceMap.set(row.id_layanan, Number(row.harga));
      }
      for (const id of allAddonIds) {
        if (!addonPriceMap.has(id)) {
          throw new ApiError(404, `Layanan tambahan ID ${id} tidak ditemukan.`);
        }
      }
    }

    let totalTagihan = hargaTiket * input.penumpang.length;
    for (const p of input.penumpang) {
      for (const idLayanan of p.layananIds ?? []) {
        totalTagihan += addonPriceMap.get(idLayanan) ?? 0;
      }
    }

    const kodeBooking = generatePnrCode();
    const pemesananRes = await client.query<{
      id_pemesanan: number;
      kode_booking: string;
      status: string;
      total_tagihan: string;
      batas_waktu_bayar: Date;
    }>(
      `INSERT INTO pemesanan (id_pelanggan, kode_booking, status, total_tagihan, batas_waktu_bayar)
       VALUES ($1, $2, 'Menunggu', $3, CURRENT_TIMESTAMP + INTERVAL '30 minutes')
       RETURNING id_pemesanan, kode_booking, status, total_tagihan, batas_waktu_bayar`,
      [idPelanggan, kodeBooking, totalTagihan]
    );
    const pemesanan = pemesananRes.rows[0];

    const createdTickets: CreatedTicketSummary[] = [];

    for (const p of input.penumpang) {
      const penumpangRes = await client.query<{ id_penumpang: number }>(
        `INSERT INTO penumpang (
           nama_lengkap, jenis_identitas, no_identitas, tanggal_lahir,
           kewarganegaraan, tanggal_kadaluarsa_identitas, negara_penerbit
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (no_identitas) DO UPDATE SET
           nama_lengkap = EXCLUDED.nama_lengkap,
           jenis_identitas = EXCLUDED.jenis_identitas,
           tanggal_lahir = EXCLUDED.tanggal_lahir,
           kewarganegaraan = EXCLUDED.kewarganegaraan,
           tanggal_kadaluarsa_identitas = EXCLUDED.tanggal_kadaluarsa_identitas,
           negara_penerbit = EXCLUDED.negara_penerbit
         RETURNING id_penumpang`,
        [
          p.namaLengkap,
          p.jenisIdentitas,
          p.noIdentitas,
          p.tanggalLahir,
          p.kewarganegaraan,
          p.tanggalKadaluarsaIdentitas ?? null,
          p.negaraPenerbit ?? null,
        ]
      );
      const idPenumpang = penumpangRes.rows[0].id_penumpang;

      const noTiket = generateTicketNumber();
      const tiketRes = await client.query<{
        id_tiket: number;
        no_tiket: string;
        harga_akhir: string;
        status_tiket: string;
      }>(
        `INSERT INTO tiket (
           id_pemesanan, id_penumpang, id_penerbangan, id_tarif, id_kursi,
           no_tiket, harga_akhir, status_tiket, bagasi_kabin_gratis_kg, bagasi_tercatat_gratis_kg
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'Menunggu', 0, 0)
         RETURNING id_tiket, no_tiket, harga_akhir, status_tiket`,
        [
          pemesanan.id_pemesanan,
          idPenumpang,
          input.idPenerbangan,
          input.idTarif,
          p.idKursi,
          noTiket,
          hargaTiket,
        ]
      );
      const tiket = tiketRes.rows[0];

      for (const idLayanan of p.layananIds ?? []) {
        await client.query(
          `INSERT INTO tiket_layanan (id_tiket, id_layanan, jumlah, harga_saat_pesan)
           VALUES ($1, $2, 1, $3)`,
          [tiket.id_tiket, idLayanan, addonPriceMap.get(idLayanan) ?? 0]
        );
      }

      createdTickets.push({
        idTiket: tiket.id_tiket,
        noTiket: tiket.no_tiket,
        namaPenumpang: p.namaLengkap,
        idKursi: p.idKursi,
        hargaAkhir: Number(tiket.harga_akhir),
        statusTiket: tiket.status_tiket,
      });
    }

    await client.query(
      `INSERT INTO notifikasi (id_pengguna, judul, pesan, kategori, referensi_kode)
       VALUES ($1, 'Pemesanan Dibuat', $2, 'PEMESANAN', $3)`,
      [
        idPengguna,
        `Pemesanan ${pemesanan.kode_booking} untuk ${tarif.no_penerbangan} menunggu pembayaran.`,
        pemesanan.kode_booking,
      ]
    );

    await client.query(
      `INSERT INTO audit_logs (id_pengguna, aksi, entitas, id_entitas, ringkasan)
       VALUES ($1, 'CREATE_BOOKING', 'pemesanan', $2, $3)`,
      [idPengguna, String(pemesanan.id_pemesanan), `Membuat pemesanan ${pemesanan.kode_booking}`]
    );

    return {
      idPemesanan: pemesanan.id_pemesanan,
      kodeBooking: pemesanan.kode_booking,
      status: pemesanan.status,
      totalTagihan: Number(pemesanan.total_tagihan),
      batasWaktuBayar: pemesanan.batas_waktu_bayar.toISOString(),
      tiket: createdTickets,
    };
  });
}

export async function listCustomerBookings(idPelanggan: number) {
  const res = await query<{
    id_pemesanan: number;
    kode_booking: string;
    tanggal_pesan: Date;
    status: string;
    total_tagihan: string;
    batas_waktu_bayar: Date | null;
    jumlah_tiket: string;
  }>(
    `SELECT m.id_pemesanan, m.kode_booking, m.tanggal_pesan, m.status, m.total_tagihan,
            m.batas_waktu_bayar, COUNT(t.id_tiket) AS jumlah_tiket
       FROM pemesanan m
       LEFT JOIN tiket t ON t.id_pemesanan = m.id_pemesanan
      WHERE m.id_pelanggan = $1
      GROUP BY m.id_pemesanan
      ORDER BY m.tanggal_pesan DESC`,
    [idPelanggan]
  );
  return res.rows.map((r) => ({
    idPemesanan: r.id_pemesanan,
    kodeBooking: r.kode_booking,
    tanggalPesan: r.tanggal_pesan.toISOString(),
    status: r.status,
    totalTagihan: Number(r.total_tagihan),
    batasWaktuBayar: r.batas_waktu_bayar ? r.batas_waktu_bayar.toISOString() : null,
    jumlahTiket: Number(r.jumlah_tiket),
  }));
}

export async function getCustomerBookingByCode(kodeBooking: string, idPelanggan: number) {
  const mRes = await query<{
    id_pemesanan: number;
    id_pelanggan: number;
    kode_booking: string;
    tanggal_pesan: Date;
    status: string;
    total_tagihan: string;
    batas_waktu_bayar: Date | null;
  }>(
    `SELECT id_pemesanan, id_pelanggan, kode_booking, tanggal_pesan, status, total_tagihan, batas_waktu_bayar
       FROM pemesanan
      WHERE kode_booking = $1
      LIMIT 1`,
    [kodeBooking.toUpperCase()]
  );

  const m = mRes.rows[0];
  if (!m) return null;
  if (m.id_pelanggan !== idPelanggan) {
    throw new ApiError(403, "Anda tidak memiliki akses ke pemesanan ini.");
  }

  const [tiketRes, payRes] = await Promise.all([
    query<{
      id_tiket: number;
      no_tiket: string;
      harga_akhir: string;
      status_tiket: string;
      kode_boarding_pass: string | null;
      waktu_check_in: Date | null;
      nama_lengkap: string;
      nomor_kursi: string;
      no_penerbangan: string;
      waktu_berangkat: Date;
      asal_kode: string;
      tujuan_kode: string;
    }>(
      `SELECT t.id_tiket, t.no_tiket, t.harga_akhir, t.status_tiket,
              t.kode_boarding_pass, t.waktu_check_in,
              pn.nama_lengkap, ku.nomor_kursi, p.no_penerbangan, p.waktu_berangkat,
              ba.kode_iata AS asal_kode, bt.kode_iata AS tujuan_kode
         FROM tiket t
         JOIN penumpang pn ON pn.id_penumpang = t.id_penumpang
         JOIN kursi ku ON ku.id_kursi = t.id_kursi
         JOIN penerbangan p ON p.id_penerbangan = t.id_penerbangan
         JOIN rute r ON r.id_rute = p.id_rute
         JOIN bandara ba ON ba.id_bandara = r.id_bandara_asal
         JOIN bandara bt ON bt.id_bandara = r.id_bandara_tujuan
        WHERE t.id_pemesanan = $1
        ORDER BY t.id_tiket`,
      [m.id_pemesanan]
    ),
    query<{
      id_pembayaran: number;
      metode: string;
      jumlah: string;
      waktu_bayar: Date;
      status: string;
    }>(
      `SELECT id_pembayaran, metode, jumlah, waktu_bayar, status
         FROM pembayaran
        WHERE id_pemesanan = $1
        ORDER BY waktu_bayar DESC`,
      [m.id_pemesanan]
    ),
  ]);

  return {
    idPemesanan: m.id_pemesanan,
    kodeBooking: m.kode_booking,
    tanggalPesan: m.tanggal_pesan.toISOString(),
    status: m.status,
    totalTagihan: Number(m.total_tagihan),
    batasWaktuBayar: m.batas_waktu_bayar ? m.batas_waktu_bayar.toISOString() : null,
    tiket: tiketRes.rows.map((t) => ({
      idTiket: t.id_tiket,
      noTiket: t.no_tiket,
      hargaAkhir: Number(t.harga_akhir),
      statusTiket: t.status_tiket,
      kodeBoardingPass: t.kode_boarding_pass,
      waktuCheckIn: t.waktu_check_in ? t.waktu_check_in.toISOString() : null,
      namaLengkap: t.nama_lengkap,
      nomorKursi: t.nomor_kursi,
      noPenerbangan: t.no_penerbangan,
      waktuBerangkat: t.waktu_berangkat.toISOString(),
      asalKode: t.asal_kode,
      tujuanKode: t.tujuan_kode,
    })),
    pembayaran: payRes.rows.map((p) => ({
      idPembayaran: p.id_pembayaran,
      metode: p.metode,
      jumlah: Number(p.jumlah),
      waktuBayar: p.waktu_bayar.toISOString(),
      status: p.status,
    })),
  };
}
