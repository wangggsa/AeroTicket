import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../../middlewares/auth";
import { sendSuccess } from "../../shared/response";
import * as reportsRepo from "./reports.repository";
import { reportFilterSchema } from "./reports.validator";

export async function getDashboardController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { startDate, endDate } = reportFilterSchema.parse(req.query);
    const data = await reportsRepo.getManagementDashboard(startDate, endDate);
    sendSuccess(res, 200, "Data dashboard manajemen.", data);
  } catch (err) {
    next(err);
  }
}
