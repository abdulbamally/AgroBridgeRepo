// src/controllers/wallet/user.controller.ts
// -------------------------------------------------------------
// Handles user/farmer wallet operations
// Includes auto-creation, fetch wallet, and fund transfer (Level 1 admin only)
// -------------------------------------------------------------

import { Response } from "express";
import { WalletType, TransactionType, TransactionStatus } from "@prisma/client";
import prisma from "../../utils/prisma";
import { CustomRequest } from "../../middlewares/authenticateToken";
import { logAudit } from "../../services/audit.service";
import { logTransaction } from "./utils";
import bcrypt from "bcryptjs";
import { createTransaction } from "../../services/transaction.service";

/* ===========================================================
   Fetch user's wallet (auto-create if missing)
   =========================================================== */
export const getWallet = async (req: CustomRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: "User not authenticated" });

    if (req.user?.role !== "FARMER") {

    }

    let wallet = await prisma.wallet.findUnique({
      where: { userId },
      select: {
        id: true,
        type: true,
        Balance: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!wallet) {
      wallet = await prisma.wallet.create({
        data: {
          userId,
          type: WalletType.USER,
          Balance: 0,
        },
        select: {
          id: true,
          type: true,
          Balance: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      await logAudit({
        userId,
        role: req.user?.role!,
        action: "CREATE_WALLET",
        details: { walletId: wallet.id },
      });

      return res.json({
        message: "Wallet created and fetched successfully",
        wallet,
      });
    }

    return res.json({
      message: "Wallet fetched successfully",
      wallet,
    });
  } catch (error: any) {
    console.error("Error fetching wallet:", error);
    return res.status(500).json({ message: "Failed to fetch wallet", error: error.message });
  }
};

export const verifyWallet = async (req: CustomRequest, res: Response) => {
  try {
    const { walletId } = req.query;

    if (!walletId || typeof walletId !== 'string') {
      return res.status(400).json({ message: "Wallet ID is required" });
    }

    const wallet = await prisma.wallet.findUnique({
      where: { id: walletId },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            surName: true,
            email: true
          }
        }
      }
    });

    if (!wallet || !wallet.user) {
      return res.status(404).json({ message: "Wallet not found" });
    }

    return res.json({
      message: "Wallet verified successfully",
      userDetails: {
        firstName: wallet.user.firstName,
        surName: wallet.user.surName,
        fullName: `${wallet.user.firstName} ${wallet.user.surName}`
      }
    });
  } catch (error: any) {
    console.error("Error verifying wallet:", error);
    return res.status(500).json({ message: "Failed to verify wallet", error: error.message });
  }
}
/* ===========================================================
   Admin transfers funds from unwithdrawable → withdrawable
   Only for FARMER wallets, only ADMIN_LEVEL_1
   =========================================================== */
export const transferFundsToWithdrawable = async (req: CustomRequest, res: Response) => {
  try {
    if (req.user?.role !== "ADMIN_LEVEL_1") {
      return res.status(403).json({ message: "Forbidden. Only Admin Level 1 can transfer funds." });
    }

    const { farmerId, amount } = req.body;
    if (!farmerId || !amount || amount <= 0) {
      return res.status(400).json({ message: "Farmer ID and valid amount are required" });
    }

    const farmer = await prisma.user.findUnique({
      where: { id: farmerId },
      select: { id: true, role: true },
    });

    if (!farmer) return res.status(404).json({ message: "Farmer not found" });
    if (farmer.role !== "FARMER") return res.status(400).json({ message: "This transfer is only allowed for farmers." });

    const wallet = await prisma.wallet.findUnique({ where: { userId: farmer.id } });
    if (!wallet) return res.status(404).json({ message: "Wallet not found" });

    if (wallet.unwithdrawableBalance < amount) {
      return res.status(400).json({ message: "Insufficient unwithdrawable balance" });
    }

    const updated = await prisma.wallet.update({
      where: { userId: farmer.id },
      data: {
        unwithdrawableBalance: { decrement: amount },
        withdrawableBalance: { increment: amount },
      },
    });

    const totalBalance = updated.withdrawableBalance + updated.unwithdrawableBalance;
    await logTransaction(
      farmer.id,
      amount,
      "Admin transferred from unwithdrawable to withdrawable",
      totalBalance
    );

    await logAudit({
      userId: req.user.id,
      role: req.user.role,
      action: "TRANSFER_FUNDS_TO_WITHDRAWABLE",
      details: { farmerId, amount, walletId: updated.id },
    });

    return res.json({ message: "Transfer successful", wallet: updated });
  } catch (error: any) {
    console.error("Error transferring funds:", error);
    return res.status(500).json({ message: "Failed to transfer funds", error: error.message });
  }
};

