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

export interface AuthResponse {
  token: string;
  expiresIn: string;
  user: AuthUser;
}

export const ROLE_HOME_PATH: Record<UserRole, string> = {
  PELANGGAN: "/pelanggan",
  PETUGAS_CHECKIN: "/checkin",
  ADMIN: "/admin",
  MANAJEMEN: "/manajemen",
};

export const ROLE_LABEL: Record<UserRole, string> = {
  PELANGGAN: "Pelanggan",
  PETUGAS_CHECKIN: "Petugas Check-in",
  ADMIN: "Admin",
  MANAJEMEN: "Manajemen",
};
