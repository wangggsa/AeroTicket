import type { Response } from "express";

export interface SuccessPayload<T> {
  success: true;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ErrorPayload {
  success: false;
  message: string;
  errors?: string[];
}

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T,
  meta?: Record<string, unknown>
): Response<SuccessPayload<T>> {
  const payload: SuccessPayload<T> = {
    success: true,
    message,
    data,
    ...(meta ? { meta } : {}),
  };
  return res.status(statusCode).json(payload);
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  errors?: string[]
): Response<ErrorPayload> {
  const payload: ErrorPayload = {
    success: false,
    message,
    ...(errors && errors.length > 0 ? { errors } : {}),
  };
  return res.status(statusCode).json(payload);
}