/* ===========================================================
   Credit wallet on loan approval (90% unwithdrawable, 10% withdrawable)
   =========================================================== */
export const creditWalletOnLoanApproval = async (userId: string, amount: number) => {
  if (!userId || amount <= 0) throw new Error("Invalid wallet credit request");

  const withdrawable = amount * 0.1;
  const unwithdrawable = amount - withdrawable;

  const wallet = await prisma.wallet.upsert({
    where: { userId },
    update: {
      withdrawableBalance: { increment: withdrawable },
      unwithdrawableBalance: { increment: unwithdrawable },
    },
    create: {
      userId,
      type: WalletType.USER,
      withdrawableBalance: withdrawable,
      unwithdrawableBalance: unwithdrawable,
    },
  });

  await logTransaction(
    userId,
    amount,
    "Loan disbursement credited (90% unwithdrawable, 10% withdrawable)",
    wallet.withdrawableBalance + wallet.unwithdrawableBalance
  );

  await logAudit({
    userId,
    role: "SYSTEM",
    action: "CREDIT_WALLET_ON_LOAN_APPROVAL",
    details: { creditedAmount: amount, walletId: wallet.id },
  });

  return wallet;
};

/* ===========================================================
   Send Money - Transfer funds to another user's wallet
   Requires transaction PIN verification
   =========================================================== */
export const sendMoney = async (req: CustomRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: "User not authenticated" });

    const { recipientWalletId, amount, transactionPin } = req.body;

    // Validation
    if (!recipientWalletId || !amount || !transactionPin) {
      return res.status(400).json({ message: "Recipient wallet ID, amount, and transaction PIN are required" });
    }

    if (typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({ message: "Amount must be a positive number" });
    }

    if (typeof transactionPin !== 'string' || transactionPin.length !== 4 || !/^\d{4}$/.test(transactionPin)) {
      return res.status(400).json({ message: "Transaction PIN must be a 4-digit number" });
    }

    // Verify transaction PIN
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, transactionPin: true }
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!user.transactionPin) {
      return res.status(400).json({ message: "Transaction PIN not set. Please set your transaction PIN first." });
    }

    const isPinValid = await bcrypt.compare(transactionPin, user.transactionPin);
    if (!isPinValid) {
      return res.status(401).json({ message: "Invalid transaction PIN" });
    }

    // Get sender's wallet
    const senderWallet = await prisma.wallet.findUnique({
      where: { userId }
    });

    if (!senderWallet) {
      return res.status(404).json({ message: "Sender wallet not found" });
    }

    // Check balance
    if (senderWallet.Balance < amount) {
      return res.status(400).json({ message: "Insufficient balance" });
    }

    // Get recipient's wallet
    const recipientWallet = await prisma.wallet.findUnique({
      where: { id: recipientWalletId },
      include: {
        user: {
          select: { id: true, firstName: true, surName: true }
        }
      }
    });

    if (!recipientWallet || !recipientWallet.user) {
      return res.status(404).json({ message: "Recipient wallet not found" });
    }

    if (recipientWallet.user.id === userId) {
      return res.status(400).json({ message: "Cannot send money to your own wallet" });
    }

    // Perform transfer
    const result = await prisma.$transaction(async (tx) => {
      // Deduct from sender
      const updatedSenderWallet = await tx.wallet.update({
        where: { id: senderWallet.id },
        data: { Balance: { decrement: amount } }
      });

      // Add to recipient
      const updatedRecipientWallet = await tx.wallet.update({
        where: { id: recipientWalletId },
        data: { Balance: { increment: amount } }
      });

      // Create transaction records
      const senderTransaction = await createTransaction({
        tx,
        userId,
        amount,
        type: TransactionType.TRANSFER,
        status: TransactionStatus.COMPLETED,
        description: `Transfer to ${recipientWallet.user.firstName} ${recipientWallet.user.surName}`,
        fromAccountId: senderWallet.id,
        toAccountId: recipientWalletId,
        balanceAfter: updatedSenderWallet.Balance
      });

      const recipientTransaction = await createTransaction({
        tx,
        userId: recipientWallet.user.id,
        amount,
        type: TransactionType.DEPOSIT,
        status: TransactionStatus.COMPLETED,
        description: `Transfer from ${req.user?.firstName || 'User'}`,
        fromAccountId: senderWallet.id,
        toAccountId: recipientWalletId,
        balanceAfter: updatedRecipientWallet.Balance
      });

      return {
        senderWallet: updatedSenderWallet,
        recipientWallet: updatedRecipientWallet,
        senderTransaction,
        recipientTransaction
      };
    });

    await logAudit({
      userId,
      role: req.user?.role!,
      action: "SEND_MONEY",
      details: { recipientWalletId, amount, transactionId: result.senderTransaction.id }
    });

    return res.json({
      message: "Money sent successfully",
      transaction: result.senderTransaction,
      newBalance: result.senderWallet.Balance
    });
  } catch (error: any) {
    console.error("Error sending money:", error);
    return res.status(500).json({ message: "Failed to send money", error: error.message });
  }
};

