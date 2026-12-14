import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import * as authRepo from "../src/modules/auth/auth.repository";
import * as checkinRepo from "../src/modules/checkin/checkin.repository";
import { ApiError } from "../src/shared/errors";

function makeToken(role: "PELANGGAN" | "PETUGAS_CHECKIN", idPelanggan: number | null = 1): string {
  return jwt.sign({ sub: 1, role, idPelanggan, jti: "chk-jti" }, env.JWT_SECRET, {
    expiresIn: "1h",
  });
}

describe("Check-in & Boarding Pass API", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authRepo, "isTokenRevoked").mockResolvedValue(false);
  });

  it("POST /api/checkin menerbitkan kode boarding pass untuk tiket Aktif & Lunas", async () => {
    vi.spyOn(checkinRepo, "performCheckin").mockResolvedValueOnce({
      noTiket: "1262161274883",
      kodeBoardingPass: "BP-GA633-A1B2-20A",
      waktuCheckIn: "2026-12-11T00:35:00.000Z",
      statusTiket: "Check-in",
    });

    const app = createApp();
    const res = await request(app)
      .post("/api/checkin")
      .set("Authorization", `Bearer ${makeToken("PELANGGAN", 4)}`)
      .send({ noTiket: "1262161274883" });

    expect(res.status).toBe(200);
    expect(res.body.data.statusTiket).toBe("Check-in");
    expect(res.body.data.kodeBoardingPass).toContain("BP-");
  });

  it("GET /api/checkin/search hanya boleh diakses PETUGAS_CHECKIN (403 untuk PELANGGAN)", async () => {
    const app = createApp();
    const res = await request(app)
      .get("/api/checkin/search?q=GA633")
      .set("Authorization", `Bearer ${makeToken("PELANGGAN", 1)}`);

    expect(res.status).toBe(403);
  });

  it("GET /api/checkin/boarding-pass/:noTiket menolak tiket yang belum check-in (409)", async () => {
    vi.spyOn(checkinRepo, "getBoardingPass").mockRejectedValueOnce(
      new ApiError(409, "Boarding pass hanya tersedia setelah tiket selesai check-in.")
    );

    const app = createApp();
    const res = await request(app)
      .get("/api/checkin/boarding-pass/1262161274883")
      .set("Authorization", `Bearer ${makeToken("PELANGGAN", 4)}`);

    expect(res.status).toBe(409);
  });
});
