import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticateJwt } from "../../middlewares/auth";
import {
  loginController,
  logoutController,
  meController,
  registerController,
} from "./auth.controller";

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Terlalu banyak percobaan autentikasi. Silakan coba lagi nanti.",
  },
});

export const authRouter = Router();

authRouter.post("/register", authLimiter, registerController);
authRouter.post("/login", authLimiter, loginController);
authRouter.post("/logout", authenticateJwt, logoutController);
authRouter.get("/me", authenticateJwt, meController);
