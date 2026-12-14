import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../../middlewares/auth";
import { sendSuccess } from "../../shared/response";
import * as authService from "./auth.service";
import { loginSchema, registerSchema } from "./auth.validator";

export async function registerController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = registerSchema.parse(req.body);
    const result = await authService.register(input);
    sendSuccess(res, 201, "Registrasi berhasil.", result);
  } catch (err) {
    next(err);
  }
}

export async function loginController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = loginSchema.parse(req.body);
    const result = await authService.login(input);
    sendSuccess(res, 200, "Berhasil masuk.", result);
  } catch (err) {
    next(err);
  }
}

export async function logoutController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (req.user) {
      await authService.logout(req.user.jti, req.user.sub, req.user.exp);
    }
    sendSuccess(res, 200, "Berhasil keluar.", null);
  } catch (err) {
    next(err);
  }
}

export async function meController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await authService.getMe(req.user!.sub);
    sendSuccess(res, 200, "Data profil pengguna.", user);
  } catch (err) {
    next(err);
  }
}
