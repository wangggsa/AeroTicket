import { query, withTransaction } from "../../config/db";
import type { AuthUser, UserRole } from "./auth.types";

interface UserWithPasswordRow {
  id_pengguna: number;
  nama: string;
  email: string;
  password_hash: string;
  role: UserRole;
  is_active: boolean;
  id_pelanggan: number | null;
  no_telepon: string | null;
}

interface UserProfileRow {
  id_pengguna: number;
  nama: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  id_pelanggan: number | null;
  no_telepon: string | null;
}

function mapUserRow(row: UserProfileRow): AuthUser {
  return {
    idPengguna: row.id_pengguna,
    nama: row.nama,
    email: row.email,
    role: row.role,
    isActive: row.is_active,
    idPelanggan: row.id_pelanggan,
    noTelepon: row.no_telepon,
  };
}

export async function findUserWithPasswordByEmail(
  email: string
): Promise<(UserWithPasswordRow & { user: AuthUser }) | null> {
  const result = await query<UserWithPasswordRow>(
    `SELECT u.id_pengguna, u.nama, u.email, u.password_hash, u.role, u.is_active,
            p.id_pelanggan, p.no_telepon
       FROM pengguna u
       LEFT JOIN pelanggan p ON p.id_pengguna = u.id_pengguna
      WHERE LOWER(u.email) = LOWER($1)
      LIMIT 1`,
    [email]
  );

  const row = result.rows[0];
  if (!row) {
    return null;
  }

  return {
    ...row,
    user: mapUserRow(row),
  };
}

export async function findUserById(idPengguna: number): Promise<AuthUser | null> {
  const result = await query<UserProfileRow>(
    `SELECT u.id_pengguna, u.nama, u.email, u.role, u.is_active,
            p.id_pelanggan, p.no_telepon
       FROM pengguna u
       LEFT JOIN pelanggan p ON p.id_pengguna = u.id_pengguna
      WHERE u.id_pengguna = $1
      LIMIT 1`,
    [idPengguna]
  );

  const row = result.rows[0];
  return row ? mapUserRow(row) : null;
}

export async function createCustomerAccount(params: {
  nama: string;
  email: string;
  noTelepon: string;
  passwordHash: string;
}): Promise<AuthUser> {
  return withTransaction(async (client) => {
    const userRes = await client.query<{ id_pengguna: number }>(
      `INSERT INTO pengguna (nama, email, password_hash, role, is_active)
       VALUES ($1, LOWER($2), $3, 'PELANGGAN', TRUE)
       RETURNING id_pengguna`,
      [params.nama, params.email, params.passwordHash]
    );
    const idPengguna = userRes.rows[0].id_pengguna;

    const custRes = await client.query<{ id_pelanggan: number }>(
      `INSERT INTO pelanggan (id_pengguna, nama, email, no_telepon, password_hash)
       VALUES ($1, $2, LOWER($3), $4, $5)
       RETURNING id_pelanggan`,
      [idPengguna, params.nama, params.email, params.noTelepon, params.passwordHash]
    );

    await client.query(
      `INSERT INTO audit_logs (id_pengguna, aksi, entitas, id_entitas, ringkasan)
       VALUES ($1, 'REGISTER_PELANGGAN', 'pengguna', $2, 'Registrasi akun pelanggan baru')`,
      [idPengguna, String(idPengguna)]
    );

    return {
      idPengguna,
      nama: params.nama,
      email: params.email.toLowerCase(),
      role: "PELANGGAN",
      isActive: true,
      idPelanggan: custRes.rows[0].id_pelanggan,
      noTelepon: params.noTelepon,
    };
  });
}

export async function revokeToken(jti: string, idPengguna: number, expiresAt: Date): Promise<void> {
  await query(
    `INSERT INTO revoked_tokens (jti, id_pengguna, expires_at)
     VALUES ($1, $2, $3)
     ON CONFLICT (jti) DO NOTHING`,
    [jti, idPengguna, expiresAt]
  );
}

export async function isTokenRevoked(jti: string): Promise<boolean> {
  const result = await query<{ jti: string }>(
    `SELECT jti FROM revoked_tokens WHERE jti = $1 LIMIT 1`,
    [jti]
  );
  return (result.rowCount ?? 0) > 0;
}
