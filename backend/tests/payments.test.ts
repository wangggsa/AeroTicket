import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import * as authRepo from "../src/modules/auth/auth.repository";
import * as bookingsRepo from "../src/modules/bookings/bookings.repository";
import * as paymentsRepo from "../src/modules/payments/payments.repository";
import { ApiError } from "../src/shared/errors";

function makeCustomerToken(idPelanggan = 1): string {
  return jwt.sign(
    { sub: idPelanggan, role: "PELANGGAN", idPelanggan, jti: "pay-jti" },
    env.JWT_SECRET,
    { expiresIn: "1h" }
  );
}

describe("Payments & Booking History API", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authRepo, "isTokenRevoked").mockResolvedValue(false);
  });

  it("GET /api/bookings/:kodeBooking menolak akses IDOR pelanggan lain (403)", async () => {
    vi.spyOn(bookingsRepo, "getCustomerBookingByCode").mockRejectedValueOnce(
      new ApiError(403, "Anda tidak memiliki akses ke pemesanan ini.")
    );

    const app = createApp();
    const res = await request(app)
      .get("/api/bookings/KQ7M2X")
      .set("Authorization", `Bearer ${makeCustomerToken(2)}`);

    expect(res.status).toBe(403);
  });

  it("POST /api/payments/simulate berhasil melunasi pemesanan", async () => {
    vi.spyOn(paymentsRepo, "simulatePayment").mockResolvedValueOnce({
      idPembayaran: 11,
      kodeBooking: "N2C7BJ",
      metode: "Virtual Account",
      jumlah: 1480000,
      statusPembayaran: "Berhasil",
      statusPemesanan: "Lunas",
      waktuBayar: "2026-12-11T00:15:00.000Z",
    });

    const app = createApp();
    const res = await request(app)
      .post("/api/payments/simulate")
      .set("Authorization", `Bearer ${makeCustomerToken(6)}`)
      .send({
        kodeBooking: "N2C7BJ",
        metode: "Virtual Account",
        hasil: "Berhasil",
      });

    expect(res.status).toBe(200);
    expect(res.body.data.statusPemesanan).toBe("Lunas");
  });

  it("POST /api/payments/simulate menolak pembayaran ganda pada pemesanan Lunas (409)", async () => {
    vi.spyOn(paymentsRepo, "simulatePayment").mockRejectedValueOnce(
      new ApiError(409, "Pemesanan ini sudah lunas dan tidak dapat dibayar ulang.")
    );

    const app = createApp();
    const res = await request(app)
      .post("/api/payments/simulate")
      .set("Authorization", `Bearer ${makeCustomerToken(1)}`)
      .send({
        kodeBooking: "KQ7M2X",
        metode: "Transfer",
        hasil: "Berhasil",
      });

    expect(res.status).toBe(409);
  });
});
