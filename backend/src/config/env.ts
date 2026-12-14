import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:3000"),
  DB_HOST: z.string().min(1).default("localhost"),
  DB_PORT: z.coerce.number().int().positive().default(5432),
  DB_NAME: z.string().min(1).default("aerotiket_db"),
  DB_USER: z.string().min(1).default("postgres"),
  DB_PASSWORD: z.string().default(""),
  DB_SSL: z
    .string()
    .optional()
    .transform((val) => val === "true"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET minimal 16 karakter"),
  JWT_EXPIRES_IN: z.string().min(1).default("1h"),
});

export type AppEnv = z.infer<typeof envSchema>;

function loadEnv(): AppEnv {
  const isTest = process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);

  const rawEnv = isTest
    ? {
        NODE_ENV: "test",
        JWT_SECRET: process.env.JWT_SECRET ?? "test-only-jwt-secret-key-min-32-chars",
        DB_PASSWORD: process.env.DB_PASSWORD ?? "",
        ...process.env,
      }
    : process.env;

  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Konfigurasi environment tidak valid: ${details}`);
  }

  return parsed.data;
}

export const env = loadEnv();
