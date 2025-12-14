import { Response } from "express";
import { CustomRequest } from "../middlewares/authenticateToken";
import prisma from "../utils/prisma";
import { UserRole, TransactionType, TransactionStatus } from "@prisma/client";

export const recordHarvestSettlement = async (req: CustomRequest, res: Response) => {
  try {
    if (req.user?.role !== UserRole.ADMIN) {
      return res.status(403).json({ message: "Forbidden: Only admin can record harvest settlements." });
    }

    const { farmerId, totalRevenue, farmerSharePercent = 70, investorSharePercent = 30 } = req.body;

    if (!farmerId || !totalRevenue || totalRevenue <= 0) {
      return res.status(400).json({ message: "farmerId and positive totalRevenue are required." });
    }

    // Calculate shares
    const farmerShare = (farmerSharePercent / 100) * totalRevenue;
    const investorShare = (investorSharePercent / 100) * totalRevenue;

    const result = await prisma.$transaction(async (tx) => {
      // --- Farmer Wallet Credit ---
      const farmerWallet = await tx.wallet.update({
        where: { userId: farmerId },
        data: { withdrawableBalance: { increment: farmerShare } },
      });
      await tx.transaction.create({
        data: {
          userId: farmerId,
          amount: farmerShare,
          type: TransactionType.DEPOSIT,
          status: TransactionStatus.COMPLETED,
          description: `Harvest settlement: Farmer’s ${farmerSharePercent}%`,
          balanceAfter: farmerWallet.withdrawableBalance + farmerWallet.unwithdrawableBalance,
        },
      });

      // --- Investor Pool Credit ---
      const investorWallet = await tx.wallet.findFirst({
        where: { type: "INVESTOR_POOL" },
      });
      if (!investorWallet) throw new Error("Investor Pool wallet not found");

      const updatedInvestor = await tx.wallet.update({
        where: { id: investorWallet.id },
        data: { withdrawableBalance: { increment: investorShare } },
      });

      await tx.transaction.create({
        data: {
          userId: investorWallet.userId ?? "SYSTEM", // ✅ fallback for system wallet
          amount: investorShare,
          type: TransactionType.DEPOSIT,
          status: TransactionStatus.COMPLETED,
          description: `Harvest settlement: Investor’s ${investorSharePercent}%`,
          balanceAfter: updatedInvestor.withdrawableBalance + updatedInvestor.unwithdrawableBalance,
        },
      });

      return { farmerWallet, updatedInvestor };
    });

    return res.status(200).json({
      message: "Harvest settlement recorded successfully.",
      settlement: {
        farmerShare,
        investorShare,
        totalRevenue,
      },
      result,
    });
  } catch (error: any) {
    console.error("Error recording harvest settlement:", error);
    return res.status(500).json({ message: "Failed to record harvest settlement", error: error.message });
  }
};
