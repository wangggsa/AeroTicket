import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import * as adminRepo from "../src/modules/admin/admin.repository";
import * as authRepo from "../src/modules/auth/auth.repository";

function makeToken(role: "ADMIN" | "PELANGGAN"): string {
  return jwt.sign({ sub: 8, role, idPelanggan: null, jti: "test-jti" }, env.JWT_SECRET, {
    expiresIn: "1h",
  });
}

describe("Admin Master & Schedule API", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authRepo, "isTokenRevoked").mockResolvedValue(false);
    vi.spyOn(adminRepo, "logAdminAudit").mockResolvedValue();
  });

  it("menolak akses non-ADMIN dengan 403", async () => {
    const app = createApp();
    const res = await request(app)
      .get("/api/admin/bandara")
      .set("Authorization", `Bearer ${makeToken("PELANGGAN")}`);
    expect(res.status).toBe(403);
  });

  it("GET /api/admin/bandara mengembalikan daftar bandara untuk ADMIN", async () => {
    vi.spyOn(adminRepo, "listBandara").mockResolvedValueOnce([
      {
        idBandara: 1,
        kodeIata: "CGK",
        namaBandara: "Soekarno-Hatta",
        kota: "Tangerang",
        negara: "Indonesia",
      },
    ]);

    const app = createApp();
    const res = await request(app)
      .get("/api/admin/bandara")
      .set("Authorization", `Bearer ${makeToken("ADMIN")}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].kodeIata).toBe("CGK");
  });

  it("POST /api/admin/penerbangan menolak waktu tiba <= waktu berangkat (BR-05)", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/api/admin/penerbangan")
      .set("Authorization", `Bearer ${makeToken("ADMIN")}`)
      .send({
        noPenerbangan: "GA999",
        idRute: 1,
        idPesawat: 1,
        waktuBerangkat: "2026-12-20T10:00:00",
        waktuTiba: "2026-12-20T09:00:00",
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/admin/penerbangan memetakan error trigger P0001 (BR-04 overlap) menjadi 409", async () => {
    vi.spyOn(adminRepo, "createPenerbangan").mockRejectedValueOnce({
      code: "P0001",
      message: "Jadwal pesawat tumpang tindih dengan penerbangan ID 1.",
    });

    const app = createApp();
    const res = await request(app)
      .post("/api/admin/penerbangan")
      .set("Authorization", `Bearer ${makeToken("ADMIN")}`)
      .send({
        noPenerbangan: "GA999",
        idRute: 1,
        idPesawat: 1,
        waktuBerangkat: "2026-12-20T08:00:00",
        waktuTiba: "2026-12-20T10:00:00",
      });

    expect(res.status).toBe(409);
    expect(res.body.message).toContain("tumpang tindih");
  });
});
