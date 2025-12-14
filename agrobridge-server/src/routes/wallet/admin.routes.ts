// src/routes/wallet/admin.routes.ts
// -------------------------------------------------------------
// Admin Wallet Routes
// Handles wallet management: credit, debit, view all wallets, system wallets
// -------------------------------------------------------------

import { Router } from "express";
import {
  adminCreditWallet,
  adminDebitWallet,
  getAllWallets,
  getStats,
  getSystemAccounts,
} from "../../controllers/wallet/admin.controller";  // ✅ fixed import
import { authenticateToken } from "../../middlewares/authenticateToken";
import { checkRole } from "../../middlewares/checkRole";
import { UserRole } from "@prisma/client";

const router = Router();

/* ===========================================================
   ADMIN WALLET ROUTES
   =========================================================== */

/**
 * @route POST /wallet/admin/credit
 * @description Admin manually credits a user's wallet
 * @access Admin (Level 1 only)
 */
router.post(
  "/credit",
  authenticateToken,
  checkRole([UserRole.ADMIN_LEVEL_1]),
  adminCreditWallet
);

/**
 * @route POST /wallet/admin/debit
 * @description Admin manually debits a user's wallet
 * @access Admin (Level 1 only)
 */
router.post(
  "/debit",
  authenticateToken,
  checkRole([UserRole.ADMIN_LEVEL_1]),
  adminDebitWallet
);

/**
 * @route GET /wallet/admin/all
 * @description Get all wallets (users + system)
 * @access Admin (Level 2 & 3 can view)
 */
router.get(
  "/all",
  authenticateToken,
  checkRole([UserRole.ADMIN_LEVEL_2, UserRole.ADMIN_LEVEL_3]),
  getAllWallets
);

router.get(
  "/stats",
  authenticateToken,
  checkRole([UserRole.ADMIN_LEVEL_2, UserRole.ADMIN_LEVEL_3]),
  getStats
);

/**
 * @route GET /wallet/system
 * @description Get system pool wallets (Investor, Company, Escrow, Takaful, Cooperative)
 * @access Admin (any level)
 */
router.get(
  "/system",
  authenticateToken,
  checkRole([
    UserRole.ADMIN_LEVEL_1,
    UserRole.ADMIN_LEVEL_2,
    UserRole.ADMIN_LEVEL_3,
  ]),
  getSystemAccounts
);

export default router;
