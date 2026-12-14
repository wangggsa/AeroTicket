import { Router } from "express";
import {
  getFlightSeatsController,
  getMetaController,
  getPublicAddonsController,
  searchFlightsController,
} from "./flights.controller";

export const flightsRouter = Router();

flightsRouter.get("/meta", getMetaController);
flightsRouter.get("/addons", getPublicAddonsController);
flightsRouter.get("/:id/seats", getFlightSeatsController);
flightsRouter.get("/", searchFlightsController);
