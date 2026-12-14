import { query } from "../../config/db";
import type {
  Bandara,
  KelasKabin,
  LayananTambahan,
  Maskapai,
  Penerbangan,
  Pesawat,
  Rute,
  Tarif,
} from "./admin.types";

export async function logAdminAudit(
  idPengguna: number,
  aksi: string,
  entitas: string,
  idEntitas: string,
  ringkasan: string
): Promise<void> {
  await query(
    `INSERT INTO audit_logs (id_pengguna, aksi, entitas, id_entitas, ringkasan)
     VALUES ($1, $2, $3, $4, $5)`,
    [idPengguna, aksi, entitas, idEntitas, ringkasan]
  );
}

// --- BANDARA ---
export async function listBandara(): Promise<Bandara[]> {
  const res = await query<{
    id_bandara: number;
    kode_iata: string;
    nama_bandara: string;
    kota: string;
    negara: string;
  }>(`SELECT id_bandara, kode_iata, nama_bandara, kota, negara FROM bandara ORDER BY kode_iata`);
  return res.rows.map((r) => ({
    idBandara: r.id_bandara,
    kodeIata: r.kode_iata,
    namaBandara: r.nama_bandara,
    kota: r.kota,
    negara: r.negara,
  }));
}

export async function createBandara(data: Omit<Bandara, "idBandara">): Promise<Bandara> {
  const res = await query<{
    id_bandara: number;
    kode_iata: string;
    nama_bandara: string;
    kota: string;
    negara: string;
  }>(
    `INSERT INTO bandara (kode_iata, nama_bandara, kota, negara)
     VALUES ($1, $2, $3, $4)
     RETURNING id_bandara, kode_iata, nama_bandara, kota, negara`,
    [data.kodeIata, data.namaBandara, data.kota, data.negara]
  );
  const r = res.rows[0];
  return {
    idBandara: r.id_bandara,
    kodeIata: r.kode_iata,
    namaBandara: r.nama_bandara,
    kota: r.kota,
    negara: r.negara,
  };
}

