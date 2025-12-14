// src/routes/wallet.routes.ts

import { Router, Request, Response } from "express";
import { PrismaClient, TransactionType, TransactionStatus } from "@prisma/client";
import { z } from "zod";
import {
  getWallet,
  getWalletCateggories,
  getWalletStats,
  getAllWallets,
  
  searchWallets,
} from "../controllers/wallet.controller";
import { authenticateToken, CustomRequest } from "../middlewares/authenticateToken";
import { transferFundsBetweenWallets, fundWalletFromExternalSource } from "../services/transaction.service";

const prisma = new PrismaClient();
const router = Router();

// ---------------------------
// Zod schema for input validation
// ---------------------------
const fundWalletSchema = z.object({
  userId: z.string().uuid(),
  amount: z.number().min(0.01),
});

// ---------------------------
// Wallet Routes
// ---------------------------

/**
 * @route GET /api/wallet
 * @description Get wallet for authenticated user
 * @access Protected
 */
router.get("/", authenticateToken, getWallet);

/**
 * @route GET /api/wallet/:firebaseUid
 * @description Get wallet details by Firebase UID (only if it matches authenticated user)
 * @access Protected
 */
router.get(
  "/:firebaseUid",
  authenticateToken,
  async (req: CustomRequest, res: Response) => {
    const { firebaseUid } = req.params;

    if (req.user?.id !== firebaseUid) {
      return res
        .status(403)
        .json({ message: "Forbidden. You cannot view another user's wallet." });
    }

    try {
      const user = await prisma.user.findUnique({
        where: { firebaseUid },
        select: { id: true },
      });

      if (!user) {
        return res.status(404).json({ message: "User not found." });
      }

      const wallet = await prisma.wallet.findUnique({
        where: { userId: user.id },
        select: {
          Balance: true,
        },
      });

      if (!wallet) {
        return res
          .status(404)
          .json({ message: "Wallet not found for this user." });
      }

      res.status(200).json({
        message: "Wallet details retrieved successfully.",
        wallet,
      });
    } catch (error) {
      console.error("Error fetching wallet:", error);
      res.status(500).json({ message: "Failed to retrieve wallet details." });
    }
  }
);

/**
 * @route POST /api/wallet/transfer
 * @description Transfer funds from unwithdrawable → withdrawable
 * @access Protected
 */
// Controller wrapper for transferFundsBetweenWallets
router.post("/transfer", authenticateToken, async (req: CustomRequest, res: Response) => {
  try {
    const { fromWalletId, toWalletId, amount, description } = req.body;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    const result = await transferFundsBetweenWallets(
      fromWalletId,
      toWalletId,
      amount,
      description,
      userId,
      userRole
    );

    res.status(200).json({
      message: "Funds transferred successfully.",
      result,
    });
  } catch (error) {
    console.error("Error transferring funds:", error);
    res.status(500).json({ message: "Failed to transfer funds." });
  }
});

/**
 * @route POST /api/wallet/fund
 * @description Simulates wallet funding (mock for payment gateway)
 * @access Private
 */
router.post("/fund", authenticateToken, async (req: CustomRequest, res: Response) => {
  try {
    const { amount, paymentMethod, paymentReference } = req.body;
    const userId = req.user?.id;

    if (!userId || !amount || !paymentMethod || !paymentReference) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    const result = await fundWalletFromExternalSource(
      userId,
      amount,
      paymentMethod,
      paymentReference
    );

    res.status(200).json({
      message: "Wallet funded successfully.",
      ...result,
    });
  } catch (error) {
    console.error("Error funding wallet:", error);
    res.status(500).json({ message: "Failed to fund wallet." });
  }
});

// ---------------------------
// Admin Routes
// ---------------------------

/**
 * @route GET /api/wallet/admin/all
 * @description Get all user wallets (admin only)
 */
router.get("/admin/all", authenticateToken, getAllWallets);

/**
 * @route GET /api/wallet/system
 * @description Get system pool wallets (Investor, NGO, Company)
 */

/**
 * @route GET /api/wallet/stats
 * @description Get wallet statistics (total wallets, total balance, farmer wallets count, average balance)
 * @access Admin only
 */
router.get("/stats", authenticateToken, getWalletStats);
router.get("/categories", authenticateToken, getWalletCateggories);

/**
 * @route GET /api/wallet/search
 * @description Search for wallets by wallet ID, user email, or phone number
 * @access Admin only
 */
router.get("/search", authenticateToken, searchWallets);

export default router;
