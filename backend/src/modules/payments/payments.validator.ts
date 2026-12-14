import { z } from "zod";

export const simulatePaymentSchema = z.object({
  kodeBooking: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{6}$/, "Kode booking harus 6 karakter alfanumerik"),
  metode: z.enum(["Transfer", "Kartu Kredit", "E-Wallet", "Virtual Account"]),
  hasil: z.enum(["Berhasil", "Gagal"]).default("Berhasil"),
});

export type SimulatePaymentInput = z.infer<typeof simulatePaymentSchema>;
