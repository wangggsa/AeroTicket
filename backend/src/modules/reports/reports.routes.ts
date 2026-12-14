import { Router } from "express";
import { authenticateJwt, authorizeRoles } from "../../middlewares/auth";
import { getDashboardController } from "./reports.controller";

export const reportsRouter = Router();

reportsRouter.use(authenticateJwt, authorizeRoles("MANAJEMEN"));
reportsRouter.get("/dashboard", getDashboardController);
