// src/routes/wallet/user.routes.ts
// -------------------------------------------------------------
// User Wallet Routes
// Handles farmer & general user wallets (dual or single wallet)
// -------------------------------------------------------------

import { Router, Request, Response } from "express";
import { TransactionType, TransactionStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import {
  getWallet,
  transferFundsToWithdrawable,
  verifyWallet,
  sendMoney,
  fundWalletExternal,
} from "../../controllers/wallet/user.controller"; // ✅ fixed import
import { authenticateToken, CustomRequest } from "../../middlewares/authenticateToken";
import { checkRole } from "../../middlewares/checkRole";
import prisma from "../../utils/prisma"; // ✅ Use shared Prisma instance

const router = Router();

/* ===========================================================
   ZOD VALIDATION
   =========================================================== */
const fundWalletSchema = z.object({
  userId: z.string().uuid(),
  amount: z.number().min(0.01),
});

/* ===========================================================
   USER WALLET ROUTES
   =========================================================== */

/**
 * @route GET /wallet
 * @description Get wallet for authenticated user
 * @access Protected
 */
router.get("/", authenticateToken, getWallet);

/**
 * @route GET /wallet/me
 * @description Get wallet for authenticated user (alias for /)
 * @access Protected
 */
router.get("/me", authenticateToken, getWallet);

router.get("/verify-wallet", authenticateToken, verifyWallet);

/**
 * @route POST /wallet/send-money
 * @description Send money to another user's wallet (requires transaction PIN)
 * @access Protected
 */
router.post("/send-money", authenticateToken, sendMoney);

/**
 * @route POST /wallet/fund-external
 * @description Fund wallet from external payment source (bank transfer, credit card, etc.)
 * @access Protected
 */
router.post("/fund-external", authenticateToken, fundWalletExternal);

/**
 * @route GET /wallet/:firebaseUid
 * @description Get wallet details by Firebase UID (only if owner)
 * @access Protected
 */
router.get("/:firebaseUid", authenticateToken, async (req: CustomRequest, res: Response) => {
  const { firebaseUid } = req.params;

  try {
    const user = await prisma.user.findUnique({
      where: { firebaseUid },
      select: { id: true, role: true },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    // ✅ Ensure only owner can access
    if (req.user?.id !== user.id) {
      return res.status(403).json({ message: "Forbidden. You cannot view another user's wallet." });
    }

    const wallet = await prisma.wallet.findUnique({
      where: { userId: user.id },
      select: { Balance: true },
    });

    if (!wallet) {
      return res.status(404).json({ message: "Wallet not found for this user." });
    }

    res.status(200).json({ message: "Wallet details retrieved successfully.", wallet });
  } catch (error) {
    console.error("Error fetching wallet:", error);
    res.status(500).json({ message: "Failed to retrieve wallet details." });
  }
});

/**
 * @route POST /wallet/transfer
 * @description Transfer funds from unwithdrawable → withdrawable
 * @note Only applies to FARMERS
 * @access Protected (Farmer only)
 */
router.post(
  "/transfer",
  authenticateToken,
  checkRole([UserRole.FARMER]),
  transferFundsToWithdrawable
);

/**
 * @route POST /wallet/fund
 * @description Simulates wallet funding (testing only)
 * @note Investors can fund their wallet before moving to Investor Pool
 * @access Admin Level 1 only (testing)
 */
router.post(
  "/fund",
  authenticateToken,
  checkRole([UserRole.ADMIN_LEVEL_1]),
  async (req: Request, res: Response) => {
    try {
      const { userId, amount } = fundWalletSchema.parse(req.body);

      const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
      if (!user) return res.status(404).json({ message: "User not found." });

      const userWallet = await prisma.wallet.findUnique({ where: { userId } });
      if (!userWallet) return res.status(404).json({ message: "User wallet not found." });

      const result = await prisma.$transaction(async (tx) => {
        const updatedWallet = await tx.wallet.update({
          where: { userId },
          data: { withdrawableBalance: { increment: amount } },
        });

        const balanceAfter =
          (updatedWallet.withdrawableBalance ?? 0) + (updatedWallet.unwithdrawableBalance ?? 0);

        const transaction = await tx.transaction.create({
          data: {
            userId,
            amount,
            type: TransactionType.DEPOSIT,
            status: TransactionStatus.COMPLETED,
            description: `Wallet funded manually: +₦${amount.toFixed(2)}`,
            balanceAfter,
          },
        });

        return { updatedWallet, transaction };
      });

      return res.status(200).json({
        message: "Wallet funded successfully.",
        wallet: result.updatedWallet,
        transaction: result.transaction,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input data.", errors: error.issues });
      }
      console.error("Failed to fund wallet:", error);
      return res.status(500).json({ message: "Failed to fund wallet. An unexpected error occurred." });
    }
  }
);

export default router;