export async function deleteBandara(id: number): Promise<boolean> {
  const res = await query(`DELETE FROM bandara WHERE id_bandara = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}

// --- MASKAPAI ---
export async function listMaskapai(): Promise<Maskapai[]> {
  const res = await query<{
    id_maskapai: number;
    kode_iata: string;
    nama_maskapai: string;
    negara_asal: string;
  }>(`SELECT id_maskapai, kode_iata, nama_maskapai, negara_asal FROM maskapai ORDER BY kode_iata`);
  return res.rows.map((r) => ({
    idMaskapai: r.id_maskapai,
    kodeIata: r.kode_iata,
    namaMaskapai: r.nama_maskapai,
    negaraAsal: r.negara_asal,
  }));
}

export async function createMaskapai(data: Omit<Maskapai, "idMaskapai">): Promise<Maskapai> {
  const res = await query<{
    id_maskapai: number;
    kode_iata: string;
    nama_maskapai: string;
    negara_asal: string;
  }>(
    `INSERT INTO maskapai (kode_iata, nama_maskapai, negara_asal)
     VALUES ($1, $2, $3)
     RETURNING id_maskapai, kode_iata, nama_maskapai, negara_asal`,
    [data.kodeIata, data.namaMaskapai, data.negaraAsal]
  );
  const r = res.rows[0];
  return {
    idMaskapai: r.id_maskapai,
    kodeIata: r.kode_iata,
    namaMaskapai: r.nama_maskapai,
    negaraAsal: r.negara_asal,
  };
}

export async function deleteMaskapai(id: number): Promise<boolean> {
  const res = await query(`DELETE FROM maskapai WHERE id_maskapai = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}

// --- PESAWAT ---
export async function listPesawat(): Promise<Pesawat[]> {
  const res = await query<{
    id_pesawat: number;
    id_maskapai: number;
    nama_maskapai: string;
    no_registrasi: string;
    tipe_pesawat: string;
    kapasitas: number;
  }>(
    `SELECT p.id_pesawat, p.id_maskapai, m.nama_maskapai, p.no_registrasi, p.tipe_pesawat, p.kapasitas
       FROM pesawat p
       JOIN maskapai m ON m.id_maskapai = p.id_maskapai
      ORDER BY p.id_pesawat`
  );
  return res.rows.map((r) => ({
    idPesawat: r.id_pesawat,
    idMaskapai: r.id_maskapai,
    namaMaskapai: r.nama_maskapai,
    noRegistrasi: r.no_registrasi,
    tipePesawat: r.tipe_pesawat,
    kapasitas: r.kapasitas,
  }));
}

export async function createPesawat(
  data: Omit<Pesawat, "idPesawat" | "namaMaskapai">
): Promise<Pesawat> {
  const res = await query<{
    id_pesawat: number;
    id_maskapai: number;
    no_registrasi: string;
    tipe_pesawat: string;
    kapasitas: number;
  }>(
    `INSERT INTO pesawat (id_maskapai, no_registrasi, tipe_pesawat, kapasitas)
     VALUES ($1, $2, $3, $4)
     RETURNING id_pesawat, id_maskapai, no_registrasi, tipe_pesawat, kapasitas`,
    [data.idMaskapai, data.noRegistrasi, data.tipePesawat, data.kapasitas]
  );
  const r = res.rows[0];
  return {
    idPesawat: r.id_pesawat,
    idMaskapai: r.id_maskapai,
    noRegistrasi: r.no_registrasi,
    tipePesawat: r.tipe_pesawat,
    kapasitas: r.kapasitas,
  };
}

export async function deletePesawat(id: number): Promise<boolean> {
  const res = await query(`DELETE FROM pesawat WHERE id_pesawat = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}

// --- RUTE ---
export async function listRute(): Promise<Rute[]> {
  const res = await query<{
    id_rute: number;
    id_bandara_asal: number;
    id_bandara_tujuan: number;
    asal_kode: string;
    tujuan_kode: string;
    jarak_km: number | null;
  }>(
    `SELECT r.id_rute, r.id_bandara_asal, r.id_bandara_tujuan,
            ba.kode_iata AS asal_kode, bt.kode_iata AS tujuan_kode, r.jarak_km
       FROM rute r
       JOIN bandara ba ON ba.id_bandara = r.id_bandara_asal
       JOIN bandara bt ON bt.id_bandara = r.id_bandara_tujuan
      ORDER BY r.id_rute`
  );
  return res.rows.map((r) => ({
    idRute: r.id_rute,
    idBandaraAsal: r.id_bandara_asal,
    idBandaraTujuan: r.id_bandara_tujuan,
    asalKode: r.asal_kode,
    tujuanKode: r.tujuan_kode,
    jarakKm: r.jarak_km,
  }));
}

export async function createRute(
  data: Omit<Rute, "idRute" | "asalKode" | "tujuanKode">
): Promise<Rute> {
  const res = await query<{
    id_rute: number;
    id_bandara_asal: number;
    id_bandara_tujuan: number;
    jarak_km: number | null;
  }>(
    `INSERT INTO rute (id_bandara_asal, id_bandara_tujuan, jarak_km)
     VALUES ($1, $2, $3)
     RETURNING id_rute, id_bandara_asal, id_bandara_tujuan, jarak_km`,
    [data.idBandaraAsal, data.idBandaraTujuan, data.jarakKm ?? null]
  );
  const r = res.rows[0];
  return {
    idRute: r.id_rute,
    idBandaraAsal: r.id_bandara_asal,
    idBandaraTujuan: r.id_bandara_tujuan,
    jarakKm: r.jarak_km,
  };
}

export async function deleteRute(id: number): Promise<boolean> {
  const res = await query(`DELETE FROM rute WHERE id_rute = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}

// --- LAYANAN TAMBAHAN ---
export async function listLayananTambahan(): Promise<LayananTambahan[]> {
  const res = await query<{
    id_layanan: number;
    nama_layanan: string;
    harga: string;
    kategori_layanan: LayananTambahan["kategoriLayanan"];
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
    kategoriLayanan: r.kategori_layanan as LayananTambahan["kategoriLayanan"],
    beratKg: r.berat_kg ? Number(r.berat_kg) : null,
    deskripsi: r.deskripsi,
  }));
}

