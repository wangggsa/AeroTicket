import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../../middlewares/auth";
import { ApiError } from "../../shared/errors";
import { sendSuccess } from "../../shared/response";
import * as bookingsRepo from "./bookings.repository";
import { createBookingSchema } from "./bookings.validator";

export async function createBookingController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user?.idPelanggan) {
      throw new ApiError(403, "Hanya akun Pelanggan yang dapat membuat pemesanan.");
    }
    const input = createBookingSchema.parse(req.body);
    const result = await bookingsRepo.createBooking(req.user.idPelanggan, req.user.sub, input);
    sendSuccess(res, 201, "Pemesanan berhasil dibuat. Silakan selesaikan pembayaran.", result);
  } catch (err) {
    next(err);
  }
}

export async function listBookingsController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user?.idPelanggan) {
      throw new ApiError(403, "Hanya akun Pelanggan yang memiliki riwayat pemesanan.");
    }
    const items = await bookingsRepo.listCustomerBookings(req.user.idPelanggan);
    sendSuccess(res, 200, "Riwayat pemesanan.", items);
  } catch (err) {
    next(err);
  }
}

export async function getBookingDetailController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user?.idPelanggan) {
      throw new ApiError(403, "Hanya akun Pelanggan yang dapat mengakses detail pemesanan.");
    }
    const kode = Array.isArray(req.params.kodeBooking)
      ? req.params.kodeBooking[0]
      : req.params.kodeBooking;
    const detail = await bookingsRepo.getCustomerBookingByCode(kode, req.user.idPelanggan);
    if (!detail) {
      throw new ApiError(404, "Pemesanan tidak ditemukan.");
    }
    sendSuccess(res, 200, "Detail pemesanan.", detail);
  } catch (err) {
    next(err);
  }
}
