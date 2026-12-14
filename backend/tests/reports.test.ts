import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import * as authRepo from "../src/modules/auth/auth.repository";
import * as reportsRepo from "../src/modules/reports/reports.repository";

function makeToken(role: "MANAJEMEN" | "ADMIN"): string {
  return jwt.sign({ sub: 9, role, idPelanggan: null, jti: "rep-jti" }, env.JWT_SECRET, {
    expiresIn: "1h",
  });
}

describe("Management Reports API", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authRepo, "isTokenRevoked").mockResolvedValue(false);
  });

  it("menolak akses non-MANAJEMEN (403)", async () => {
    const app = createApp();
    const res = await request(app)
      .get("/api/reports/dashboard")
      .set("Authorization", `Bearer ${makeToken("ADMIN")}`);

    expect(res.status).toBe(403);
  });

  it("menolak rentang tanggal tidak valid (startDate > endDate)", async () => {
    const app = createApp();
    const res = await request(app)
      .get("/api/reports/dashboard?startDate=2026-12-20&endDate=2026-12-01")
      .set("Authorization", `Bearer ${makeToken("MANAJEMEN")}`);

    expect(res.status).toBe(400);
  });

  it("mengembalikan ringkasan dashboard manajemen untuk MANAJEMEN", async () => {
    vi.spyOn(reportsRepo, "getManagementDashboard").mockResolvedValueOnce({
      kpi: {
        totalPemesanan: 10,
        totalPendapatanPembayaran: 22905000,
        tiketTerjual: 11,
        jumlahPembatalan: 2,
        totalRefundDisetujui: 2538000,
      },
      trenHarian: [],
      performaMaskapai: [],
      ruteTerlaris: [],
      keterisianKursi: [],
    });

    const app = createApp();
    const res = await request(app)
      .get("/api/reports/dashboard")
      .set("Authorization", `Bearer ${makeToken("MANAJEMEN")}`);

    expect(res.status).toBe(200);
    expect(res.body.data.kpi.tiketTerjual).toBe(11);
  });
});
