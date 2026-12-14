import { Router } from "express";
import { authenticateJwt, authorizeRoles } from "../../middlewares/auth";
import {
  createBookingController,
  getBookingDetailController,
  listBookingsController,
} from "./bookings.controller";

export const bookingsRouter = Router();

bookingsRouter.use(authenticateJwt, authorizeRoles("PELANGGAN"));
bookingsRouter.get("/", listBookingsController);
bookingsRouter.get("/:kodeBooking", getBookingDetailController);
bookingsRouter.post("/", createBookingController);
