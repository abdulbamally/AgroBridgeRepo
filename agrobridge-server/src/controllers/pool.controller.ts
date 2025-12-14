// src/controllers/pool.controller.ts
import { Response } from "express";
import prisma from "../utils/prisma";
import { CustomRequest } from "../middlewares/authenticateToken";
import { TransactionType, TransactionStatus, UserRole, WalletType } from "@prisma/client";
import { ensureSystemWallets } from "../services/commission.service";

/**
 * 🔹 Generic helper for funding ANY system pool
 * - Only ADMINs can fund
 * - Auto-creates wallets if missing (via ensureSystemWallets)
 * - Updates balance + logs transaction
 */
const fundAnyPool = async (
  req: CustomRequest,
  res: Response,
  poolType: WalletType,
  poolLabel: string
) => {
  try {
    // ✅ 1. Ensure only ADMIN can perform this
    if (req.user?.role !== UserRole.ADMIN) {
      return res.status(403).json({ message: "Forbidden: Only admins can fund pools." });
    }

    // ✅ 2. Validate amount
    const { amount } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: "Amount must be > 0." });
    }

    // ✅ 3. Get or create all system wallets
    const {
      investorWallet,
      companyWallet,
      ngoWallet,
      escrowWallet,
      insuranceWallet,
    } = await ensureSystemWallets();

    let targetWallet;

    // ✅ 4. Pick the correct wallet
    switch (poolType) {
      case WalletType.INVESTOR_POOL:
        targetWallet = investorWallet;
        break;
      case WalletType.COMPANY_POOL:
        targetWallet = companyWallet;
        break;
      case WalletType.NGO_POOL:
        targetWallet = ngoWallet;
        break;
      case WalletType.ESCROW_POOL:
        targetWallet = escrowWallet;
        break;
      case WalletType.INSURANCE_POOL:
        targetWallet = insuranceWallet;
        break;
      default:
        return res.status(400).json({ message: "Unsupported pool type" });
    }

    // ✅ 5. Update wallet + log transaction
    const result = await prisma.$transaction(async (tx) => {
      const updatedWallet = await tx.wallet.update({
        where: { id: targetWallet.id },
        data: { withdrawableBalance: { increment: amount } },
      });

      const txRecord = await tx.transaction.create({
        data: {
          userId: targetWallet.userId ?? "SYSTEM", // pools may not have a "user"
          amount,
          type: TransactionType.DEPOSIT,
          status: TransactionStatus.COMPLETED,
          description: `Admin funded ${poolLabel} (+₦${amount})`,
          balanceAfter: updatedWallet.withdrawableBalance + updatedWallet.unwithdrawableBalance,
        },
      });

      return { updatedWallet, txRecord };
    });

    // ✅ 6. Success response
    return res.status(200).json({
      message: `${poolLabel} funded successfully`,
      wallet: result.updatedWallet,
      transaction: result.txRecord,
    });
  } catch (error: any) {
    console.error(`❌ Error funding ${poolLabel}:`, error);
    return res.status(500).json({
      message: `Failed to fund ${poolLabel}`,
      error: error.message,
    });
  }
};

/**
 * 🔹 Controller wrappers (clean endpoints)
 */
export const fundInvestorPool = (req: CustomRequest, res: Response) =>
  fundAnyPool(req, res, WalletType.INVESTOR_POOL, "Investor Pool");

export const fundCompanyPool = (req: CustomRequest, res: Response) =>
  fundAnyPool(req, res, WalletType.COMPANY_POOL, "Company Pool");

export const fundNgoPool = (req: CustomRequest, res: Response) =>
  fundAnyPool(req, res, WalletType.NGO_POOL, "NGO Pool");

export const fundEscrowPool = (req: CustomRequest, res: Response) =>
  fundAnyPool(req, res, WalletType.ESCROW_POOL, "Escrow Pool");

export const fundInsurancePool = (req: CustomRequest, res: Response) =>
  fundAnyPool(req, res, WalletType.INSURANCE_POOL, "Insurance Pool");
