
import { Response } from "express";
import prisma from "../utils/prisma";
import { CustomRequest } from "../middlewares/authenticateToken";
import { AccountType, ProcurementStatus, TransactionType, UserRole } from '@prisma/client';
import { logAudit } from "../services/audit.service";

import { LoanStatus, TransactionStatus } from "@prisma/client";
import { createTransaction } from "../services/transaction.service";
import { ensureAccount, ensureSystemAccounts } from "../services/commission.service";

/**
 * Gathers high-level financial statistics for the admin dashboard.
 */
export const getFinanceDashboardStats = async (req: CustomRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ message: "Unauthorized: Admin access required" });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalBalanceResult,
      pendingActionsCount,
      pendingTransactionsCount,
      todaysTransactionsCount,
    ] = await Promise.all([
      prisma.account.aggregate({
        _sum: { balance: true },
        where: { accountType: { not: "USER" } },
      }),
      prisma.loanRequest.count({
        where: { status: LoanStatus.PENDING },
      }),
      prisma.transaction.count({
        where: { status: TransactionStatus.PENDING },
      }),
      prisma.transaction.count({
        where: {
          status: TransactionStatus.COMPLETED,
          createdAt: { gte: today },
        },
      }),
    ]);

    const stats = {
      totalBalance: totalBalanceResult._sum.balance ?? 0,
      pendingActions: pendingActionsCount,
      pendingTransactions: pendingTransactionsCount,
      todaysTransactions: todaysTransactionsCount,
    };

    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error: any) {
    console.error("Error fetching finance dashboard stats:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch finance statistics",
      error: error.message,
    });
  }
};

export const disburseLoan = async (req: CustomRequest, res: Response) => {
  try {
    const { loanId, accountId, amount } = req.body;
    const { id: userId, role } = req.user ?? {};

    if (!userId || !role) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    if (!loanId) {
      return res.status(400).json({ success: false, message: "Loan ID is required." });
    }

    if (!accountId) {
      return res.status(400).json({ success: false, message: "System account ID is required." });
    }

    const loan = await prisma.loanRequest.findUnique({ where: { id: loanId } });
    if (!loan) {
      return res.status(404).json({ success: false, message: 'Loan not found' });
    }

    // Check loan status
    if (loan.status !== LoanStatus.APPROVED && loan.status !== LoanStatus.APPROVED_PENDING_DISBURSEMENT) {
      return res.status(400).json({
        success: false,
        message: `Loan is not ready for disbursement. Current status: ${loan.status}`,
      });
    }

    // Use provided amount or approved amount
    const disbursementAmount = amount || loan.approvedAmount || loan.requestedAmount;
    if (disbursementAmount <= 0) {
      return res.status(400).json({ success: false, message: "Disbursement amount must be greater than zero." });
    }

    const result = await disburseLoanFunds({
      loanId: loan.id,
      farmerId: loan.farmerId,
      accountId,
      amount: disbursementAmount,
    });

    await logAudit({
      userId,
      role,
      action: "DISBURSE_LOAN",
      details: {
        loanId: loan.id,
        accountId,
        amount: disbursementAmount,
        farmerId: loan.farmerId,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Loan disbursed successfully",
      data: result,
    });
  } catch (error: any) {
    console.error("Error disbursing loan:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to disburse loan.",
      error: error?.message,
    });
  }
};

