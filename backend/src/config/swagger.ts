export const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "AeroTiket REST API",
    version: "1.0.0",
    description:
      "Dokumentasi REST API sistem pemesanan tiket pesawat AeroTiket (Proyek Akhir Sistem Basis Data).",
  },
  servers: [
    {
      url: "http://localhost:5000",
      description: "Local Development Server",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
  paths: {
    "/api/health": {
      get: {
        tags: ["System"],
        summary: "Memeriksa status API dan koneksi PostgreSQL",
        responses: {
          "200": {
            description: "API dan database berjalan normal",
          },
          "503": {
            description: "Koneksi database gagal",
          },
        },
      },
    },
    "/api/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Registrasi akun Pelanggan baru",
        responses: {
          "201": { description: "Registrasi berhasil" },
          "409": { description: "Email sudah terdaftar" },
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Masuk dan mendapatkan JWT Bearer token (1 jam)",
        responses: {
          "200": { description: "Berhasil masuk" },
          "401": { description: "Email atau kata sandi salah" },
        },
      },
    },
    "/api/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Keluar dan merevokasi JWT token saat ini",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "Berhasil keluar" },
          "401": { description: "Token tidak valid" },
        },
      },
    },
    "/api/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Mendapatkan profil pengguna yang sedang masuk",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "Profil pengguna" },
          "401": { description: "Token tidak valid atau sudah direvokasi" },
        },
      },
    },
  },
};
