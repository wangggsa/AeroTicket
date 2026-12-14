import { query } from "../../config/db";
import type { FlightMeta, FlightSearchItem } from "./flights.types";
import type { FlightSearchQuery } from "./flights.validator";

interface FlightSearchRow {
  id_penerbangan: number;
  no_penerbangan: string;
  id_tarif: number;
  id_kelas: number;
  nama_kelas: string;
  harga: string;
  kuota_kursi: number;
  sisa_kuota: string;
  bagasi_kabin_kg: string;
  bagasi_tercatat_kg: string;
  waktu_berangkat: Date;
  waktu_tiba: Date;
  status: string;
  terminal_keberangkatan: string | null;
  gate_keberangkatan: string | null;
  asal_kode: string;
  asal_nama: string;
  asal_kota: string;
  tujuan_kode: string;
  tujuan_nama: string;
  tujuan_kota: string;
  maskapai_kode: string;
  nama_maskapai: string;
  tipe_pesawat: string;
}

function mapFlightRow(r: FlightSearchRow): FlightSearchItem {
  return {
    idPenerbangan: r.id_penerbangan,
    noPenerbangan: r.no_penerbangan,
    idTarif: r.id_tarif,
    idKelas: r.id_kelas,
    namaKelas: r.nama_kelas,
    harga: Number(r.harga),
    kuotaKursi: r.kuota_kursi,
    sisaKuota: Number(r.sisa_kuota),
    bagasiKabinKg: Number(r.bagasi_kabin_kg),
    bagasiTercatatKg: Number(r.bagasi_tercatat_kg),
    waktuBerangkat: r.waktu_berangkat.toISOString(),
    waktuTiba: r.waktu_tiba.toISOString(),
    status: r.status,
    terminalKeberangkatan: r.terminal_keberangkatan,
    gateKeberangkatan: r.gate_keberangkatan,
    asal: {
      kodeIata: r.asal_kode,
      namaBandara: r.asal_nama,
      kota: r.asal_kota,
    },
    tujuan: {
      kodeIata: r.tujuan_kode,
      namaBandara: r.tujuan_nama,
      kota: r.tujuan_kota,
    },
    maskapai: {
      kodeIata: r.maskapai_kode,
      namaMaskapai: r.nama_maskapai,
    },
    pesawat: {
      tipePesawat: r.tipe_pesawat,
    },
  };
}

export async function getFlightMeta(): Promise<FlightMeta> {
  const [bandaraRes, maskapaiRes, kelasRes] = await Promise.all([
    query<{ id_bandara: number; kode_iata: string; nama_bandara: string; kota: string }>(
      `SELECT id_bandara, kode_iata, nama_bandara, kota FROM bandara ORDER BY kota, kode_iata`
    ),
    query<{ id_maskapai: number; kode_iata: string; nama_maskapai: string }>(
      `SELECT id_maskapai, kode_iata, nama_maskapai FROM maskapai ORDER BY nama_maskapai`
    ),
    query<{ id_kelas: number; nama_kelas: string }>(
      `SELECT id_kelas, nama_kelas FROM kelas_kabin ORDER BY id_kelas`
    ),
  ]);

  return {
    bandara: bandaraRes.rows.map((b) => ({
      idBandara: b.id_bandara,
      kodeIata: b.kode_iata,
      namaBandara: b.nama_bandara,
      kota: b.kota,
    })),
    maskapai: maskapaiRes.rows.map((m) => ({
      idMaskapai: m.id_maskapai,
      kodeIata: m.kode_iata,
      namaMaskapai: m.nama_maskapai,
    })),
    kelasKabin: kelasRes.rows.map((k) => ({
      idKelas: k.id_kelas,
      namaKelas: k.nama_kelas,
    })),
  };
}

