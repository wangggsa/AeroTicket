import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import * as authRepo from "../modules/auth/auth.repository";
import type { JwtPayload, UserRole } from "../modules/auth/auth.types";
import { ApiError } from "../shared/errors";

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

export async function authenticateJwt(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ApiError(401, "Token autentikasi tidak ditemukan.");
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, "Token autentikasi tidak valid.");
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as unknown as JwtPayload;
    } catch {
      throw new ApiError(401, "Token tidak valid atau sudah kedaluwarsa.");
    }

    if (!decoded.jti || !decoded.sub) {
      throw new ApiError(401, "Struktur token tidak valid.");
    }

    const revoked = await authRepo.isTokenRevoked(decoded.jti);
    if (revoked) {
      throw new ApiError(401, "Sesi Anda telah berakhir. Silakan masuk kembali.");
    }

    req.user = decoded;
    next();
  } catch (err) {
    next(err);
  }
}

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ApiError(401, "Autentikasi diperlukan."));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ApiError(403, "Anda tidak memiliki izin untuk mengakses sumber daya ini."));
      return;
    }

    next();
  };
}