export async function createLayananTambahan(
  data: Omit<LayananTambahan, "idLayanan">
): Promise<LayananTambahan> {
  const res = await query<{
    id_layanan: number;
    nama_layanan: string;
    harga: string;
    kategori_layanan: LayananTambahan["kategoriLayanan"];
    berat_kg: string | null;
    deskripsi: string | null;
  }>(
    `INSERT INTO layanan_tambahan (nama_layanan, harga, kategori_layanan, berat_kg, deskripsi)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id_layanan, nama_layanan, harga, kategori_layanan, berat_kg, deskripsi`,
    [
      data.namaLayanan,
      data.harga,
      data.kategoriLayanan,
      data.beratKg ?? null,
      data.deskripsi ?? null,
    ]
  );
  const r = res.rows[0];
  return {
    idLayanan: r.id_layanan,
    namaLayanan: r.nama_layanan,
    harga: Number(r.harga),
    kategoriLayanan: r.kategori_layanan as LayananTambahan["kategoriLayanan"],
    beratKg: r.berat_kg ? Number(r.berat_kg) : null,
    deskripsi: r.deskripsi,
  };
}

export async function deleteLayananTambahan(id: number): Promise<boolean> {
  const res = await query(`DELETE FROM layanan_tambahan WHERE id_layanan = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}

// --- KELAS KABIN ---
export async function listKelasKabin(): Promise<KelasKabin[]> {
  const res = await query<{ id_kelas: number; nama_kelas: string }>(
    `SELECT id_kelas, nama_kelas FROM kelas_kabin ORDER BY id_kelas`
  );
  return res.rows.map((r) => ({ idKelas: r.id_kelas, namaKelas: r.nama_kelas }));
}

// --- PENERBANGAN ---
export async function listPenerbangan(): Promise<Penerbangan[]> {
  const res = await query<{
    id_penerbangan: number;
    no_penerbangan: string;
    id_rute: number;
    id_pesawat: number;
    asal_kode: string;
    tujuan_kode: string;
    nama_maskapai: string;
    tipe_pesawat: string;
    waktu_berangkat: Date;
    waktu_tiba: Date;
    status: Penerbangan["status"];
    terminal_keberangkatan: string | null;
    gate_keberangkatan: string | null;
    terminal_kedatangan: string | null;
    gate_kedatangan: string | null;
  }>(
    `SELECT p.id_penerbangan, p.no_penerbangan, p.id_rute, p.id_pesawat,
            ba.kode_iata AS asal_kode, bt.kode_iata AS tujuan_kode,
            m.nama_maskapai, ps.tipe_pesawat,
            p.waktu_berangkat, p.waktu_tiba, p.status,
            p.terminal_keberangkatan, p.gate_keberangkatan,
            p.terminal_kedatangan, p.gate_kedatangan
       FROM penerbangan p
       JOIN rute r ON r.id_rute = p.id_rute
       JOIN bandara ba ON ba.id_bandara = r.id_bandara_asal
       JOIN bandara bt ON bt.id_bandara = r.id_bandara_tujuan
       JOIN pesawat ps ON ps.id_pesawat = p.id_pesawat
       JOIN maskapai m ON m.id_maskapai = ps.id_maskapai
      ORDER BY p.waktu_berangkat DESC`
  );
  return res.rows.map((r) => ({
    idPenerbangan: r.id_penerbangan,
    noPenerbangan: r.no_penerbangan,
    idRute: r.id_rute,
    idPesawat: r.id_pesawat,
    asalKode: r.asal_kode,
    tujuanKode: r.tujuan_kode,
    namaMaskapai: r.nama_maskapai,
    tipePesawat: r.tipe_pesawat,
    waktuBerangkat: r.waktu_berangkat.toISOString(),
    waktuTiba: r.waktu_tiba.toISOString(),
    status: r.status as Penerbangan["status"],
    terminalKeberangkatan: r.terminal_keberangkatan,
    gateKeberangkatan: r.gate_keberangkatan,
    terminalKedatangan: r.terminal_kedatangan,
    gateKedatangan: r.gate_kedatangan,
  }));
}

export async function createPenerbangan(
  data: Omit<
    Penerbangan,
    "idPenerbangan" | "asalKode" | "tujuanKode" | "namaMaskapai" | "tipePesawat"
  >
): Promise<Penerbangan> {
  const res = await query<{
    id_penerbangan: number;
    no_penerbangan: string;
    id_rute: number;
    id_pesawat: number;
    waktu_berangkat: Date;
    waktu_tiba: Date;
    status: Penerbangan["status"];
    terminal_keberangkatan: string | null;
    gate_keberangkatan: string | null;
    terminal_kedatangan: string | null;
    gate_kedatangan: string | null;
  }>(
    `INSERT INTO penerbangan (
       no_penerbangan, id_rute, id_pesawat, waktu_berangkat, waktu_tiba, status,
       terminal_keberangkatan, gate_keberangkatan, terminal_kedatangan, gate_kedatangan
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING *`,
    [
      data.noPenerbangan,
      data.idRute,
      data.idPesawat,
      data.waktuBerangkat,
      data.waktuTiba,
      data.status,
      data.terminalKeberangkatan ?? null,
      data.gateKeberangkatan ?? null,
      data.terminalKedatangan ?? null,
      data.gateKedatangan ?? null,
    ]
  );
  const r = res.rows[0];
  return {
    idPenerbangan: r.id_penerbangan,
    noPenerbangan: r.no_penerbangan,
    idRute: r.id_rute,
    idPesawat: r.id_pesawat,
    waktuBerangkat: r.waktu_berangkat.toISOString(),
    waktuTiba: r.waktu_tiba.toISOString(),
    status: r.status as Penerbangan["status"],
    terminalKeberangkatan: r.terminal_keberangkatan,
    gateKeberangkatan: r.gate_keberangkatan,
    terminalKedatangan: r.terminal_kedatangan,
    gateKedatangan: r.gate_kedatangan,
  };
}

export async function deletePenerbangan(id: number): Promise<boolean> {
  const res = await query(`DELETE FROM penerbangan WHERE id_penerbangan = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}

// --- TARIF ---
export async function listTarif(): Promise<Tarif[]> {
  const res = await query<{
    id_tarif: number;
    id_penerbangan: number;
    id_kelas: number;
    nama_kelas: string;
    no_penerbangan: string;
    harga: string;
    kuota_kursi: number;
    bagasi_kabin_kg: string;
    bagasi_tercatat_kg: string;
  }>(
    `SELECT t.id_tarif, t.id_penerbangan, t.id_kelas, k.nama_kelas, p.no_penerbangan,
            t.harga, t.kuota_kursi, t.bagasi_kabin_kg, t.bagasi_tercatat_kg
       FROM tarif t
       JOIN kelas_kabin k ON k.id_kelas = t.id_kelas
       JOIN penerbangan p ON p.id_penerbangan = t.id_penerbangan
      ORDER BY t.id_penerbangan DESC, t.id_kelas`
  );
  return res.rows.map((r) => ({
    idTarif: r.id_tarif,
    idPenerbangan: r.id_penerbangan,
    idKelas: r.id_kelas,
    namaKelas: r.nama_kelas,
    noPenerbangan: r.no_penerbangan,
    harga: Number(r.harga),
    kuotaKursi: r.kuota_kursi,
    bagasiKabinKg: Number(r.bagasi_kabin_kg),
    bagasiTercatatKg: Number(r.bagasi_tercatat_kg),
  }));
}

export async function createTarif(
  data: Omit<Tarif, "idTarif" | "namaKelas" | "noPenerbangan">
): Promise<Tarif> {
  const res = await query<{
    id_tarif: number;
    id_penerbangan: number;
    id_kelas: number;
    harga: string;
    kuota_kursi: number;
    bagasi_kabin_kg: string;
    bagasi_tercatat_kg: string;
  }>(
    `INSERT INTO tarif (id_penerbangan, id_kelas, harga, kuota_kursi, bagasi_kabin_kg, bagasi_tercatat_kg)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      data.idPenerbangan,
      data.idKelas,
      data.harga,
      data.kuotaKursi,
      data.bagasiKabinKg,
      data.bagasiTercatatKg,
    ]
  );
  const r = res.rows[0];
  return {
    idTarif: r.id_tarif,
    idPenerbangan: r.id_penerbangan,
    idKelas: r.id_kelas,
    harga: Number(r.harga),
    kuotaKursi: r.kuota_kursi,
    bagasiKabinKg: Number(r.bagasi_kabin_kg),
    bagasiTercatatKg: Number(r.bagasi_tercatat_kg),
  };
}

export async function deleteTarif(id: number): Promise<boolean> {
  const res = await query(`DELETE FROM tarif WHERE id_tarif = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}

// --- UPDATE OPERATIONS (Phase 1A) ---
export async function updateBandara(
  id: number,
  data: Omit<Bandara, "idBandara">
): Promise<Bandara | null> {
  const res = await query<{
    id_bandara: number;
    kode_iata: string;
    nama_bandara: string;
    kota: string;
    negara: string;
  }>(
    `UPDATE bandara
     SET kode_iata = $1, nama_bandara = $2, kota = $3, negara = $4
     WHERE id_bandara = $5
     RETURNING id_bandara, kode_iata, nama_bandara, kota, negara`,
    [data.kodeIata, data.namaBandara, data.kota, data.negara, id]
  );
  if (res.rowCount === 0) return null;
  const r = res.rows[0];
  return {
    idBandara: r.id_bandara,
    kodeIata: r.kode_iata,
    namaBandara: r.nama_bandara,
    kota: r.kota,
    negara: r.negara,
  };
}

export async function updateMaskapai(
  id: number,
  data: Omit<Maskapai, "idMaskapai">
): Promise<Maskapai | null> {
  const res = await query<{
    id_maskapai: number;
    kode_iata: string;
    nama_maskapai: string;
    negara_asal: string;
  }>(
    `UPDATE maskapai
     SET kode_iata = $1, nama_maskapai = $2, negara_asal = $3
     WHERE id_maskapai = $4
     RETURNING id_maskapai, kode_iata, nama_maskapai, negara_asal`,
    [data.kodeIata, data.namaMaskapai, data.negaraAsal, id]
  );
  if (res.rowCount === 0) return null;
  const r = res.rows[0];
  return {
    idMaskapai: r.id_maskapai,
    kodeIata: r.kode_iata,
    namaMaskapai: r.nama_maskapai,
    negaraAsal: r.negara_asal,
  };
}

export async function updatePesawat(
  id: number,
  data: { idMaskapai: number; noRegistrasi: string; tipePesawat: string; kapasitas: number }
): Promise<Pesawat | null> {
  const res = await query<{
    id_pesawat: number;
    id_maskapai: number;
    no_registrasi: string;
    tipe_pesawat: string;
    kapasitas: number;
  }>(
    `UPDATE pesawat
     SET id_maskapai = $1, no_registrasi = $2, tipe_pesawat = $3, kapasitas = $4
     WHERE id_pesawat = $5
     RETURNING id_pesawat, id_maskapai, no_registrasi, tipe_pesawat, kapasitas`,
    [data.idMaskapai, data.noRegistrasi, data.tipePesawat, data.kapasitas, id]
  );
  if (res.rowCount === 0) return null;
  const r = res.rows[0];
  return {
    idPesawat: r.id_pesawat,
    idMaskapai: r.id_maskapai,
    noRegistrasi: r.no_registrasi,
    tipePesawat: r.tipe_pesawat,
    kapasitas: r.kapasitas,
  };
}

export async function updateRute(
  id: number,
  data: { idBandaraAsal: number; idBandaraTujuan: number; jarakKm?: number | null }
): Promise<Rute | null> {
  const res = await query<{
    id_rute: number;
    id_bandara_asal: number;
    id_bandara_tujuan: number;
    jarak_km: number | null;
  }>(
    `UPDATE rute
     SET id_bandara_asal = $1, id_bandara_tujuan = $2, jarak_km = $3
     WHERE id_rute = $4
     RETURNING id_rute, id_bandara_asal, id_bandara_tujuan, jarak_km`,
    [data.idBandaraAsal, data.idBandaraTujuan, data.jarakKm ?? null, id]
  );
  if (res.rowCount === 0) return null;
  const r = res.rows[0];
  return {
    idRute: r.id_rute,
    idBandaraAsal: r.id_bandara_asal,
    idBandaraTujuan: r.id_bandara_tujuan,
    jarakKm: r.jarak_km,
  };
}

export async function updateLayanan(
  id: number,
  data: {
    namaLayanan: string;
    harga: number;
    kategoriLayanan: LayananTambahan["kategoriLayanan"];
    beratKg?: number | null;
    deskripsi?: string | null;
  }
): Promise<LayananTambahan | null> {
  const res = await query<{
    id_layanan: number;
    nama_layanan: string;
    harga: string;
    kategori_layanan: string;
    berat_kg: string | null;
    deskripsi: string | null;
  }>(
    `UPDATE layanan_tambahan
     SET nama_layanan = $1, harga = $2, kategori_layanan = $3, berat_kg = $4, deskripsi = $5
     WHERE id_layanan = $6
     RETURNING id_layanan, nama_layanan, harga, kategori_layanan, berat_kg, deskripsi`,
    [data.namaLayanan, data.harga, data.kategoriLayanan, data.beratKg ?? null, data.deskripsi ?? null, id]
  );
  if (res.rowCount === 0) return null;
  const r = res.rows[0];
  return {
    idLayanan: r.id_layanan,
    namaLayanan: r.nama_layanan,
    harga: Number(r.harga),
    kategoriLayanan: r.kategori_layanan as LayananTambahan["kategoriLayanan"],
    beratKg: r.berat_kg !== null ? Number(r.berat_kg) : null,
    deskripsi: r.deskripsi,
  };
}

export async function updatePenerbangan(
  id: number,
  data: {
    noPenerbangan: string;
    idRute: number;
    idPesawat: number;
    waktuBerangkat: string;
    waktuTiba: string;
    status: string;
    terminalKeberangkatan?: string | null;
    gateKeberangkatan?: string | null;
    terminalKedatangan?: string | null;
    gateKedatangan?: string | null;
  }
): Promise<Penerbangan | null> {
  const res = await query<{
    id_penerbangan: number;
    no_penerbangan: string;
    id_rute: number;
    id_pesawat: number;
    waktu_berangkat: Date;
    waktu_tiba: Date;
    status: string;
    terminal_keberangkatan: string | null;
    gate_keberangkatan: string | null;
    terminal_kedatangan: string | null;
    gate_kedatangan: string | null;
  }>(
    `UPDATE penerbangan
     SET no_penerbangan = $1, id_rute = $2, id_pesawat = $3,
         waktu_berangkat = $4, waktu_tiba = $5, status = $6,
         terminal_keberangkatan = $7, gate_keberangkatan = $8,
         terminal_kedatangan = $9, gate_kedatangan = $10
     WHERE id_penerbangan = $11
     RETURNING id_penerbangan, no_penerbangan, id_rute, id_pesawat, waktu_berangkat, waktu_tiba, status,
               terminal_keberangkatan, gate_keberangkatan, terminal_kedatangan, gate_kedatangan`,
    [
      data.noPenerbangan,
      data.idRute,
      data.idPesawat,
      data.waktuBerangkat,
      data.waktuTiba,
      data.status,
      data.terminalKeberangkatan ?? null,
      data.gateKeberangkatan ?? null,
      data.terminalKedatangan ?? null,
      data.gateKedatangan ?? null,
      id,
    ]
  );
  if (res.rowCount === 0) return null;
  const r = res.rows[0];
  return {
    idPenerbangan: r.id_penerbangan,
    noPenerbangan: r.no_penerbangan,
    idRute: r.id_rute,
    idPesawat: r.id_pesawat,
    waktuBerangkat: r.waktu_berangkat.toISOString(),
    waktuTiba: r.waktu_tiba.toISOString(),
    status: r.status as Penerbangan["status"],
    terminalKeberangkatan: r.terminal_keberangkatan,
    gateKeberangkatan: r.gate_keberangkatan,
    terminalKedatangan: r.terminal_kedatangan,
    gateKedatangan: r.gate_kedatangan,
  };
}

export async function updateTarif(
  id: number,
  data: {
    idPenerbangan: number;
    idKelas: number;
    harga: number;
    kuotaKursi: number;
    bagasiKabinKg: number;
    bagasiTercatatKg: number;
  }
): Promise<Tarif | null> {
  const res = await query<{
    id_tarif: number;
    id_penerbangan: number;
    id_kelas: number;
    harga: string;
    kuota_kursi: number;
    bagasi_kabin_kg: number;
    bagasi_tercatat_kg: number;
  }>(
    `UPDATE tarif_penerbangan
     SET id_penerbangan = $1, id_kelas = $2, harga = $3, kuota_kursi = $4,
         bagasi_kabin_kg = $5, bagasi_tercatat_kg = $6
     WHERE id_tarif = $7
     RETURNING id_tarif, id_penerbangan, id_kelas, harga, kuota_kursi, bagasi_kabin_kg, bagasi_tercatat_kg`,
    [
      data.idPenerbangan,
      data.idKelas,
      data.harga,
      data.kuotaKursi,
      data.bagasiKabinKg,
      data.bagasiTercatatKg,
      id,
    ]
  );
  if (res.rowCount === 0) return null;
  const r = res.rows[0];
  return {
    idTarif: r.id_tarif,
    idPenerbangan: r.id_penerbangan,
    idKelas: r.id_kelas,
    harga: Number(r.harga),
    kuotaKursi: r.kuota_kursi,
    bagasiKabinKg: r.bagasi_kabin_kg,
    bagasiTercatatKg: r.bagasi_tercatat_kg,
  };
}

// --- ADMIN OVERVIEW (Phase 2A) ---
export async function getAdminOverview() {
  const [flightStatusRes, bookingStatusRes, checkinRes, refundStatusRes, recentRes] =
    await Promise.all([
      query<{ status: string; jumlah: number }>(
        `SELECT status, COUNT(*)::int AS jumlah FROM penerbangan GROUP BY status ORDER BY jumlah DESC`
      ),
      query<{ status: string; jumlah: number }>(
        `SELECT status, COUNT(*)::int AS jumlah FROM pemesanan GROUP BY status ORDER BY jumlah DESC`
      ),
      query<{ total_aktif: number; sudah_checkin: number }>(
        `SELECT COUNT(*)::int AS total_aktif,
                COUNT(*) FILTER (WHERE status_tiket IN ('Check-in', 'Digunakan'))::int AS sudah_checkin
         FROM tiket
         WHERE status_tiket != 'Dibatalkan'`
      ),
      query<{ status: string; jumlah: number }>(
        `SELECT status_refund AS status, COUNT(*)::int AS jumlah FROM refund GROUP BY status_refund ORDER BY jumlah DESC`
      ),
      query<{
        id_log: number;
        aksi: string;
        entitas: string;
        ringkasan: string;
        created_at: Date;
        nama: string | null;
      }>(
        `SELECT a.id_audit AS id_log, a.aksi, a.entitas, a.ringkasan, a.created_at, u.nama
         FROM audit_logs a
         LEFT JOIN pengguna u ON u.id_pengguna = a.id_pengguna
         ORDER BY a.created_at DESC
         LIMIT 8`
      ),
    ]);

  const checkinRow = checkinRes.rows[0] ?? { total_aktif: 0, sudah_checkin: 0 };

  return {
    flightStatus: flightStatusRes.rows,
    bookingStatus: bookingStatusRes.rows,
    checkin: {
      totalAktif: checkinRow.total_aktif,
      sudahCheckin: checkinRow.sudah_checkin,
      persentase:
        checkinRow.total_aktif > 0
          ? Math.round((checkinRow.sudah_checkin / checkinRow.total_aktif) * 100)
          : 0,
    },
    refundStatus: refundStatusRes.rows,
    recentActivity: recentRes.rows.map((r) => ({
      idLog: r.id_log,
      aksi: r.aksi,
      entitas: r.entitas,
      ringkasan: r.ringkasan,
      createdAt: r.created_at.toISOString(),
      aktor: r.nama ?? "Sistem",
    })),
  };
}
