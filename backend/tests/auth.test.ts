import bcrypt from "bcryptjs";
import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { authenticateJwt, authorizeRoles } from "../src/middlewares/auth";
import * as authRepo from "../src/modules/auth/auth.repository";
import { errorHandler } from "../src/middlewares/errorHandler";

describe("Auth & RBAC API", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("POST /api/auth/register berhasil mendaftarkan pelanggan baru", async () => {
    vi.spyOn(authRepo, "findUserWithPasswordByEmail").mockResolvedValueOnce(null);
    vi.spyOn(authRepo, "createCustomerAccount").mockResolvedValueOnce({
      idPengguna: 10,
      nama: "Budi Uji",
      email: "budi.uji@example.com",
      role: "PELANGGAN",
      isActive: true,
      idPelanggan: 7,
      noTelepon: "081234567890",
    });

    const app = createApp();
    const res = await request(app).post("/api/auth/register").send({
      nama: "Budi Uji",
      email: "budi.uji@example.com",
      noTelepon: "081234567890",
      password: "Password123!",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe("PELANGGAN");
  });

  it("POST /api/auth/login menolak kata sandi yang salah", async () => {
    const hash = await bcrypt.hash("Benar123!", 10);
    vi.spyOn(authRepo, "findUserWithPasswordByEmail").mockResolvedValueOnce({
      id_pengguna: 1,
      nama: "Rizky",
      email: "rizky@gmail.com",
      password_hash: hash,
      role: "PELANGGAN",
      is_active: true,
      id_pelanggan: 1,
      no_telepon: "08123",
      user: {
        idPengguna: 1,
        nama: "Rizky",
        email: "rizky@gmail.com",
        role: "PELANGGAN",
        isActive: true,
        idPelanggan: 1,
        noTelepon: "08123",
      },
    });

    const app = createApp();
    const res = await request(app).post("/api/auth/login").send({
      email: "rizky@gmail.com",
      password: "SalahPassword",
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("GET /api/auth/me dan POST /api/auth/logout merevokasi token dengan benar", async () => {
    const hash = await bcrypt.hash("AeroTiketStaff123!", 10);
    vi.spyOn(authRepo, "findUserWithPasswordByEmail").mockResolvedValueOnce({
      id_pengguna: 8,
      nama: "Admin Demo",
      email: "admin@aerotiket.local",
      password_hash: hash,
      role: "ADMIN",
      is_active: true,
      id_pelanggan: null,
      no_telepon: null,
      user: {
        idPengguna: 8,
        nama: "Admin Demo",
        email: "admin@aerotiket.local",
        role: "ADMIN",
        isActive: true,
        idPelanggan: null,
        noTelepon: null,
      },
    });

    const app = createApp();
    const loginRes = await request(app).post("/api/auth/login").send({
      email: "admin@aerotiket.local",
      password: "AeroTiketStaff123!",
    });
    const token = loginRes.body.data.token as string;

    const revokedSpy = vi.spyOn(authRepo, "isTokenRevoked").mockResolvedValueOnce(false);
    vi.spyOn(authRepo, "findUserById").mockResolvedValueOnce({
      idPengguna: 8,
      nama: "Admin Demo",
      email: "admin@aerotiket.local",
      role: "ADMIN",
      isActive: true,
      idPelanggan: null,
      noTelepon: null,
    });

    const meRes = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.role).toBe("ADMIN");

    revokedSpy.mockResolvedValueOnce(false);
    const revokeInsertSpy = vi.spyOn(authRepo, "revokeToken").mockResolvedValueOnce();
    const logoutRes = await request(app)
      .post("/api/auth/logout")
      .set("Authorization", `Bearer ${token}`);
    expect(logoutRes.status).toBe(200);
    expect(revokeInsertSpy).toHaveBeenCalledTimes(1);

    // Setelah logout, token yang sama ditolak (401)
    revokedSpy.mockResolvedValueOnce(true);
    const afterLogoutRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(afterLogoutRes.status).toBe(401);
  });

  it("authorizeRoles menolak role yang tidak diizinkan (403)", async () => {
    const testApp = express();
    testApp.use(express.json());
    const hash = await bcrypt.hash("demo-password-1", 10);
    vi.spyOn(authRepo, "findUserWithPasswordByEmail").mockResolvedValueOnce({
      id_pengguna: 1,
      nama: "Rizky",
      email: "rizky@gmail.com",
      password_hash: hash,
      role: "PELANGGAN",
      is_active: true,
      id_pelanggan: 1,
      no_telepon: "08123",
      user: {
        idPengguna: 1,
        nama: "Rizky",
        email: "rizky@gmail.com",
        role: "PELANGGAN",
        isActive: true,
        idPelanggan: 1,
        noTelepon: "08123",
      },
    });

    const mainApp = createApp();
    const loginRes = await request(mainApp).post("/api/auth/login").send({
      email: "rizky@gmail.com",
      password: "demo-password-1",
    });
    const token = loginRes.body.data.token as string;

    vi.spyOn(authRepo, "isTokenRevoked").mockResolvedValueOnce(false);
    testApp.get("/admin-only", authenticateJwt, authorizeRoles("ADMIN"), (_req, res) => {
      res.json({ ok: true });
    });
    testApp.use(errorHandler);

    const forbiddenRes = await request(testApp)
      .get("/admin-only")
      .set("Authorization", `Bearer ${token}`);
    expect(forbiddenRes.status).toBe(403);
  });
});
