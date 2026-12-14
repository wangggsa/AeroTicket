import { Router } from "express";
import { authenticateJwt, authorizeRoles } from "../../middlewares/auth";
import {
  boardTicketController,
  getBoardingPassController,
  performCheckinController,
  searchCheckinController,
} from "./checkin.controller";

export const checkinRouter = Router();

checkinRouter.use(authenticateJwt);

checkinRouter.get("/search", authorizeRoles("PETUGAS_CHECKIN"), searchCheckinController);
checkinRouter.post("/", authorizeRoles("PELANGGAN", "PETUGAS_CHECKIN"), performCheckinController);
checkinRouter.post("/board", authorizeRoles("PETUGAS_CHECKIN"), boardTicketController);
checkinRouter.get(
  "/boarding-pass/:noTiket",
  authorizeRoles("PELANGGAN", "PETUGAS_CHECKIN"),
  getBoardingPassController
);
