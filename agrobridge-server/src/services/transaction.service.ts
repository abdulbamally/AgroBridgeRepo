import {
  Prisma,
  PrismaClient,
  TransactionStatus,
  TransactionType,
  User,
  Wallet,
  LoanRequest,
  ProcurementRequest,
  LoanStatus,
  ProcurementStatus,
  AccountType,
  UserRole,
} from "@prisma/client";
import { CustomRequest } from "../middlewares/authenticateToken";
import { Response } from "express";
import { generateTransactionReference } from "../utils/helpers";
import { logAudit } from "./audit.service";

const prisma = new PrismaClient();

type Tx = Prisma.TransactionClient;

interface CreateTransactionData {
  tx?: Tx; // Make tx optional
  userId: string;
  amount: number;
  type: TransactionType;
  status?: TransactionStatus;
  description: string;
  balanceAfter?: number;
  fromAccountId?: string;
  toAccountId?: string;
  loanRequestId?: string;
  orderId?: string;
  procurementId?: string;
}

/**
 * Creates a transaction record within a Prisma transaction.
 * This is the single source of truth for creating all transactions.
 */
export async function createTransaction(data: CreateTransactionData) {
  const {
    tx,
    userId,
    amount,
    type,
    status = TransactionStatus.COMPLETED,
    description,
    balanceAfter,
    fromAccountId,
    toAccountId,
    loanRequestId,
    orderId,
    procurementId,
  } = data;

  const reference = generateTransactionReference();
  const prismaClient = tx || prisma;

  return prismaClient.transaction.create({
    data: {
      userId,
      amount,
      type,
      status,
      description,
      balanceAfter: balanceAfter ?? 0, // Provide a default value if undefined
      fromAccountId,
      toAccountId,
      reference,
      loanRequestId,
      orderId,
      procurementId,
    },
  });
}

/**
 * Service to fund a user's wallet from an external source.
 * It updates the wallet and creates a transaction log.
 */
export const fundWalletFromExternalSource = async (
  userId: string,
  amount: number,
  paymentMethod: string,
  paymentReference: string
) => {
  if (amount <= 0) {
    throw new Error("Amount must be a positive number.");
  }

  return prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      throw new Error(`Wallet for user ${userId} not found.`);
    }

    const updatedWallet = await tx.wallet.update({
      where: { userId },
      data: {
        Balance: { increment: amount },
      },
    });

    const balanceAfter = updatedWallet.Balance ?? 0;

    const transaction = await createTransaction({
      tx,
      userId,
      amount,
      type: TransactionType.DEPOSIT,
      description: `Wallet funded via ${paymentMethod} with reference: ${paymentReference}.`,
      balanceAfter,
      fromAccountId: "EXTERNAL", // Represents funding from outside the system
      toAccountId: wallet.id,
    });

    // TODO: Add notification logic here
    // e.g., await sendNotification(userId, `Your wallet has been funded with ₦${amount}.`);

    return { updatedWallet, transaction };
  });
};

interface PendingAction {
  id: string;
  type: "Loan" | "Procurement";
  amount: number;
  description: string;
  requestedBy: string;
  requestDate: string;
  priority: "high" | "medium" | "low";
}

/**
 * Service to get pending actions (Loan and Procurement requests).
 */
