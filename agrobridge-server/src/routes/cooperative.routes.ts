// src/routes/cooperative.routes.ts:
import { Router } from "express";
import {
  fundCooperativePool,
  getMyCoopContributions,
  distributeCoopProfit,
} from "../controllers/cooperative.controller";
import { authenticateToken } from "../middlewares/authenticateToken";

const router = Router();

/**
 * 🔹 User contributes to the cooperative pool
 */
router.post("/fund", authenticateToken, fundCooperativePool);

/**
 * 🔹 User views their contribution history
 */
router.get("/my", authenticateToken, getMyCoopContributions);

/**
 * 🔹 Admin distributes profit to all contributors
 */
router.post("/distribute", authenticateToken, distributeCoopProfit);

export default router;
