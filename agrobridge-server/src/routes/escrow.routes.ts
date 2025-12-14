// src/routes/escrow.routes.ts
import { Router } from "express";
import { authenticateToken } from "../middlewares/authenticateToken";
import {
  holdPurchase,
  releasePurchase,
  refundPurchase,
} from "../controllers/escrow.controller";

const router = Router();

/**
 * Buyer places order → funds (goods + delivery) are held in ESCROW.
 * Requires: buyer authentication.
 */
router.post("/hold", authenticateToken, holdPurchase);

/**
 * Management releases funds after successful delivery:
 *  - Seller gets net goods amount (minus commission).
 *  - Courier gets delivery fee.
 *  - Platform takes commission.
 * Requires: ADMIN or ORGANIZATION role.
 */
router.post("/release", authenticateToken, releasePurchase);

/**
 * Management refunds buyer (order canceled/dispute).
 * Requires: ADMIN or ORGANIZATION role.
 */
router.post("/refund", authenticateToken, refundPurchase);

export default router;
