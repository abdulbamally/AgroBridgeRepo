// src/routes/wallet/coop.routes.ts
// -------------------------------------------------------------
// Cooperative Wallet Routes
// Handles member contributions, admin funding, profit distribution,
// wallet details, and transactions.
// -------------------------------------------------------------

import { Router } from "express";
import {
  contributeToCoopPool,
  fundCooperativePool,
  distributeCoopProfit,
  getMyCoopContributions,
  getCooperativePoolWallet,
  getCoopTransactions,
} from "../../controllers/wallet/coop.controller";
import { authenticateToken } from "../../middlewares/authenticateToken";
import { checkRole } from "../../middlewares/checkRole";
import { UserRole } from "@prisma/client";

const router = Router();

/* ===========================================================
   COOPERATIVE POOL ROUTES
   =========================================================== */

/**
 * @route POST /wallet/coop/contribute
 * @description Member contributes to the Cooperative Pool
 * @access Farmer or Cooperative Member
 */
router.post(
  "/contribute",
  authenticateToken,
  checkRole([UserRole.FARMER, UserRole.COOPERATIVE_MEMBER]),
  contributeToCoopPool
);

/**
 * @route GET /wallet/coop/my
 * @description Get contributions of the logged-in member
 * @access Farmer or Cooperative Member
 */
router.get(
  "/my",
  authenticateToken,
  checkRole([UserRole.FARMER, UserRole.COOPERATIVE_MEMBER]),
  getMyCoopContributions
);

/**
 * @route GET /wallet/coop/wallet
 * @description Get Cooperative Pool wallet details
 * @access All authenticated users
 */
router.get("/wallet", authenticateToken, getCooperativePoolWallet);

/**
 * @route POST /wallet/coop/fund
 * @description Admin funds the Cooperative Pool
 * @access Admin (Level 1 only)
 */
router.post(
  "/fund",
  authenticateToken,
  checkRole([UserRole.ADMIN_LEVEL_1]),
  fundCooperativePool
);

/**
 * @route POST /wallet/coop/distribute
 * @description Admin distributes profit to members
 * @access Admin (Level 1 only)
 */
router.post(
  "/distribute",
  authenticateToken,
  checkRole([UserRole.ADMIN_LEVEL_1]),
  distributeCoopProfit
);

/**
 * @route GET /wallet/coop/transactions
 * @description Get all Cooperative Pool transactions
 * @access Admin (Level 1 full, Level 2 & 3 read-only)
 */
router.get(
  "/transactions",
  authenticateToken,
  checkRole([
    UserRole.ADMIN_LEVEL_1,
    UserRole.ADMIN_LEVEL_2,
    UserRole.ADMIN_LEVEL_3,
  ]),
  getCoopTransactions
);

export default router;