async function disburseLoanFunds(params: {
  loanId: string;
  farmerId: string;
  accountId: string;
  amount: number;
}) {
  const { loanId, farmerId, accountId, amount } = params;

  return prisma.$transaction(async (tx) => {
    const loan = await tx.loanRequest.findUnique({ where: { id: loanId } });
    if (!loan) throw new Error("Loan not found");

    if (loan.status !== LoanStatus.APPROVED && loan.status !== LoanStatus.APPROVED_PENDING_DISBURSEMENT) {
      throw new Error("Loan must be APPROVED or APPROVED_PENDING_DISBURSEMENT before disbursement");
    }

    if (amount <= 0) throw new Error("Disbursement amount must be > 0");

    // Get the source account
    const sourceAccount = await tx.account.findUnique({ where: { id: accountId } });
    if (!sourceAccount) {
      throw new Error("Source account not found");
    }

    // Check account balance
    const accountBalance = Number(sourceAccount.balance);
    if (accountBalance < amount) {
      throw new Error(`${sourceAccount.accountType} account has insufficient balance for disbursement.`);
    }

    // Get system accounts for commission distribution
    const {
      companyUser,
      takafulUser,
      companyAccount,
      takafulAccount,
    } = await ensureSystemAccounts();

    // Deduct from source account
    const sourceAccountAfter = await tx.account.update({
      where: { id: accountId },
      data: { balance: { decrement: amount } },
    });

    // For system accounts, use SYSTEM user ID
    // System accounts don't have direct user relations, they're managed by the system
    const accountUserId = "SYSTEM";

    await createTransaction({
      tx,
      userId: accountUserId,
      amount: -amount,
      description: `Loan disbursement for loan ${loanId} from ${sourceAccount.accountType}`,
      type: TransactionType.LOAN_DISBURSEMENT,
      balanceAfter: Number(sourceAccountAfter.balance),
      loanRequestId: loanId,
      fromAccountId: accountId,
    });

    // Commission split
    const companyCut = +(amount * 0.08).toFixed(2);
    const takafulCut = +(amount * 0.02).toFixed(2);
    const commission = companyCut + takafulCut;
    const netToFarmer = amount - commission;

    // Company cut
    if (companyCut > 0) {
      const companyAfter = await tx.account.update({
        where: { id: companyAccount.id },
        data: { balance: { increment: companyCut } },
      });
      await createTransaction({
        tx,
        userId: companyUser.id,
        amount: companyCut,
        description: `Platform commission on loan ${loanId}`,
        type: TransactionType.DEPOSIT,
        balanceAfter: companyAfter.balance,
        loanRequestId: loanId,
        toAccountId: companyAccount.id,
      });
    }

    // Takaful cut
    if (takafulCut > 0) {
      const takafulAfter = await tx.account.update({
        where: { id: takafulAccount.id },
        data: { balance: { increment: takafulCut } },
      });
      await createTransaction({
        tx,
        userId: takafulUser.id,
        amount: takafulCut,
        description: `Takaful contribution on loan ${loanId}`,
        type: TransactionType.DEPOSIT,
        balanceAfter: takafulAfter.balance,
        loanRequestId: loanId,
        toAccountId: takafulAccount.id,
      });
    }

    // Farmer credit (10% withdrawable, 90% unwithdrawable)
    const farmerAccount = await ensureAccount(tx, farmerId, AccountType.USER);
    const withdrawablePart = +(netToFarmer * 0.1).toFixed(2);
    const unwithdrawablePart = +(netToFarmer - withdrawablePart).toFixed(2);

    const farmerAfter = await tx.wallet.update({
      where: { id: farmerAccount.id },
      data: {
        Balance: { increment: withdrawablePart },
      },
    });

    await createTransaction({
      tx,
      userId: farmerId,
      amount: netToFarmer,
      description: `Loan credited (10% withdrawable, 90% unwithdrawable) for loan ${loanId}`,
      type: TransactionType.LOAN_DISBURSEMENT,
      balanceAfter:
        (farmerAfter.Balance ?? 0),
      loanRequestId: loanId,
      toAccountId: farmerAccount.id,
    });

    // Update loan status
    await tx.loanRequest.update({
      where: { id: loanId },
      data: { status: LoanStatus.DISBURSED },
    });

    return {
      commission,
      companyCut,
      takafulCut,
      netToFarmer,
      farmerSplit: {
        withdrawable: withdrawablePart,
        unwithdrawable: unwithdrawablePart,
      },
    };
  });
}

/**
 * Get approved loans pending disbursement
 */
