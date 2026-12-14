import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../../middlewares/auth";
import { ApiError } from "../../shared/errors";
import { sendSuccess } from "../../shared/response";
import * as paymentsRepo from "./payments.repository";
import { simulatePaymentSchema } from "./payments.validator";

export async function simulatePaymentController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user?.idPelanggan) {
      throw new ApiError(403, "Hanya Pelanggan yang dapat melakukan pembayaran.");
    }
    const input = simulatePaymentSchema.parse(req.body);
    const result = await paymentsRepo.simulatePayment(req.user.idPelanggan, req.user.sub, input);
    sendSuccess(
      res,
      200,
      result.statusPembayaran === "Berhasil"
        ? "Pembayaran simulasi berhasil dan tiket diaktifkan."
        : "Pembayaran simulasi gagal. Anda dapat mencoba kembali.",
      result
    );
  } catch (err) {
    next(err);
  }
}
