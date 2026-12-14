import { Router } from "express";
import { authenticateJwt, authorizeRoles } from "../../middlewares/auth";
import { simulatePaymentController } from "./payments.controller";

export const paymentsRouter = Router();

paymentsRouter.use(authenticateJwt, authorizeRoles("PELANGGAN"));
paymentsRouter.post("/simulate", simulatePaymentController);
