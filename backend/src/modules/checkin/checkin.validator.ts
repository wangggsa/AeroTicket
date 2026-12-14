import { z } from "zod";

export const performCheckinSchema = z.object({
  noTiket: z
    .string()
    .trim()
    .regex(/^[0-9]{13}$/, "Nomor tiket harus tepat 13 digit numerik"),
});

export const searchCheckinSchema = z.object({
  q: z.string().trim().min(2, "Kata kunci pencarian minimal 2 karakter").max(60),
});
