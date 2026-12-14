import { z } from "zod";

export const bandaraSchema = z.object({
  kodeIata: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Kode IATA bandara harus tepat 3 huruf kapital"),
  namaBandara: z.string().trim().min(3).max(100),
  kota: z.string().trim().min(2).max(60),
  negara: z.string().trim().min(2).max(60),
});

export const maskapaiSchema = z.object({
  kodeIata: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2}$/, "Kode IATA maskapai harus tepat 2 karakter"),
  namaMaskapai: z.string().trim().min(2).max(100),
  negaraAsal: z.string().trim().min(2).max(60),
});

export const pesawatSchema = z.object({
  idMaskapai: z.coerce.number().int().positive(),
  noRegistrasi: z.string().trim().toUpperCase().min(3).max(15),
  tipePesawat: z.string().trim().min(2).max(50),
  kapasitas: z.coerce.number().int().positive(),
});

export const ruteSchema = z
  .object({
    idBandaraAsal: z.coerce.number().int().positive(),
    idBandaraTujuan: z.coerce.number().int().positive(),
    jarakKm: z.coerce.number().int().positive().nullable().optional(),
  })
  .refine((d) => d.idBandaraAsal !== d.idBandaraTujuan, {
    message: "Bandara asal dan tujuan tidak boleh sama",
  });

export const layananTambahanSchema = z
  .object({
    namaLayanan: z.string().trim().min(2).max(60),
    harga: z.coerce.number().min(0),
    kategoriLayanan: z.enum(["BAGASI_KABIN", "BAGASI_TERCATAT", "MAKANAN", "ASURANSI", "LAINNYA"]),
    beratKg: z.coerce.number().positive().nullable().optional(),
    deskripsi: z.string().trim().max(255).nullable().optional(),
  })
  .refine(
    (d) =>
      !["BAGASI_KABIN", "BAGASI_TERCATAT"].includes(d.kategoriLayanan) ||
      (d.beratKg !== null && d.beratKg !== undefined && d.beratKg > 0),
    { message: "Layanan bagasi wajib memiliki berat (kg) lebih dari 0" }
  );

export const penerbanganSchema = z
  .object({
    noPenerbangan: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{2}[0-9]{1,4}$/, "Format nomor penerbangan harus 2 karakter + 1-4 digit"),
    idRute: z.coerce.number().int().positive(),
    idPesawat: z.coerce.number().int().positive(),
    waktuBerangkat: z.string().min(1),
    waktuTiba: z.string().min(1),
    status: z
      .enum(["Terjadwal", "Tertunda", "Berangkat", "Tiba", "Dibatalkan"])
      .default("Terjadwal"),
    terminalKeberangkatan: z.string().trim().max(10).nullable().optional(),
    gateKeberangkatan: z.string().trim().max(10).nullable().optional(),
    terminalKedatangan: z.string().trim().max(10).nullable().optional(),
    gateKedatangan: z.string().trim().max(10).nullable().optional(),
  })
  .refine((d) => new Date(d.waktuTiba) > new Date(d.waktuBerangkat), {
    message: "Waktu tiba harus lebih besar daripada waktu berangkat",
  });

export const tarifSchema = z.object({
  idPenerbangan: z.coerce.number().int().positive(),
  idKelas: z.coerce.number().int().positive(),
  harga: z.coerce.number().min(0),
  kuotaKursi: z.coerce.number().int().min(0),
  bagasiKabinKg: z.coerce.number().min(0),
  bagasiTercatatKg: z.coerce.number().min(0),
});
