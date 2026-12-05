import express from "express";
import config from "../../../config";
import auth from "../../middlewares/auth";
import rateLimiter from "../../middlewares/rateLimiter";
import validateRequest from "../../middlewares/validateRequest";
import { authControllers } from "./auth.controller";
import { AuthValidation } from "./auth.validation";

const router = express.Router();

// Limits brute-force attempts: 20 requests per 15 minutes per IP
const authLimiter = rateLimiter(config.rate_limit.auth_window_minutes, config.rate_limit.auth_max_requests);

router.post(
  "/register",
  authLimiter,
  validateRequest(AuthValidation.registerSchema),
  authControllers.register
);
router.post(
  "/login",
  authLimiter,
  validateRequest(AuthValidation.loginSchema),
  authControllers.login
);
// Public list the registration form uses
router.get("/interests", authControllers.getInterests);
router.get("/me", auth(), authControllers.me);

export const authRoutes = router;
