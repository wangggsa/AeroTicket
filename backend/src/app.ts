import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { checkDatabaseHealth } from "./config/db";
import { env } from "./config/env";
import { swaggerSpec } from "./config/swagger";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";
import { adminRouter } from "./modules/admin/admin.routes";
import { authRouter } from "./modules/auth/auth.routes";
import { bookingsRouter } from "./modules/bookings/bookings.routes";
import { checkinRouter } from "./modules/checkin/checkin.routes";
import { flightsRouter } from "./modules/flights/flights.routes";
import { notificationsRouter } from "./modules/notifications/notifications.routes";
import { paymentsRouter } from "./modules/payments/payments.routes";
import { refundsRouter } from "./modules/refunds/refunds.routes";
import { reportsRouter } from "./modules/reports/reports.routes";
import { sendError, sendSuccess } from "./shared/response";

export function createApp(): express.Express {
  const app = express();

  app.use(helmet());

  const allowedOrigins = env.CORS_ORIGIN.split(",").map((origin) => origin.trim());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("Asal permintaan tidak diizinkan oleh kebijakan CORS."));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: "1mb" }));

  const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: "Terlalu banyak permintaan. Silakan coba lagi beberapa saat.",
    },
  });
  app.use("/api", generalLimiter);

  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  app.get("/api/health", async (_req, res) => {
    try {
      const db = await checkDatabaseHealth();
      return sendSuccess(res, 200, "AeroTiket API berjalan normal.", {
        service: "aerotiket-backend",
        environment: env.NODE_ENV,
        database: db,
      });
    } catch {
      return sendError(res, 503, "Layanan backend aktif, tetapi koneksi basis data gagal.");
    }
  });

  app.use("/api/auth", authRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/flights", flightsRouter);
  app.use("/api/bookings", bookingsRouter);
  app.use("/api/payments", paymentsRouter);
  app.use("/api/checkin", checkinRouter);
  app.use("/api/refunds", refundsRouter);
  app.use("/api/notifications", notificationsRouter);
  app.use("/api/reports", reportsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