export async function searchFlights(filters: FlightSearchQuery): Promise<FlightSearchItem[]> {
  const conditions: string[] = ["p.status IN ('Terjadwal', 'Tertunda')"];
  const params: unknown[] = [];

  if (filters.asal) {
    params.push(filters.asal);
    conditions.push(`ba.kode_iata = $${params.length}`);
  }
  if (filters.tujuan) {
    params.push(filters.tujuan);
    conditions.push(`bt.kode_iata = $${params.length}`);
  }
  if (filters.tanggal) {
    params.push(filters.tanggal);
    conditions.push(`DATE(p.waktu_berangkat) = $${params.length}::date`);
  }
  if (filters.maskapai) {
    params.push(filters.maskapai);
    conditions.push(`m.kode_iata = $${params.length}`);
  }
  if (filters.kelas !== undefined) {
    params.push(filters.kelas);
    conditions.push(`t.id_kelas = $${params.length}`);
  }
  if (filters.hargaMin !== undefined) {
    params.push(filters.hargaMin);
    conditions.push(`t.harga >= $${params.length}`);
  }
  if (filters.hargaMax !== undefined) {
    params.push(filters.hargaMax);
    conditions.push(`t.harga <= $${params.length}`);
  }
  if (filters.waktu === "pagi") {
    conditions.push(`EXTRACT(HOUR FROM p.waktu_berangkat) BETWEEN 0 AND 11`);
  } else if (filters.waktu === "siang") {
    conditions.push(`EXTRACT(HOUR FROM p.waktu_berangkat) BETWEEN 12 AND 17`);
  } else if (filters.waktu === "malam") {
    conditions.push(`EXTRACT(HOUR FROM p.waktu_berangkat) BETWEEN 18 AND 23`);
  }

  params.push(filters.penumpang);
  const penumpangParamIdx = params.length;

  const orderBy =
    filters.urutkan === "harga_asc"
      ? "t.harga ASC, p.waktu_berangkat ASC"
      : filters.urutkan === "harga_desc"
        ? "t.harga DESC, p.waktu_berangkat ASC"
        : "p.waktu_berangkat ASC, t.harga ASC";

  const sql = `
    SELECT p.id_penerbangan, p.no_penerbangan, t.id_tarif, t.id_kelas, k.nama_kelas,
           t.harga, t.kuota_kursi,
           (t.kuota_kursi - COUNT(ti.id_tiket)) AS sisa_kuota,
           t.bagasi_kabin_kg, t.bagasi_tercatat_kg,
           p.waktu_berangkat, p.waktu_tiba, p.status,
           p.terminal_keberangkatan, p.gate_keberangkatan,
           ba.kode_iata AS asal_kode, ba.nama_bandara AS asal_nama, ba.kota AS asal_kota,
           bt.kode_iata AS tujuan_kode, bt.nama_bandara AS tujuan_nama, bt.kota AS tujuan_kota,
           m.kode_iata AS maskapai_kode, m.nama_maskapai, ps.tipe_pesawat
      FROM penerbangan p
      JOIN rute r ON r.id_rute = p.id_rute
      JOIN bandara ba ON ba.id_bandara = r.id_bandara_asal
      JOIN bandara bt ON bt.id_bandara = r.id_bandara_tujuan
      JOIN pesawat ps ON ps.id_pesawat = p.id_pesawat
      JOIN maskapai m ON m.id_maskapai = ps.id_maskapai
      JOIN tarif t ON t.id_penerbangan = p.id_penerbangan
      JOIN kelas_kabin k ON k.id_kelas = t.id_kelas
      LEFT JOIN tiket ti ON ti.id_tarif = t.id_tarif AND ti.status_tiket <> 'Batal'
     WHERE ${conditions.join(" AND ")}
     GROUP BY p.id_penerbangan, t.id_tarif, k.nama_kelas, ba.id_bandara, bt.id_bandara, m.id_maskapai, ps.id_pesawat
    HAVING (t.kuota_kursi - COUNT(ti.id_tiket)) >= $${penumpangParamIdx}
     ORDER BY ${orderBy}
  `;

  const res = await query<FlightSearchRow>(sql, params);
  return res.rows.map(mapFlightRow);
}

export interface SeatMapItem {
  idKursi: number;
  nomorKursi: string;
  tersedia: boolean;
}

