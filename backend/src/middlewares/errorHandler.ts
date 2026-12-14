import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { ApiError, mapPostgresError } from "../shared/errors";
import { sendError } from "../shared/response";

export function notFoundHandler(_req: Request, res: Response): Response {
  return sendError(res, 404, "Endpoint tidak ditemukan.");
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response {
  if (err instanceof ApiError) {
    return sendError(res, err.statusCode, err.message, err.errors);
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
    return sendError(res, 400, "Data permintaan tidak valid.", details);
  }

  const mappedPg = mapPostgresError(err);
  if (mappedPg) {
    return sendError(res, mappedPg.statusCode, mappedPg.message);
  }

  return sendError(res, 500, "Terjadi kesalahan internal pada server.");
}
