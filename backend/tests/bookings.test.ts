import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import * as authRepo from "../src/modules/auth/auth.repository";
import * as bookingsRepo from "../src/modules/bookings/bookings.repository";

function makeCustomerToken(): string {
  return jwt.sign({ sub: 1, role: "PELANGGAN", idPelanggan: 1, jti: "cust-jti" }, env.JWT_SECRET, {
    expiresIn: "1h",
  });
}

describe("Bookings API", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authRepo, "isTokenRevoked").mockResolvedValue(false);
  });

  it("menolak paspor tanpa tanggal kadaluarsa (BR-17)", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${makeCustomerToken()}`)
      .send({
        idPenerbangan: 9,
        idTarif: 13,
        penumpang: [
          {
            namaLengkap: "Budi Santoso",
            jenisIdentitas: "PASPOR",
            noIdentitas: "C5821904",
            tanggalLahir: "1982-02-27",
            kewarganegaraan: "Indonesia",
            idKursi: 100,
          },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("membuat pemesanan berhasil (201)", async () => {
    vi.spyOn(bookingsRepo, "createBooking").mockResolvedValueOnce({
      idPemesanan: 11,
      kodeBooking: "AB12CD",
      status: "Menunggu",
      totalTagihan: 790000,
      batasWaktuBayar: "2026-12-11T01:00:00.000Z",
      tiket: [
        {
          idTiket: 14,
          noTiket: "1260000000001",
          namaPenumpang: "Rizky Pratama",
          idKursi: 101,
          hargaAkhir: 790000,
          statusTiket: "Menunggu",
        },
      ],
    });

    const app = createApp();
    const res = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${makeCustomerToken()}`)
      .send({
        idPenerbangan: 9,
        idTarif: 13,
        penumpang: [
          {
            namaLengkap: "Rizky Pratama",
            jenisIdentitas: "KTP",
            noIdentitas: "3578011203950001",
            tanggalLahir: "1995-03-12",
            kewarganegaraan: "Indonesia",
            idKursi: 101,
          },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.kodeBooking).toBe("AB12CD");
  });

  it("mengembalikan 409 Conflict jika kursi sudah dipesan (BR-10)", async () => {
    vi.spyOn(bookingsRepo, "createBooking").mockRejectedValueOnce({ code: "23505" });

    const app = createApp();
    const res = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${makeCustomerToken()}`)
      .send({
        idPenerbangan: 9,
        idTarif: 13,
        penumpang: [
          {
            namaLengkap: "Rizky Pratama",
            jenisIdentitas: "KTP",
            noIdentitas: "3578011203950001",
            tanggalLahir: "1995-03-12",
            kewarganegaraan: "Indonesia",
            idKursi: 101,
          },
        ],
      });

    expect(res.status).toBe(409);
  });
});
