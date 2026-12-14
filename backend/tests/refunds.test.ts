import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import * as authRepo from "../src/modules/auth/auth.repository";
import * as refundsRepo from "../src/modules/refunds/refunds.repository";

function makeToken(role: "PELANGGAN" | "ADMIN", idPelanggan: number | null = 1): string {
  return jwt.sign({ sub: 1, role, idPelanggan, jti: "rf-jti" }, env.JWT_SECRET, {
    expiresIn: "1h",
  });
}

describe("Refunds & Cancellation API", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authRepo, "isTokenRevoked").mockResolvedValue(false);
  });

  it("POST /api/refunds/cancel membatalkan tiket & menghitung refund 70% (potongan 30%)", async () => {
    vi.spyOn(refundsRepo, "cancelTicketAndRequestRefund").mockResolvedValueOnce({
      noTiket: "1262161274883",
      statusTiket: "Batal",
      refund: {
        idRefund: 3,
        jumlahRefund: 553000,
        kategoriRefund: "PERMINTAAN_SENDIRI",
        persentasePotongan: 30,
        statusRefund: "Menunggu",
      },
    });

    const app = createApp();
    const res = await request(app)
      .post("/api/refunds/cancel")
      .set("Authorization", `Bearer ${makeToken("PELANGGAN", 4)}`)
      .send({ noTiket: "1262161274883", alasan: "Berhalangan hadir karena urusan keluarga" });

    expect(res.status).toBe(200);
    expect(res.body.data.statusTiket).toBe("Batal");
    expect(res.body.data.refund.persentasePotongan).toBe(30);
  });

  it("PATCH /api/refunds/:id/process menolak akses non-ADMIN (403)", async () => {
    const app = createApp();
    const res = await request(app)
      .patch("/api/refunds/1/process")
      .set("Authorization", `Bearer ${makeToken("PELANGGAN", 1)}`)
      .send({ statusRefund: "Disetujui" });

    expect(res.status).toBe(403);
  });

  it("PATCH /api/refunds/:id/process berhasil disetujui oleh ADMIN", async () => {
    vi.spyOn(refundsRepo, "processRefund").mockResolvedValueOnce({
      idRefund: 2,
      statusRefund: "Selesai",
      tanggalDiproses: "2026-12-12T22:00:00.000Z",
    });

    const app = createApp();
    const res = await request(app)
      .patch("/api/refunds/2/process")
      .set("Authorization", `Bearer ${makeToken("ADMIN", null)}`)
      .send({ statusRefund: "Selesai" });

    expect(res.status).toBe(200);
    expect(res.body.data.statusRefund).toBe("Selesai");
  });
});
