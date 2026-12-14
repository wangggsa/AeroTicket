import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../../middlewares/auth";
import { ApiError } from "../../shared/errors";
import { sendSuccess } from "../../shared/response";
import * as refundsRepo from "./refunds.repository";
import { processRefundSchema, requestRefundSchema } from "./refunds.validator";

export async function cancelAndRefundController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user?.idPelanggan) {
      throw new ApiError(403, "Hanya Pelanggan yang dapat membatalkan tiket.");
    }
    const input = requestRefundSchema.parse(req.body);
    const result = await refundsRepo.cancelTicketAndRequestRefund({
      noTiket: input.noTiket,
      alasan: input.alasan,
      idPelanggan: req.user.idPelanggan,
      idPengguna: req.user.sub,
    });
    sendSuccess(res, 200, "Tiket berhasil dibatalkan.", result);
  } catch (err) {
    next(err);
  }
}

export async function listRefundsController(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const items = await refundsRepo.listAllRefunds();
    sendSuccess(res, 200, "Daftar pengajuan refund.", items);
  } catch (err) {
    next(err);
  }
}

export async function processRefundController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const idRefund = Number(rawId);
    if (!Number.isInteger(idRefund) || idRefund <= 0) {
      throw new ApiError(400, "ID refund tidak valid.");
    }
    const { statusRefund } = processRefundSchema.parse(req.body);
    const result = await refundsRepo.processRefund({
      idRefund,
      statusRefund,
      adminIdPengguna: req.user!.sub,
    });
    sendSuccess(res, 200, "Status refund berhasil diperbarui.", result);
  } catch (err) {
    next(err);
  }
}