/* ===========================================================
   Fund Wallet from External Source
   Supports bank transfer, credit card, and other payment methods
   =========================================================== */
export const fundWalletExternal = async (req: CustomRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: "User not authenticated" });

    const { amount, paymentMethod, paymentReference } = req.body;

    // Validation
    if (!amount || !paymentMethod) {
      return res.status(400).json({ message: "Amount and payment method are required" });
    }

    if (typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({ message: "Amount must be a positive number" });
    }

    const validPaymentMethods = ['BANK_TRANSFER', 'CREDIT_CARD', 'DEBIT_CARD', 'ONLINE_PAYMENT'];
    if (!validPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({ message: `Invalid payment method. Must be one of: ${validPaymentMethods.join(', ')}` });
    }

    // Get or create wallet
    let wallet = await prisma.wallet.findUnique({
      where: { userId },
      select: { id: true, Balance: true }
    });

    if (!wallet) {
      wallet = await prisma.wallet.create({
        data: {
          userId,
          type: WalletType.USER,
          Balance: 0
        },
        select: { id: true, Balance: true }
      });
    }

    // In a real implementation, you would:
    // 1. Verify payment with payment gateway (e.g., Paystack, Flutterwave)
    // 2. Confirm payment reference is valid
    // 3. Only then credit the wallet

    // For now, we'll simulate successful payment and credit the wallet
    const result = await prisma.$transaction(async (tx) => {
      const updatedWallet = await tx.wallet.update({
        where: { id: wallet!.id },
        data: { Balance: { increment: amount } }
      });

      const transaction = await createTransaction({
        tx,
        userId,
        amount,
        type: TransactionType.DEPOSIT,
        status: TransactionStatus.COMPLETED,
        description: `Wallet funding via ${paymentMethod}${paymentReference ? ` - Ref: ${paymentReference}` : ''}`,
        fromAccountId: 'EXTERNAL',
        toAccountId: wallet!.id,
        balanceAfter: updatedWallet.Balance
      });

      return { wallet: updatedWallet, transaction };
    });

    await logAudit({
      userId,
      role: req.user?.role!,
      action: "FUND_WALLET_EXTERNAL",
      details: { amount, paymentMethod, paymentReference, transactionId: result.transaction.id }
    });

    return res.json({
      message: "Wallet funded successfully",
      wallet: result.wallet,
      transaction: result.transaction
    });
  } catch (error: any) {
    console.error("Error funding wallet:", error);
    return res.status(500).json({ message: "Failed to fund wallet", error: error.message });
  }
};
