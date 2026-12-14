import { z } from "zod";

export const requestRefundSchema = z.object({
  noTiket: z
    .string()
    .trim()
    .regex(/^[0-9]{13}$/, "Nomor tiket harus tepat 13 digit numerik"),
  alasan: z.string().trim().min(5, "Alasan pembatalan minimal 5 karakter").max(255),
});

export const processRefundSchema = z.object({
  statusRefund: z.enum(["Disetujui", "Ditolak", "Selesai"]),
});
