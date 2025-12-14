// src/routes/wallet/investor.routes.ts
// -------------------------------------------------------------
// Investor Wallet Routes
// Handles investor wallet funding, dashboard, and profit distribution
// -------------------------------------------------------------

import { Router } from "express";
import {
  fundInvestorPool,
  getInvestorDashboard,
  distributeInvestorProfit,
  refundInvestorCapital,   // ✅ don’t forget refund route (Admin Level 1)
} from "../../controllers/wallet/investor.controller"; // ✅ fixed import
import { authenticateToken } from "../../middlewares/authenticateToken";
import { checkRole } from "../../middlewares/checkRole";
import { UserRole } from "@prisma/client";

const router = Router();

/* ===========================================================
   INVESTOR ROUTES
   =========================================================== */

/**
 * @route POST /wallet/investor/fund-pool
 * @description Investor funds Investor Pool (from wallet)
 * @access Investor only
 */
router.post(
  "/fund-pool",
  authenticateToken,
  checkRole([UserRole.INVESTOR]),
  fundInvestorPool
);

/**
 * @route GET /wallet/investor/dashboard
 * @description Investor dashboard (investments + profits)
 * @access Investor only
 */
router.get(
  "/dashboard",
  authenticateToken,
  checkRole([UserRole.INVESTOR]),
  getInvestorDashboard
);

/**
 * @route POST /wallet/investor/distribute-profit
 * @description Admin distributes profit to investors
 * @access Admin (Level 1, 2, 3)
 */
router.post(
  "/distribute-profit",
  authenticateToken,
  checkRole([UserRole.ADMIN_LEVEL_1, UserRole.ADMIN_LEVEL_2, UserRole.ADMIN_LEVEL_3]),
  distributeInvestorProfit
);

/**
 * @route POST /wallet/investor/refund-capital
 * @description Admin refunds investor capital (opt-out)
 * @access Admin (Level 1 only)
 */
router.post(
  "/refund-capital",
  authenticateToken,
  checkRole([UserRole.ADMIN_LEVEL_1]),
  refundInvestorCapital
);

export default router;
