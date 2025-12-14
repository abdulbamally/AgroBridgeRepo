// src/controllers/wallet/admin.controller.ts
// -------------------------------------------------------------
// Handles admin wallet operations: credit, debit, fetch all wallets, distribute profits
// Includes role-based restrictions (ADMIN, ADMIN_LEVEL_1)
// -------------------------------------------------------------

import { Response } from "express";
import prisma from "../../utils/prisma";
import { CustomRequest } from "../../middlewares/authenticateToken";
import { TransactionType, TransactionStatus, WalletType, UserRole, AccountType } from "@prisma/client";
import { logAudit } from "../../services/audit.service";
import { logTransaction } from "./utils";

/* ===========================================================
   Admin manually credits a wallet
   =========================================================== */
export const adminCreditWallet = async (req: CustomRequest, res: Response) => {
  try {
    if (!req.user?.role?.startsWith("ADMIN")) return res.status(403).json({ message: "Forbidden. Admin only." });

    const { userId, amount } = req.body;
    if (!userId || !amount || amount <= 0) return res.status(400).json({ message: "Invalid request data" });

    const wallet = await prisma.wallet.upsert({
      where: { userId },
      update: { Balance: { increment: amount } },
      create: { userId, Balance: amount, type: WalletType.USER },
    });

    await logTransaction(
      userId,
      amount,
      "Admin credited wallet",
      wallet.Balance
    );

    await logAudit({
      userId: req.user.id,
      role: req.user.role,
      action: "ADMIN_CREDIT_WALLET",
      details: { targetUserId: userId, amount, walletId: wallet.id },
    });

    return res.json({ message: "Wallet credited successfully", wallet });
  } catch (error: any) {
    console.error("Error crediting wallet:", error);
    return res.status(500).json({ message: "Failed to credit wallet", error: error.message });
  }
};

/* ===========================================================
   Admin manually debits a wallet
   =========================================================== */
export const adminDebitWallet = async (req: CustomRequest, res: Response) => {
  try {
    if (!req.user?.role?.startsWith("ADMIN")) return res.status(403).json({ message: "Forbidden. Admin only." });

    const { userId, amount } = req.body;
    if (!userId || !amount || amount <= 0) return res.status(400).json({ message: "Invalid request data" });

    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) return res.status(404).json({ message: "Wallet not found" });
    if (wallet.Balance < amount) return res.status(400).json({ message: "Insufficient balance" });

    const updated = await prisma.wallet.update({
      where: { userId },
      data: { Balance: { decrement: amount } },
    });

    await logTransaction(
      userId,
      -amount,
      "Admin debited wallet",
      updated.Balance 
    );

    await logAudit({
      userId: req.user.id,
      role: req.user.role,
      action: "ADMIN_DEBIT_WALLET",
      details: { targetUserId: userId, amount, walletId: updated.id },
    });

    return res.json({ message: "Wallet debited successfully", wallet: updated });
  } catch (error: any) {
    console.error("Error debiting wallet:", error);
    return res.status(500).json({ message: "Failed to debit wallet", error: error.message });
  }
};

/* ===========================================================
   Fetch all wallets (admin only)
   =========================================================== */
export const getAllWallets = async (req: CustomRequest, res: Response) => {
  try {

    const wallets = await prisma.wallet.findMany({
      include: { user: { select: { id: true, firstName: true, role: true, email: true } } },
    });

    return res.json(wallets);
  } catch (error: any) {
    console.error("Error fetching wallets:", error);
    return res.status(500).json({ message: "Failed to fetch wallets", error: error.message });
  }
};

export const getStats = async (req: CustomRequest, res: Response) => {
try {
    // Get order counts by status
    const [totalWallets, totalBalance, farmerWallets, avgBalance] = await Promise.all([
      prisma.wallet.count(),
      prisma.wallet.aggregate({
        _sum: { Balance: true }
      }),
      prisma.wallet.count({
        where: { 
          user: {role: UserRole.FARMER}
        }
      }),
      prisma.wallet.aggregate({
        _avg: {Balance:true}
        }
      ),
    ]);

    // Get detailed loan information
   

    return res.status(200).json({
      
        totalWallets,
        totalBalance,
        farmerWallets,
        avgBalance
      
      
    });
  } catch (error: any) {
    console.error('Error fetching loan stats:', error);
    return res.status(500).json({ message: 'Failed to fetch loan statistics', error: error.message });
  }

}

/* ===========================================================
   Get system pool wallets (Investor, Company, Escrow, Takaful, Cooperative)
   =========================================================== */
export const getSystemAccounts = async (req: CustomRequest, res: Response) => {
  try {
    const wallets = await prisma.account.findMany({
      where: {
        accountType: {
          in: [
            AccountType.INVESTOR_POOL,
            AccountType.COMPANY_POOL,
            AccountType.ESCROW_POOL,
            AccountType.TAKAFUL_POOL,
            AccountType.COOPERATIVE_POOL,
          ],
        },
      },
    });

    return res.json(wallets);
  } catch (error: any) {
    console.error("Error fetching system wallets:", error);
    return res.status(500).json({ message: "Failed to fetch system wallets", error: error.message });
  }
};
