// src/routes/wallet/index.ts
// -------------------------------------------------------------
// Aggregates all wallet sub-routes (user, admin, investor, coop)
// -------------------------------------------------------------

import { Router } from "express";
import adminRoutes from "./admin.routes";
import coopRoutes from "./coop.routes";
import investorRoutes from "./investor.routes";
import userRoutes from "./user.routes";
import { getWalletStats, getWalletCateggories, searchWallets } from "../../controllers/wallet.controller";
import { authenticateToken } from "../../middlewares/authenticateToken";

const router = Router();

/* ===========================================================
   ADMIN STATS ROUTES (must come before /:firebaseUid route)
   =========================================================== */

/**
 * @route GET /api/wallets/stats
 * @description Get wallet statistics (total wallets, total balance, farmer wallets count, average balance)
 * @access Admin only
 */
router.get("/stats", authenticateToken, getWalletStats);

/**
 * @route GET /api/wallets/categories
 * @description Get wallet statistics grouped by user role categories
 * @access Admin only
 */
router.get("/categories", authenticateToken, getWalletCateggories);

/**
 * @route GET /api/wallets/search
 * @description Search for wallets by wallet ID, user email, or phone number
 * @access Admin only
 */
router.get("/search", authenticateToken, searchWallets);

/* ===========================================================
   MERGE WALLET SUB-ROUTES
   =========================================================== */

router.use("/admin", adminRoutes);       // Admin wallet routes
router.use("/coop", coopRoutes);         // Cooperative wallet routes
router.use("/investor", investorRoutes); // Investor wallet routes
router.use("/", userRoutes);             // User wallet routes (default /api/wallet)

/* ===========================================================
   EXPORT
   =========================================================== */
export default router;
