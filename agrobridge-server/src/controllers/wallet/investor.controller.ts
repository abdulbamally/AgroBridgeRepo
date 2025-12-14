// src/controllers/wallet/investor.controller.ts
// -------------------------------------------------------------
// Handles investor wallet operations: fund pool, view dashboard,
// profit distribution, and capital refund
// Includes role-based restrictions and audit logging
// -------------------------------------------------------------

import { Response } from "express";
import prisma from "../../utils/prisma";
import { CustomRequest } from "../../middlewares/authenticateToken";
import {
  TransactionType,
  TransactionStatus,
  WalletType,
  UserRole,
  InvestmentType,
} from "@prisma/client";
import { logAudit } from "../../services/audit.service";
import { logTransaction } from "./utils";

/* ===========================================================
   Investor funds the Investor Pool (deducts from wallet)
   =========================================================== */
export const fundInvestorPool = async (req: CustomRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: "Not authenticated" });

    const investorId = req.user.id;
    const { amount } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: "Invalid amount" });
    }

    const investorWallet = await prisma.wallet.findUnique({
      where: { userId: investorId },
    });

    if (!investorWallet || investorWallet.withdrawableBalance < amount) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedInvestorWallet = await tx.wallet.update({
        where: { userId: investorId },
        data: { withdrawableBalance: { decrement: amount } },
      });

      let pool = await tx.wallet.findFirst({
        where: { type: WalletType.INVESTOR_POOL },
      });

      if (!pool) {
        pool = await tx.wallet.create({
          data: { type: WalletType.INVESTOR_POOL, withdrawableBalance: 0 },
        });
      }

      const updatedPool = await tx.wallet.update({
        where: { id: pool.id },
        data: { withdrawableBalance: { increment: amount } },
      });

      await tx.investment.create({
        data: {
          investorId,
          amount,
          type: InvestmentType.INVESTMENT,
        },
      });

      await tx.transaction.create({
        data: {
          userId: investorId,
          amount: -amount,
          type: TransactionType.WITHDRAWAL,
          status: TransactionStatus.COMPLETED,
          description: `Transferred ₦${amount} to Investor Pool`,
          balanceAfter:
            (updatedInvestorWallet.withdrawableBalance ?? 0) +
            (updatedInvestorWallet.unwithdrawableBalance ?? 0),
        },
      });

      return updatedPool;
    });

    await logAudit({
      userId: investorId,
      role: req.user.role,
      action: "FUND_INVESTOR_POOL",
      details: { investorId, amount },
    });

    return res.json({ message: "Investment successful", pool: result });
  } catch (err: any) {
    console.error("Error funding Investor Pool:", err);
    return res.status(500).json({
      message: "Failed to fund Investor Pool",
      error: err.message,
    });
  }
};

/* ===========================================================
   Investor dashboard: view total investment + profit shares
   =========================================================== */
export const getInvestorDashboard = async (req: CustomRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: "Not authenticated" });

    const investorId = req.user.id;

    const totalInvested = await prisma.investment.aggregate({
      where: { investorId },
      _sum: { amount: true },
    });

    const investments = await prisma.investment.findMany({
      where: { investorId },
      orderBy: { createdAt: "desc" },
    });

    const profitShares = await prisma.profitShare.findMany({
      where: { userId: investorId },
      orderBy: { createdAt: "desc" },
    });

    return res.json({
      totalInvested: totalInvested._sum.amount ?? 0,
      investments,
      profitShares,
    });
  } catch (err: any) {
    console.error("Error fetching investor dashboard:", err);
    return res.status(500).json({
      message: "Failed to fetch dashboard",
      error: err.message,
    });
  }
};

/* ===========================================================
   Admin distributes profit from Investor Pool → Investors
   =========================================================== */
export const distributeInvestorProfit = async (req: CustomRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: "Not authenticated" });

    const role = req.user.role as UserRole;

    const adminRoles: UserRole[] = [
      UserRole.ADMIN_LEVEL_1,
      UserRole.ADMIN_LEVEL_2,
      UserRole.ADMIN_LEVEL_3,
    ];

    if (!adminRoles.includes(role)) {
      return res.status(403).json({ message: "Only admins can distribute profit" });
    }

    const { profitAmount } = req.body;
    if (!profitAmount || profitAmount <= 0) {
      return res.status(400).json({ message: "Invalid profit amount" });
    }

    const totalInvestments = await prisma.investment.aggregate({
      _sum: { amount: true },
    });

    if (!totalInvestments._sum.amount || totalInvestments._sum.amount <= 0) {
      return res.status(400).json({ message: "No investments available" });
    }

    const contributions = await prisma.investment.findMany();
    const total = totalInvestments._sum.amount;

    await prisma.$transaction(
      contributions.map((inv) =>
        prisma.wallet.update({
          where: { userId: inv.investorId },
          data: {
            withdrawableBalance: {
              increment: (inv.amount / total) * profitAmount,
            },
          },
        })
      )
    );

    await prisma.profitShare.createMany({
      data: contributions.map((inv) => ({
        userId: inv.investorId,
        amount: (inv.amount / total) * profitAmount,
      })),
    });

    await logAudit({
      userId: req.user.id,
      role: req.user.role,
      action: "DISTRIBUTE_INVESTOR_PROFIT",
      details: { profitAmount, totalInvestors: contributions.length },
    });

    return res.json({
      message: "Investor profit distributed successfully",
      profitAmount,
    });
  } catch (err: any) {
    console.error("Error distributing investor profit:", err);
    return res.status(500).json({
      message: "Failed to distribute profit",
      error: err.message,
    });
  }
};

/* ===========================================================
   Admin Level 1 refunds investor’s principal (opt-out)
   =========================================================== */
export const refundInvestorCapital = async (req: CustomRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: "Not authenticated" });

    const role = req.user.role as UserRole;
    if (role !== UserRole.ADMIN_LEVEL_1) {
      return res
        .status(403)
        .json({ message: "Only Admin Level 1 can refund capital" });
    }

    const { userId, amount } = req.body;
    if (!userId || !amount || amount <= 0) {
      return res.status(400).json({ message: "Invalid data" });
    }

    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) {
      return res.status(404).json({ message: "Investor wallet not found" });
    }

    const updated = await prisma.wallet.update({
      where: { userId },
      data: { withdrawableBalance: { increment: amount } },
    });

    await logTransaction(
      userId,
      amount,
      "Investor capital refund",
      (updated.withdrawableBalance ?? 0) + (updated.unwithdrawableBalance ?? 0)
    );

    await logAudit({
      userId: req.user.id,
      role: req.user.role,
      action: "REFUND_INVESTOR_CAPITAL",
      details: { userId, amount, walletId: updated.id },
    });

    return res.json({
      message: "Investor capital refunded successfully",
      wallet: updated,
    });
  } catch (err: any) {
    console.error("Error refunding investor capital:", err);
    return res.status(500).json({
      message: "Failed to refund investor capital",
      error: err.message,
    });
  }
};