export const getPendingActionsService = async (): Promise<{
  data: PendingAction[];
  count: number;
}> => {
  const [pendingLoans, pendingProcurements] = await Promise.all([
    prisma.loanRequest.findMany({
      where: { status: LoanStatus.APPROVED },
      include: { farmer: { select: { firstName: true, surName: true } } },
      take: 50,
      orderBy: { createdAt: "desc" },
    }),
    prisma.procurementRequest.findMany({
      where: { status: ProcurementStatus.APPROVED },
      include: { farmer: { select: { firstName: true, surName: true } } },
      take: 50,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const formattedLoans: PendingAction[] = pendingLoans.map((loan) => ({
    id: loan.id,
    type: "Loan",
    amount: Number(loan.requestedAmount),
    description: loan.reason,
    requestedBy: loan.farmerId,
    requestDate: loan.createdAt.toISOString(),
    priority: "medium" as "high" | "medium" | "low",
  }));

  const formattedProcurements: PendingAction[] = pendingProcurements.map(
    (proc) => ({
      id: proc.id,
      type: "Procurement",
      amount: Number(proc.totalAmount),
      description: proc.loanRequestId || "Procurement Request",
      requestedBy: proc.farmerId,
      requestDate: proc.createdAt.toISOString(),
      priority: "medium" as "high" | "medium" | "low",
    })
  );

  const allPendingActions = [...formattedLoans, ...formattedProcurements];

  return {
    data: allPendingActions,
    count: allPendingActions.length,
  };
};

// Note: Removed duplicate createTransaction function definition

export async function getUserTransactions(req: CustomRequest, res: Response) {
  const { userId } = req.params
  if (!userId) {
    return res.status(400).json({ error: "User ID is required" })
  }
  try {
    const transactions = await prisma.transaction.findMany({
      where: {
        OR: [
          { user: { id: userId } },
          { toAccount: { userId: userId } }
        ]
      },
      include: {
        user: { select: { firstName: true, surName: true } },
        toAccount: {
          include: {
            user: { select: { firstName: true, surName: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ transactions })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
}

export async function depositToWallet(userId: string, amount: number, paymentMethod: string) {
  if (!userId || !amount || !paymentMethod) throw new Error("some information are missing");
  //implementation for payment method

  await prisma.wallet.update({
    where: { userId },
    data: { Balance: { increment: amount } }
  });
  const referenceId = "transaction reference"

  return { success: true, ref: referenceId }
}
// controllers/finance.controller.ts

// ==================================================================
// 1. Get Transaction History
// ==================================================================
export const getTransactionHistory = async (req: CustomRequest, res: Response) => {
  try {
    const {
      page = '1',
      limit = '20',
      status,
      type,
      startDate,
      endDate,
    } = req.query;

    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {
      deletedAt: null, // soft delete aware
    };

    if (status) where.status = status;
    if (type) where.type = type;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate as string);
      if (endDate) {
        const end = new Date(endDate as string);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        include: {
          fromAccount: {
            select: { id: true, user: { select: { firstName: true, surName: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: Number(limit),
      }),

      prisma.transaction.count({ where }),
    ]);

    const formatted = transactions.map((t) => ({
      id: t.id,
      type: t.type,
      amount: Number(t.amount),
      description: t.description || '',
      date: t.createdAt.toISOString(),
      status: t.status,
      fromAccount: t.userId,
      toAccount: t.reference || '',
      approvedBy: t.fromAccount?.user ? `${t.fromAccount.user.firstName} ${t.fromAccount.user.surName}` : 'N/A',
    }));

    res.status(200).json({
      success: true,
      data: formatted,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('getTransactionHistory error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transaction history',
    });
  }
};
export const getMyTransactionHistory = async (req: CustomRequest, res: Response) => {
  try {
    const userId = req.user?.id;


    const where: any = {
      userId: userId,   };


    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        include: {
          fromAccount: {
            select: { id: true, user: { select: { firstName: true, surName: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
        
        take: Number(20),
      }),

      prisma.transaction.count({ where }),
    ]);

    const formatted = transactions.map((t) => ({
      id: t.id,
      type: t.type,
      amount: Number(t.amount),
      description: t.description || '',
      date: t.createdAt.toISOString(),
      status: t.status,
      fromAccount: t.userId,
      toAccount: t.reference || '',
      approvedBy: t.fromAccount?.user ? `${t.fromAccount.user.firstName} ${t.fromAccount.user.surName}` : 'N/A',
    }));

    res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    console.error('getTransactionHistory error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transaction history',
    });
  }
};
export const fundWallet = async (req: CustomRequest, res: Response) => {
  const { amount, paymentMethod } = req.body;
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ message: "User not authenticated." });
  }

  if (typeof amount !== "number" || amount <= 0) {
    return res
      .status(400)
      .json({ message: "Invalid amount. Must be a positive number." });
  }

  try {
    const resp = await depositToWallet(userId, amount, paymentMethod);
    const updatedWallet = await prisma.wallet.findFirst({
      where: { userId }
    });

    const newTransaction = await prisma.transaction.create({
      data: {
        userId,
        type: TransactionType.DEPOSIT,
        amount,
        description: "Wallet funding",
        status: TransactionStatus.COMPLETED,
        fromAccountId: 'External Bank',
        toAccountId: updatedWallet?.id || '',
        balanceAfter: updatedWallet?.Balance || 0,
        reference: resp.ref || '',
      }
    });

    res.status(200).json({
      message: "Wallet funded successfully.",
      transaction: newTransaction,
      wallet: updatedWallet,
    });
  } catch (error) {
    console.error("Error funding wallet:", error);
    res.status(500).json({ message: "Failed to fund wallet.", error });
  }
};
// ==================================================================
// 2. Get All Accounts + Current Balances
// ==================================================================
export const getAccounts = async (req: CustomRequest, res: Response) => {
  try {
    const accounts = await prisma.account.findMany({
      orderBy: { updatedAt: 'desc' },
    });

    const formatted = accounts.map((acc) => ({
      id: acc.id,
      accountNumber: acc.accountNumber,
      type: acc.accountType,
      balance: Number(acc.balance),
      lastUpdate: acc.updatedAt.toISOString(),
    }));
    console.log(formatted)
    res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    console.error('getAccounts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch accounts',
    });
  }
};


// ==================================================================
// 3. Get Pending Actions (Approvals)
// ==================================================================
export const getPendingActions = async (req: CustomRequest, res: Response) => {
  try {
    const pendingActions = await prisma.loanRequest.findMany({
      where: {
        status: LoanStatus.APPROVED,
      },
      include: { farmer: { select: { firstName: true, surName: true } } },
    });

    const procPendingActions = await prisma.procurementRequest.findMany({
      where: {
        status: ProcurementStatus.APPROVED
      },
      include:{
        farmer:{select:{firstName: true, surName:true}}
      }
    })

    const formatted: PendingAction[] = pendingActions.map((a) => ({
      id: a.id,
      type: 'Loan' as 'Loan' | 'Procurement',
      amount: Number(a.requestedAmount),
      description: a.reason,
      requestedBy: a.farmer.firstName + ' ' + a.farmer.surName,
      requestDate: a.createdAt.toISOString(),
      priority: 'medium' as 'high' | 'medium' | 'low',
    }));

    const procFormated: PendingAction[] = procPendingActions.map((a)=> ({
      id: a.id,
      type: 'Loan' as 'Loan' | 'Procurement',
      amount: Number(a.totalAmount),
      description: '',
      requestedBy: a.farmer.firstName + ' ' + a.farmer.surName,
      requestDate: a.createdAt.toISOString(),
      priority: 'high' as 'high' | 'medium' | 'low'
    }))

    res.status(200).json({
      success: true,
      data: {...formatted, ...procFormated},
      count: formatted.length + procFormated.length,
    });
  } catch (error) {
    console.error('getPendingActions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch  actions',
    });
  }
}

// ==================================================================
// 4. Transfer Funds Between Wallets
// ==================================================================
/**
 * Transfer funds from one wallet to another within the system
 * @param fromWalletId - ID of the wallet to transfer from
 * @param toWalletId - ID of the wallet to transfer to
 * @param amount - Amount to transfer
 * @param description - Optional description for the transfer
 * @param userId - ID of the user initiating the transfer (for audit logging)
 * @param userRole - Role of the user initiating the transfer (for audit logging)
 * @returns Object with success status, message, and updated wallet balances
 */
export async function transferFundsBetweenWallets(
  fromWalletId: string,
  toWalletId: string,
  amount: number,
  description?: string,
  userId?: string,
  userRole?: UserRole
): Promise<{
  success: boolean;
  message: string;
  fromWalletBalance: number;
  toWalletBalance: number;
  transactionId: string;
}> {
  if (amount <= 0) {
    throw new Error("Transfer amount must be greater than zero.");
  }

  if (fromWalletId === toWalletId) {
    throw new Error("Cannot transfer funds to the same wallet.");
  }

  return prisma.$transaction(async (tx) => {
    // Fetch both wallets
    const fromWallet = await tx.wallet.findUnique({
      where: { id: fromWalletId },
      include: { user: { select: { id: true, firstName: true, surName: true } } },
    });

    const toWallet = await tx.wallet.findUnique({
      where: { id: toWalletId },
      include: { user: { select: { id: true, firstName: true, surName: true } } },
    });

    if (!fromWallet) {
      throw new Error(`Source wallet with ID ${fromWalletId} not found.`);
    }

    if (!toWallet) {
      throw new Error(`Destination wallet with ID ${toWalletId} not found.`);
    }

    // Check if source wallet has sufficient balance
    const fromBalance = fromWallet.Balance ?? 0;
    if (fromBalance < amount) {
      throw new Error(`Insufficient balance. Available: ${fromBalance}, Required: ${amount}`);
    }

    // Perform the transfer
    const updatedFromWallet = await tx.wallet.update({
      where: { id: fromWalletId },
      data: {
        Balance: { decrement: amount },
      },
    });

    const updatedToWallet = await tx.wallet.update({
      where: { id: toWalletId },
      data: {
        Balance: { increment: amount },
      },
    });

    const fromBalanceAfter = updatedFromWallet.Balance ?? 0;
    const toBalanceAfter = updatedToWallet.Balance ?? 0;

    // Get user IDs for transaction records
    const fromUserId = fromWallet.userId || fromWallet.user?.id;
    const toUserId = toWallet.userId || toWallet.user?.id;

    if (!fromUserId) {
      throw new Error(`Source wallet ${fromWalletId} does not have an associated user.`);
    }

    if (!toUserId) {
      throw new Error(`Destination wallet ${toWalletId} does not have an associated user.`);
    }

    // Create transaction record for sender (debit)
    const senderTransaction = await createTransaction({
      tx,
      userId: fromUserId,
      amount: -amount, // Negative because it's a debit
      type: TransactionType.TRANSFER,
      status: TransactionStatus.COMPLETED,
      description: description || `Transfer to ${toWallet.user?.firstName || 'user'} ${toWallet.user?.surName || ''}`,
      balanceAfter: fromBalanceAfter,
      fromAccountId: fromWalletId,
      toAccountId: toWalletId,
    });

    // Create transaction record for receiver (credit)
    const receiverTransaction = await createTransaction({
      tx,
      userId: toUserId,
      amount: amount, // Positive because it's a credit
      type: TransactionType.INCOMING_TRANSFER,
      status: TransactionStatus.COMPLETED,
      description: description || `Transfer from ${fromWallet.user?.firstName || 'user'} ${fromWallet.user?.surName || ''}`,
      balanceAfter: toBalanceAfter,
      fromAccountId: fromWalletId,
      toAccountId: toWalletId,
    });

    // Log audit activity if user info is provided
    if (userId && userRole) {
      await logAudit({
        userId,
        role: userRole,
        action: "TRANSFER_FUNDS",
        details: {
          fromWalletId,
          toWalletId,
          amount,
          fromUserId: fromUserId,
          toUserId: toUserId,
          description: description || 'Fund transfer between wallets',
        },
      });
    }

    return {
      success: true,
      message: `Successfully transferred ${amount} from wallet ${fromWalletId} to wallet ${toWalletId}`,
      fromWalletBalance: fromBalanceAfter,
      toWalletBalance: toBalanceAfter,
      transactionId: senderTransaction.id,
    };
  });
}