export const getApprovedLoansPendingDisbursement = async (req: CustomRequest, res: Response) => {
  try {
    const { id: userId, role } = req.user ?? {};

    if (!userId || !role) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    const loans = await prisma.loanRequest.findMany({
      where: {
        status: {
          in: [LoanStatus.APPROVED, LoanStatus.APPROVED_PENDING_DISBURSEMENT],
        },
      },
      include: {
        farmer: {
          select: {
            id: true,
            firstName: true,
            surName: true,
            email: true,
            phoneNumber: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const formattedLoans = loans.map((loan) => ({
      id: loan.id,
      farmerId: loan.farmerId,
      farmerName: `${loan.farmer.firstName} ${loan.farmer.surName}`,
      farmerEmail: loan.farmer.email,
      requestedAmount: Number(loan.requestedAmount),
      approvedAmount: Number(loan.approvedAmount || loan.requestedAmount),
      loanPurpose: loan.loanPurpose,
      status: loan.status,
      createdAt: loan.createdAt.toISOString(),
      approvedDate: loan.approvedDate?.toISOString(),
    }));

    return res.status(200).json({
      success: true,
      data: formattedLoans,
      count: formattedLoans.length,
    });
  } catch (error: any) {
    console.error("Error fetching approved loans:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch approved loans",
      error: error?.message,
    });
  }
};

/**
 * Batch disbursement - process multiple loans at once
 */
export const batchDisburseLoans = async (req: CustomRequest, res: Response) => {
  try {
    const { batchName, accountId, loanIds, scheduledDate } = req.body;
    const { id: userId, role } = req.user ?? {};

    if (!userId || !role) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    if (!batchName || !accountId || !loanIds || !Array.isArray(loanIds) || loanIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Batch name, account ID, and loan IDs array are required.",
      });
    }

    // If scheduled for later, store the batch info (for now, we'll process immediately)
    // In a production system, you'd want to store this in a BatchDisbursement table
    if (scheduledDate) {
      const scheduledDateTime = new Date(scheduledDate);
      if (scheduledDateTime <= new Date()) {
        return res.status(400).json({
          success: false,
          message: "Scheduled date must be in the future.",
        });
      }
      // TODO: Store batch disbursement for scheduled execution
      // For now, return success but don't process
      return res.status(200).json({
        success: true,
        message: `Batch disbursement "${batchName}" scheduled for ${scheduledDateTime.toISOString()}`,
        batchName,
        accountId,
        loanIds,
        scheduledDate: scheduledDateTime.toISOString(),
        recipientCount: loanIds.length,
      });
    }

    // Process immediately
    const results = [];
    const errors = [];

    for (const loanId of loanIds) {
      try {
        const loan = await prisma.loanRequest.findUnique({
          where: { id: loanId },
        });

        if (!loan) {
          errors.push({ loanId, error: "Loan not found" });
          continue;
        }

        if (loan.status !== LoanStatus.APPROVED && loan.status !== LoanStatus.APPROVED_PENDING_DISBURSEMENT) {
          errors.push({
            loanId,
            error: `Loan status is ${loan.status}, cannot disburse`,
          });
          continue;
        }

        const disbursementAmount = loan.approvedAmount || loan.requestedAmount;
        const result = await disburseLoanFunds({
          loanId: loan.id,
          farmerId: loan.farmerId,
          accountId,
          amount: Number(disbursementAmount),
        });

        results.push({
          loanId,
          success: true,
          amount: disbursementAmount,
          ...result,
        });
      } catch (error: any) {
        errors.push({
          loanId,
          error: error.message,
        });
      }
    }

    await logAudit({
      userId,
      role,
      action: "BATCH_DISBURSE_LOANS",
      details: {
        batchName,
        accountId,
        totalLoans: loanIds.length,
        successful: results.length,
        failed: errors.length,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Batch disbursement "${batchName}" processed`,
      batchName,
      accountId,
      recipientCount: loanIds.length,
      results,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error: any) {
    console.error("Error processing batch disbursement:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to process batch disbursement",
      error: error?.message,
    });
  }
};

export async function rejectDisburseLoan(req: CustomRequest, res: Response) {
  try {
    const { id } = req.body;
    const { id: userId, role } = req.user ?? {};

    if (!id) {
      return res.status(400).json({ message: "Loan ID is required" });
    }

    if (!userId || !role) {
      return res.status(401).json({ message: "Unauthorized." });
    }


    // Fetch the loan
    const loan = await prisma.loanRequest.findUnique({
      where: { id },
    });

    if (!loan) {
      return res.status(404).json({ message: "Loan not found" });
    }

    // Check if loan is in APPROVED status
    if (loan.status !== LoanStatus.APPROVED) {
      return res.status(400).json({
        message: `Loan cannot be rejected. Current status: ${loan.status}. Only APPROVED loans can be rejected.`,
      });
    }

    // Mark loan as CANCELLED (rejected)
    const rejectedLoan = await prisma.loanRequest.update({
      where: { id },
      data: { status: LoanStatus.CANCELLED },
    });

    // Log audit for rejection
    await logAudit({
      userId,
      role,
      action: "REJECT_LOAN_DISBURSEMENT",
      details: {
        loanId: id,
        farmerId: loan.farmerId,
        amount: loan.approvedAmount,
        rejectionTime: new Date().toISOString(),
      },
    });

    return res.status(200).json({
      success: true,
    });
  } catch (error: any) {
    console.error("Error rejecting loan disbursement:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to reject loan disbursement",
      error: error?.message,
    });
  }
}

export const approveProcurement = async (req: CustomRequest, res: Response) => {
  try {
    // Role check
    if (req.user?.role !== UserRole.ADMIN && req.user?.role !== UserRole.ORGANIZATION) {
      return res
        .status(403)
        .json({ message: "Forbidden: Only management can spend from farmer funds." });
    }

    const { procId } = req.body;

    if (!procId) {
      return res
        .status(400)
        .json({ message: "farmerId, ProcId and amount are required" });
    }

    // Call service with correct arguments
    const result = await executeProcRequest(
      procId
    );

    return res.status(200).json({
      result,
    });
  } catch (error: any) {
    console.error("Error in procurement spend:", error);
    return res.status(500).json({
      message: "Failed to execute procurement spend",
      error: error.message,
    });
  }
};

export const rejectProcurement = async (req: CustomRequest, res: Response) => {
  try {
    const { procId } = req.body
    if (!procId) return res
      .status(400)
      .json({ message: "farmerId, ProcId and amount are required" });

    const procRequest = await prisma.procurementRequest.findUnique({
      where: { id: procId },
    });

    if (!procRequest) {
      throw new Error("Procurement request not found");
    }

    // Check if procurement can be rejected (must be PENDING)
    if (procRequest.status !== ProcurementStatus.PENDING) {
      throw new Error(
        `Cannot reject procurement with status: ${procRequest.status}. Only PENDING procurements can be rejected.`
      );
    }

    // Update procurement status to CANCELLED
    const rejectedProc = await prisma.procurementRequest.update({
      where: { id: procId },
      data: { status: ProcurementStatus.CANCELLED },
    });

    return res.status(200).json({
      success: true,
    });
  } catch (error) {
    throw error;
  }
};

export const executeProcRequest = async (procId: string) => {
  if (!procId) throw new Error("Invalid procurement request ID");

  return prisma.$transaction(async (tx) => {
    // Fetch procurement request with farmer and items (includes supplier info)
    const procRequest = await tx.procurementRequest.findUnique({
      where: { id: procId },
      include: {
        farmer: true,
        items: {
          include: {
            supplier: true,
          },
        },
      },
    });

    if (!procRequest) {
      throw new Error("Procurement request not found");
    }

    // Check if procurement status is PENDING or APPROVED
    if (
      procRequest.status !== ProcurementStatus.PENDING &&
      procRequest.status !== ProcurementStatus.APPROVED
    ) {
      throw new Error(
        `Cannot execute procurement with status: ${procRequest.status}. Must be PENDING or APPROVED.`
      );
    }

    const farmerId = procRequest.farmerId;
    const totalAmount = procRequest.totalAmount;

    // Fetch farmer wallet
    const farmerWallet = await tx.wallet.findUnique({
      where: { userId: farmerId },
    });

    if (!farmerWallet) {
      throw new Error(`Wallet for farmer ${farmerId} not found`);
    }

    if (farmerWallet.Balance < totalAmount) {
      throw new Error("Insufficient balance in farmer's wallet");
    }

    // Deduct from farmer wallet
    const updatedFarmerWallet = await tx.wallet.update({
      where: { userId: farmerId },
      data: { Balance: { decrement: totalAmount } },
    });

    // Get supplier from first item (assumes single supplier per procurement for now)
    // If multiple suppliers, you may need to adjust this logic
    const supplier = procRequest.items[0]?.supplier;
    let updatedSupplierWallet = null;

    if (supplier) {
      const supplierId = supplier.id;

      // Credit supplier wallet
      updatedSupplierWallet = await tx.wallet.upsert({
        where: { userId: supplierId },
        update: { Balance: { increment: totalAmount } },
        create: {
          userId: supplierId,
          Balance: totalAmount,
          type: "USER",
        },
      });
    }

    // Create farmer's transaction (debit)
    await createTransaction({
      tx,
      userId: farmerId,
      amount: -totalAmount, // negative because it's a debit
      type: TransactionType.PROCUREMENT_PAYMENT,
      status: TransactionStatus.COMPLETED,
      description: `Procurement payment for request ${procId}`,
      balanceAfter: updatedFarmerWallet.Balance,
      procurementId: procId,
    });

    // Create supplier's transaction (credit) if supplier exists
    if (supplier && updatedSupplierWallet) {
      await createTransaction({
        tx,
        userId: supplier.id,
        amount: totalAmount, // positive because supplier is credited
        type: TransactionType.PROCUREMENT_PAYMENT,
        status: TransactionStatus.COMPLETED,
        description: `Received procurement payment from farmer ${procRequest.farmer.firstName} ${procRequest.farmer.surName}`,
        balanceAfter: updatedSupplierWallet.Balance,
        procurementId: procId,
      });
    }

    // Update procurement status to PROCUREMENT_IN_PROGRESS
    await tx.procurementRequest.update({
      where: { id: procId },
      data: { status: ProcurementStatus.PROCUREMENT_IN_PROGRESS },
    });

    return {
      success: true,

    };
  });
};

export async function createCompanyAccount(req: CustomRequest, res: Response) {
  try {
    const { accountType, accountNumber, balance = 0, description } = req.body;
    const { id: userId, role } = req.user ?? {};

    // Validate required fields
    if (!accountType || !accountNumber) {
      return res.status(400).json({
        message: "Account type and account number are required",
      });
    }

    // Check authorization - only admins can create accounts
    if (!userId || (role !== UserRole.ADMIN && role !== UserRole.ADMIN_LEVEL_1)) {
      return res.status(403).json({
        message: "Only admins can create company accounts",
      });
    }

    // Check if account number already exists
    const existingAccount = await prisma.account.findFirst({
      where: { accountNumber },
    });

    if (existingAccount) {
      return res.status(400).json({
        message: "Account number already exists",
      });
    }

    // Create the account
    const newAccount = await prisma.account.create({
      data: {
        accountType,
        accountNumber,
        balance: parseFloat(balance.toString()) || 0,
      },
    });

    // Log audit
    await logAudit({
      userId,
      role,
      action: "CREATE_COMPANY_ACCOUNT",
      details: {
        accountId: newAccount.id,
        accountType,
        accountNumber,
        initialBalance: balance,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Company account created successfully",
      account: newAccount,
    });
  } catch (error: any) {
    console.error("Error creating company account:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create company account",
      error: error?.message,
    });
  }
}
