import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import * as flightsRepo from "../src/modules/flights/flights.repository";

describe("Flights Search API", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("GET /api/flights/meta mengembalikan daftar bandara, maskapai, dan kelas kabin", async () => {
    vi.spyOn(flightsRepo, "getFlightMeta").mockResolvedValueOnce({
      bandara: [
        { idBandara: 1, kodeIata: "CGK", namaBandara: "Soekarno-Hatta", kota: "Tangerang" },
      ],
      maskapai: [{ idMaskapai: 1, kodeIata: "GA", namaMaskapai: "Garuda Indonesia" }],
      kelasKabin: [{ idKelas: 1, namaKelas: "Ekonomi" }],
    });

    const app = createApp();
    const res = await request(app).get("/api/flights/meta");

    expect(res.status).toBe(200);
    expect(res.body.data.bandara).toHaveLength(1);
    expect(res.body.data.maskapai).toHaveLength(1);
  });

  it("GET /api/flights menolak rentang harga tidak valid (hargaMin > hargaMax)", async () => {
    const app = createApp();
    const res = await request(app).get("/api/flights?hargaMin=2000000&hargaMax=1000000");

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("GET /api/flights mengembalikan daftar penerbangan sesuai filter", async () => {
    vi.spyOn(flightsRepo, "searchFlights").mockResolvedValueOnce([
      {
        idPenerbangan: 15,
        noPenerbangan: "GA318",
        idTarif: 22,
        idKelas: 1,
        namaKelas: "Ekonomi",
        harga: 1380000,
        kuotaKursi: 150,
        sisaKuota: 150,
        bagasiKabinKg: 7,
        bagasiTercatatKg: 20,
        waktuBerangkat: "2026-12-16T07:00:00.000Z",
        waktuTiba: "2026-12-16T08:35:00.000Z",
        status: "Terjadwal",
        terminalKeberangkatan: "T3",
        gateKeberangkatan: "E2",
        asal: { kodeIata: "CGK", namaBandara: "Soekarno-Hatta", kota: "Tangerang" },
        tujuan: { kodeIata: "SUB", namaBandara: "Juanda", kota: "Sidoarjo" },
        maskapai: { kodeIata: "GA", namaMaskapai: "Garuda Indonesia" },
        pesawat: { tipePesawat: "Boeing 737-800" },
      },
    ]);

    const app = createApp();
    const res = await request(app).get("/api/flights?asal=CGK&tujuan=SUB&penumpang=2");

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].noPenerbangan).toBe("GA318");
  });
});
