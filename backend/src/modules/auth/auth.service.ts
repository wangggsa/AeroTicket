import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import { ApiError } from "../../shared/errors";
import * as authRepo from "./auth.repository";
import type { AuthResult, AuthUser, JwtPayload } from "./auth.types";
import type { LoginInput, RegisterInput } from "./auth.validator";

function signAccessToken(user: AuthUser): string {
  const payload: JwtPayload = {
    sub: user.idPengguna,
    role: user.role,
    idPelanggan: user.idPelanggan,
    jti: crypto.randomUUID(),
  };

  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await authRepo.findUserWithPasswordByEmail(input.email);
  if (existing) {
    throw new ApiError(409, "Email sudah terdaftar.");
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await authRepo.createCustomerAccount({
    nama: input.nama,
    email: input.email,
    noTelepon: input.noTelepon,
    passwordHash,
  });

  const token = signAccessToken(user);
  return {
    token,
    expiresIn: env.JWT_EXPIRES_IN,
    user,
  };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const found = await authRepo.findUserWithPasswordByEmail(input.email);
  if (!found) {
    throw new ApiError(401, "Email atau kata sandi salah.");
  }

  if (!found.is_active) {
    throw new ApiError(403, "Akun Anda sedang dinonaktifkan. Hubungi Admin.");
  }

  const isMatch = await bcrypt.compare(input.password, found.password_hash);
  if (!isMatch) {
    throw new ApiError(401, "Email atau kata sandi salah.");
  }

  const token = signAccessToken(found.user);
  return {
    token,
    expiresIn: env.JWT_EXPIRES_IN,
    user: found.user,
  };
}

export async function logout(jti: string, idPengguna: number, exp?: number): Promise<void> {
  const expiresAt = exp ? new Date(exp * 1000) : new Date(Date.now() + 60 * 60 * 1000);
  await authRepo.revokeToken(jti, idPengguna, expiresAt);
}

export async function getMe(idPengguna: number): Promise<AuthUser> {
  const user = await authRepo.findUserById(idPengguna);
  if (!user) {
    throw new ApiError(404, "Pengguna tidak ditemukan.");
  }
  return user;
}
