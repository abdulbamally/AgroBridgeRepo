// src/controllers/wallet/utils.ts
// -------------------------------------------------------------
// Shared wallet utility functions
// -------------------------------------------------------------

import prisma from "../../utils/prisma";
import { TransactionType, TransactionStatus } from "@prisma/client";

/**
 * 🔹 Logs a transaction for a user wallet
 * @param userId - ID of the wallet owner
 * @param amount - Transaction amount (positive for deposit, negative for withdrawal)
 * @param description - Description of the transaction
 * @param balanceAfter - Wallet balance after the transaction
 */
export const logTransaction = async (
  userId: string,
  amount: number,
  description: string,
  balanceAfter: number
) => {
  try {
    await prisma.transaction.create({
      data: {
        userId,
        amount,
        description,
        balanceAfter,
        type: amount > 0 ? TransactionType.DEPOSIT : TransactionType.WITHDRAWAL,
        status: TransactionStatus.COMPLETED,
      },
    });
  } catch (error) {
    console.error("Failed to log transaction:", error);
  }
};
