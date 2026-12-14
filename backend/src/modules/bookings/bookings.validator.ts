import { z } from "zod";

const passengerSchema = z
  .object({
    namaLengkap: z.string().trim().min(2).max(100),
    jenisIdentitas: z.enum(["KTP", "KIA", "PASPOR"]),
    noIdentitas: z.string().trim().min(5).max(30),
    tanggalLahir: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal lahir YYYY-MM-DD"),
    kewarganegaraan: z.string().trim().min(2).max(60),
    tanggalKadaluarsaIdentitas: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal kadaluarsa YYYY-MM-DD")
      .nullable()
      .optional(),
    negaraPenerbit: z.string().trim().max(60).nullable().optional(),
    idKursi: z.coerce.number().int().positive(),
    layananIds: z.array(z.coerce.number().int().positive()).optional().default([]),
  })
  .refine(
    (p) =>
      p.jenisIdentitas !== "PASPOR" ||
      (p.tanggalKadaluarsaIdentitas !== null && p.tanggalKadaluarsaIdentitas !== undefined),
    { message: "Paspor wajib menyertakan tanggal kadaluarsa identitas" }
  );

export const createBookingSchema = z
  .object({
    idPenerbangan: z.coerce.number().int().positive(),
    idTarif: z.coerce.number().int().positive(),
    penumpang: z.array(passengerSchema).min(1).max(9),
  })
  .refine(
    (b) => {
      const seatIds = b.penumpang.map((p) => p.idKursi);
      return new Set(seatIds).size === seatIds.length;
    },
    { message: "Setiap penumpang dalam satu pemesanan harus memilih kursi yang berbeda" }
  )
  .refine(
    (b) => {
      const docIds = b.penumpang.map((p) => p.noIdentitas.trim().toUpperCase());
      return new Set(docIds).size === docIds.length;
    },
    { message: "Nomor identitas penumpang dalam satu pemesanan tidak boleh ganda" }
  );

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
