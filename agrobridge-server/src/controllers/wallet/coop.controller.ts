// src/controllers/wallet/coop.controller.ts
// -------------------------------------------------------------
// Handles all Cooperative Wallet operations.
// -------------------------------------------------------------

import { Response } from "express";
import prisma from "../../utils/prisma";
import { CustomRequest } from "../../middlewares/authenticateToken";
import {
  WalletType,
  TransactionType,
  TransactionStatus,
  UserRole,
} from "@prisma/client";
import { logAudit } from "../../services/audit.service";
import { logTransaction } from "./utils"; // Shared transaction logger

/* ===========================================================
   COOPERATIVE WALLET HANDLERS
   =========================================================== */

/**
 * ✅ Member contributes to the Cooperative Pool
 * Deducts from their withdrawable wallet → credits Cooperative Pool
 */
export const contributeToCoopPool = async (req: CustomRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const role = req.user?.role;

    if (!userId || !role) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const coopRoles: UserRole[] = [UserRole.FARMER, UserRole.COOPERATIVE_MEMBER];
    if (!coopRoles.includes(role as UserRole)) {
      return res.status(403).json({
        message: "Only farmers or cooperative members can contribute",
      });
    }

    const { amount } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: "Invalid contribution amount" });
    }

    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    if (!wallet || wallet.withdrawableBalance < amount) {
      return res
        .status(400)
        .json({ message: "Insufficient withdrawable balance" });
    }

    const result = await prisma.$transaction(async (tx) => {
      // Deduct from user wallet
      const updatedUserWallet = await tx.wallet.update({
        where: { userId },
        data: { withdrawableBalance: { decrement: amount } },
      });

      // Find or create pool
      let pool = await tx.wallet.findFirst({
        where: { type: WalletType.COOPERATIVE_POOL },
      });
      if (!pool) {
        pool = await tx.wallet.create({
          data: {
            type: WalletType.COOPERATIVE_POOL,
            withdrawableBalance: 0,
          },
        });
      }

      const updatedPool = await tx.wallet.update({
        where: { id: pool.id },
        data: { withdrawableBalance: { increment: amount } },
      });

      // Log contribution
      await tx.cooperativeContribution.create({
        data: { userId, amount },
      });

      // Log transactions
      await tx.transaction.createMany({
        data: [
          {
            userId,
            amount: -amount,
            type: TransactionType.WITHDRAWAL,
            status: TransactionStatus.COMPLETED,
            description: `Contributed ₦${amount} to Cooperative Pool`,
            balanceAfter:
              updatedUserWallet.withdrawableBalance +
              updatedUserWallet.unwithdrawableBalance,
          },
          {
            userId,
            amount,
            type: TransactionType.DEPOSIT,
            status: TransactionStatus.COMPLETED,
            description: `Cooperative Pool credited with ₦${amount}`,
            balanceAfter:
              updatedPool.withdrawableBalance +
              updatedPool.unwithdrawableBalance,
          },
        ],
      });

      return updatedPool;
    });

    await logAudit({
      userId,
      role,
      action: "CONTRIBUTE_TO_COOP",
      details: { amount },
    });

    return res.json({
      message: "Contribution successful",
      pool: result,
    });
  } catch (err: any) {
    console.error("Error contributing to Cooperative Pool:", err);
    return res.status(500).json({
      message: "Failed to contribute to Cooperative Pool",
      error: err.message,
    });
  }
};

/**
 * ✅ Admin funds the Cooperative Pool directly
 */
