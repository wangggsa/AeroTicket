import { Router } from "express";
import { authenticateJwt, authorizeRoles } from "../../middlewares/auth";
import {
  cancelAndRefundController,
  listRefundsController,
  processRefundController,
} from "./refunds.controller";

export const refundsRouter = Router();

refundsRouter.use(authenticateJwt);
refundsRouter.post("/cancel", authorizeRoles("PELANGGAN"), cancelAndRefundController);
refundsRouter.get("/", authorizeRoles("ADMIN"), listRefundsController);
refundsRouter.patch("/:id/process", authorizeRoles("ADMIN"), processRefundController);
