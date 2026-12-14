import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../../shared/errors";
import { sendSuccess } from "../../shared/response";
import * as flightsRepo from "./flights.repository";
import { flightSearchSchema } from "./flights.validator";

export async function getMetaController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const meta = await flightsRepo.getFlightMeta();
    sendSuccess(res, 200, "Data referensi pencarian penerbangan.", meta);
  } catch (err) {
    next(err);
  }
}

export async function searchFlightsController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filters = flightSearchSchema.parse(req.query);
    const items = await flightsRepo.searchFlights(filters);
    sendSuccess(res, 200, "Hasil pencarian penerbangan.", items);
  } catch (err) {
    next(err);
  }
}

export async function getFlightSeatsController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const idPenerbangan = Number(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
    const idTarif = Number(req.query.idTarif);
    if (!Number.isInteger(idPenerbangan) || !Number.isInteger(idTarif)) {
      throw new ApiError(400, "Parameter penerbangan dan tarif tidak valid.");
    }
    const result = await flightsRepo.getFlightSeats(idPenerbangan, idTarif);
    if (!result.flight) {
      throw new ApiError(404, "Penerbangan atau tarif tidak ditemukan.");
    }
    sendSuccess(res, 200, "Peta kursi penerbangan.", result);
  } catch (err) {
    next(err);
  }
}

export async function getPublicAddonsController(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const addons = await flightsRepo.listPublicAddons();
    sendSuccess(res, 200, "Daftar layanan tambahan.", addons);
  } catch (err) {
    next(err);
  }
}
