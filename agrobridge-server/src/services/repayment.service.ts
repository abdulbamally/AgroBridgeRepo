// src/services/repayment.service.ts
import {
  PrismaClient,
  TransactionType,
  TransactionStatus,
} from "@prisma/client";
import { addMonths } from "date-fns";

const prisma = new PrismaClient();

/**
 * Generate repayment schedule for a loan request.
 * Called when loan is APPROVED.
 *
 * Commission is deducted at disbursement (not here),
 * so this schedule only tracks repayment of the principal.
 */
export async function generateRepaymentSchedule(
  loanRequestId: string,
  principalAmount: number,
  durationMonths: number
) {
  if (durationMonths <= 0) {
    throw new Error("Duration must be greater than 0 months");
  }

  const monthlyPrincipal = principalAmount / durationMonths;

  const schedules = [];

  for (let i = 1; i <= durationMonths; i++) {
    schedules.push({
      loanRequestId,
      dueDate: addMonths(new Date(), i),
      amountDue: monthlyPrincipal, // total due this month
      principalPart: monthlyPrincipal,
      commissionPart: 0, // already deducted upfront
      paidByTransactionId: null, // will be linked once repayment is made
    });
  }

  // Save repayment schedule in DB
  return prisma.repaymentSchedule.createMany({
    data: schedules,
  });
}

/**
 * Record repayment against a schedule.
 * 1. Creates a Transaction of type REPAYMENT
 * 2. Deducts funds from withdrawable balance
 * 3. Marks the RepaymentSchedule as paid (links transaction)
 */
export async function recordRepayment(scheduleId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    // Fetch schedule
    const schedule = await tx.repaymentSchedule.findUnique({
      where: { id: scheduleId },
    });

    if (!schedule) {
      throw new Error("Repayment schedule not found");
    }

    if (schedule.paidByTransactionId) {
      throw new Error("This repayment has already been made");
    }

    // Fetch user wallet
    const wallet = await tx.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      throw new Error("Wallet not found for user");
    }

    if (wallet.withdrawableBalance < schedule.amountDue) {
      throw new Error("Insufficient withdrawable balance for repayment");
    }

    // Deduct repayment from wallet
    const updatedWallet = await tx.wallet.update({
      where: { userId },
      data: {
        withdrawableBalance: { decrement: schedule.amountDue },
      },
    });

    // Create repayment transaction
    const transaction = await tx.transaction.create({
      data: {
        userId,
        amount: schedule.amountDue,
        description: `Loan repayment for schedule ${schedule.id}`,
        balanceAfter: updatedWallet.withdrawableBalance,
        type: TransactionType.LOAN_REPAYMENT,
        status: TransactionStatus.COMPLETED,
      },
    });

    // Mark schedule as paid
    const repayment = await tx.repaymentSchedule.update({
      where: { id: scheduleId },
      data: {
        paidByTransactionId: transaction.id,
      },
      include: { paidByTransaction: true },
    });

    return {
      repayment,
      transaction,
      wallet: updatedWallet,
    };
  });
}