export const fundCooperativePool = async (req: CustomRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const role = req.user?.role;

    if (!userId || !role) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    if (role !== UserRole.ADMIN_LEVEL_1) {
      return res
        .status(403)
        .json({ message: "Only Admin Level 1 can fund the Cooperative Pool." });
    }

    const { amount } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: "Invalid amount" });
    }

    let pool = await prisma.wallet.findFirst({
      where: { type: WalletType.COOPERATIVE_POOL },
    });
    if (!pool) {
      pool = await prisma.wallet.create({
        data: { type: WalletType.COOPERATIVE_POOL, withdrawableBalance: 0 },
      });
    }

    const updatedPool = await prisma.wallet.update({
      where: { id: pool.id },
      data: { withdrawableBalance: { increment: amount } },
    });

    await logTransaction(
      userId,
      amount,
      "Admin funded Cooperative Pool",
      updatedPool.withdrawableBalance + updatedPool.unwithdrawableBalance
    );

    await logAudit({
      userId,
      role,
      action: "FUND_COOPERATIVE_POOL",
      details: { amount, walletId: updatedPool.id },
    });

    return res.json({
      message: "Cooperative Pool funded successfully",
      wallet: updatedPool,
    });
  } catch (err: any) {
    console.error("Error funding Cooperative Pool:", err);
    return res.status(500).json({
      message: "Failed to fund Cooperative Pool",
      error: err.message,
    });
  }
};

/**
 * ✅ Admin distributes profits (pro-rata based on contributions)
 */
export const distributeCoopProfit = async (req: CustomRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const role = req.user?.role;

    if (!userId || !role) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    if (role !== UserRole.ADMIN_LEVEL_1) {
      return res
        .status(403)
        .json({ message: "Only Admin Level 1 can distribute Cooperative profit." });
    }

    const { profitAmount } = req.body;
    if (!profitAmount || profitAmount <= 0) {
      return res.status(400).json({ message: "Invalid profit amount" });
    }

    // Total contributions
    const totalContributions = await prisma.cooperativeContribution.aggregate({
      _sum: { amount: true },
    });

    if (!totalContributions._sum.amount || totalContributions._sum.amount <= 0) {
      return res.status(400).json({ message: "No contributions available" });
    }

    const total = totalContributions._sum.amount;
    const contributors = await prisma.cooperativeContribution.findMany();

    await prisma.$transaction(
      contributors.map((c) =>
        prisma.wallet.update({
          where: { userId: c.userId },
          data: {
            withdrawableBalance: {
              increment: (c.amount / total) * profitAmount,
            },
          },
        })
      )
    );

    await logAudit({
      userId,
      role,
      action: "DISTRIBUTE_COOP_PROFIT",
      details: { profitAmount, contributors: contributors.length },
    });

    return res.json({
      message: "Profit distributed successfully",
      profitAmount,
      contributors: contributors.length,
    });
  } catch (err: any) {
    console.error("Error distributing Cooperative profit:", err);
    return res.status(500).json({
      message: "Failed to distribute profit",
      error: err.message,
    });
  }
};

/**
 * ✅ Get Cooperative Pool wallet details
 */
export const getCooperativePoolWallet = async (
  req: CustomRequest,
  res: Response
) => {
  try {
    const pool = await prisma.wallet.findFirst({
      where: { type: WalletType.COOPERATIVE_POOL },
    });
    if (!pool) {
      return res
        .status(404)
        .json({ message: "Cooperative Pool wallet not found" });
    }

    return res.json({ wallet: pool });
  } catch (err: any) {
    console.error("Error fetching Cooperative Pool wallet:", err);
    return res.status(500).json({
      message: "Failed to fetch Cooperative Pool wallet",
      error: err.message,
    });
  }
};

/**
 * ✅ Get contributions of the logged-in user
 */
export const getMyCoopContributions = async (
  req: CustomRequest,
  res: Response
) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const contributions = await prisma.cooperativeContribution.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ contributions });
  } catch (err: any) {
    console.error("Error fetching contributions:", err);
    return res.status(500).json({
      message: "Failed to fetch contributions",
      error: err.message,
    });
  }
};

/**
 * ✅ Get all cooperative transactions (Admin view)
 */
export const getCoopTransactions = async (
  req: CustomRequest,
  res: Response
) => {
  try {
    const transactions = await prisma.transaction.findMany({
      where: { description: { contains: "Cooperative Pool" } },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ transactions });
  } catch (err: any) {
    console.error("Error fetching Cooperative transactions:", err);
    return res.status(500).json({
      message: "Failed to fetch Cooperative transactions",
      error: err.message,
    });
  }
};
