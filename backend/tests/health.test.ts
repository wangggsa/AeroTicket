import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import * as dbModule from "../src/config/db";
import { mapPostgresError } from "../src/shared/errors";

describe("GET /api/health", () => {
  it("mengembalikan status 200 saat database terhubung", async () => {
    vi.spyOn(dbModule, "checkDatabaseHealth").mockResolvedValueOnce({
      connected: true,
      timestamp: "2026-12-10 15:00:00",
    });

    const app = createApp();
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe("aerotiket-backend");
    expect(res.body.data.database.connected).toBe(true);
  });

  it("mengembalikan status 503 saat koneksi database gagal", async () => {
    vi.spyOn(dbModule, "checkDatabaseHealth").mockRejectedValueOnce(new Error("ECONNREFUSED"));

    const app = createApp();
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
  });

  it("mengembalikan 404 untuk endpoint yang tidak ada", async () => {
    const app = createApp();
    const res = await request(app).get("/api/tidak-ada");

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

describe("mapPostgresError", () => {
  it("memetakan kode 23505 menjadi 409 Conflict", () => {
    const err = mapPostgresError({ code: "23505" });
    expect(err?.statusCode).toBe(409);
  });

  it("memetakan kode P0001 trigger menjadi 409 dengan pesan trigger", () => {
    const err = mapPostgresError({ code: "P0001", message: "Kuota kursi habis." });
    expect(err?.statusCode).toBe(409);
    expect(err?.message).toBe("Kuota kursi habis.");
  });
});
