import { z } from "zod";

export const flightSearchSchema = z
  .object({
    asal: z.string().trim().toUpperCase().optional(),
    tujuan: z.string().trim().toUpperCase().optional(),
    tanggal: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD")
      .optional(),
    penumpang: z.coerce.number().int().min(1).max(9).default(1),
    maskapai: z.string().trim().toUpperCase().optional(),
    kelas: z.coerce.number().int().positive().optional(),
    hargaMin: z.coerce.number().min(0).optional(),
    hargaMax: z.coerce.number().min(0).optional(),
    waktu: z.enum(["pagi", "siang", "malam"]).optional(),
    urutkan: z.enum(["harga_asc", "harga_desc", "waktu_asc"]).default("waktu_asc"),
  })
  .refine((d) => d.hargaMin === undefined || d.hargaMax === undefined || d.hargaMin <= d.hargaMax, {
    message: "Harga minimum tidak boleh lebih besar dari harga maksimum",
  });

export type FlightSearchQuery = z.infer<typeof flightSearchSchema>;
