import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../../middlewares/auth";
import { ApiError } from "../../shared/errors";
import { sendSuccess } from "../../shared/response";
import * as checkinRepo from "./checkin.repository";
import { performCheckinSchema, searchCheckinSchema } from "./checkin.validator";

export async function searchCheckinController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { q } = searchCheckinSchema.parse(req.query);
    const items = await checkinRepo.searchTicketsForStaff(q);
    sendSuccess(res, 200, "Hasil pencarian tiket check-in.", items);
  } catch (err) {
    next(err);
  }
}

export async function performCheckinController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { noTiket } = performCheckinSchema.parse(req.body);
    const result = await checkinRepo.performCheckin({
      noTiket,
      actorRole: req.user!.role,
      actorIdPengguna: req.user!.sub,
      actorIdPelanggan: req.user!.idPelanggan,
    });
    sendSuccess(res, 200, "Check-in berhasil dan boarding pass diterbitkan.", result);
  } catch (err) {
    next(err);
  }
}

export async function boardTicketController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { noTiket } = performCheckinSchema.parse(req.body);
    const result = await checkinRepo.markTicketBoarded(noTiket, req.user!.sub);
    sendSuccess(res, 200, "Status tiket diperbarui menjadi Digunakan.", result);
  } catch (err) {
    next(err);
  }
}

export async function getBoardingPassController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const noTiket = Array.isArray(req.params.noTiket) ? req.params.noTiket[0] : req.params.noTiket;
    const bp = await checkinRepo.getBoardingPass(noTiket, req.user!.role, req.user!.idPelanggan);
    if (!bp) {
      throw new ApiError(404, "Tiket tidak ditemukan.");
    }
    sendSuccess(res, 200, "Data boarding pass.", bp);
  } catch (err) {
    next(err);
  }
}