export async function getFlightSeats(
  idPenerbangan: number,
  idTarif: number
): Promise<{
  flight: {
    idPenerbangan: number;
    noPenerbangan: string;
    namaKelas: string;
    harga: number;
    asalKode: string;
    tujuanKode: string;
    waktuBerangkat: string;
  } | null;
  seats: SeatMapItem[];
}> {
  const flightRes = await query<{
    id_penerbangan: number;
    no_penerbangan: string;
    id_pesawat: number;
    id_kelas: number;
    nama_kelas: string;
    harga: string;
    asal_kode: string;
    tujuan_kode: string;
    waktu_berangkat: Date;
  }>(
    `SELECT p.id_penerbangan, p.no_penerbangan, p.id_pesawat, t.id_kelas, k.nama_kelas,
            t.harga, ba.kode_iata AS asal_kode, bt.kode_iata AS tujuan_kode, p.waktu_berangkat
       FROM penerbangan p
       JOIN tarif t ON t.id_penerbangan = p.id_penerbangan
       JOIN kelas_kabin k ON k.id_kelas = t.id_kelas
       JOIN rute r ON r.id_rute = p.id_rute
       JOIN bandara ba ON ba.id_bandara = r.id_bandara_asal
       JOIN bandara bt ON bt.id_bandara = r.id_bandara_tujuan
      WHERE p.id_penerbangan = $1 AND t.id_tarif = $2
      LIMIT 1`,
    [idPenerbangan, idTarif]
  );

  const fl = flightRes.rows[0];
  if (!fl) {
    return { flight: null, seats: [] };
  }

  const seatsRes = await query<{
    id_kursi: number;
    nomor_kursi: string;
    tersedia: boolean;
  }>(
    `SELECT ku.id_kursi, ku.nomor_kursi,
            NOT EXISTS (
              SELECT 1 FROM tiket ti
               WHERE ti.id_penerbangan = $1
                 AND ti.id_kursi = ku.id_kursi
                 AND ti.status_tiket <> 'Batal'
            ) AS tersedia
       FROM kursi ku
      WHERE ku.id_pesawat = $2 AND ku.id_kelas = $3
      ORDER BY (REGEXP_REPLACE(ku.nomor_kursi, '[^0-9]', '', 'g'))::int,
               REGEXP_REPLACE(ku.nomor_kursi, '[0-9]', '', 'g')`,
    [idPenerbangan, fl.id_pesawat, fl.id_kelas]
  );

  return {
    flight: {
      idPenerbangan: fl.id_penerbangan,
      noPenerbangan: fl.no_penerbangan,
      namaKelas: fl.nama_kelas,
      harga: Number(fl.harga),
      asalKode: fl.asal_kode,
      tujuanKode: fl.tujuan_kode,
      waktuBerangkat: fl.waktu_berangkat.toISOString(),
    },
    seats: seatsRes.rows.map((s) => ({
      idKursi: s.id_kursi,
      nomorKursi: s.nomor_kursi,
      tersedia: s.tersedia,
    })),
  };
}

export async function listPublicAddons(): Promise<
  Array<{
    idLayanan: number;
    namaLayanan: string;
    harga: number;
    kategoriLayanan: string;
    beratKg: number | null;
    deskripsi: string | null;
  }>
> {
  const res = await query<{
    id_layanan: number;
    nama_layanan: string;
    harga: string;
    kategori_layanan: string;
    berat_kg: string | null;
    deskripsi: string | null;
  }>(
    `SELECT id_layanan, nama_layanan, harga, kategori_layanan, berat_kg, deskripsi
       FROM layanan_tambahan
      ORDER BY id_layanan`
  );
  return res.rows.map((r) => ({
    idLayanan: r.id_layanan,
    namaLayanan: r.nama_layanan,
    harga: Number(r.harga),
    kategoriLayanan: r.kategori_layanan,
    beratKg: r.berat_kg ? Number(r.berat_kg) : null,
    deskripsi: r.deskripsi,
  }));
}
