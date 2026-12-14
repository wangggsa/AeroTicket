export type UserRole = "PELANGGAN" | "PETUGAS_CHECKIN" | "ADMIN" | "MANAJEMEN";

export interface AuthUser {
  idPengguna: number;
  nama: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  idPelanggan: number | null;
  noTelepon: string | null;
}

export interface JwtPayload {
  sub: number;
  role: UserRole;
  idPelanggan: number | null;
  jti: string;
  iat?: number;
  exp?: number;
}

export interface AuthResult {
  token: string;
  expiresIn: string;
  user: AuthUser;
}
