// src/services/commission.service.ts
import {
  PrismaClient,
  Prisma,
  WalletType,
  AccountType,
  Account,
  LoanStatus,
  TransactionType,
  TransactionStatus,
  UserRole,
} from "@prisma/client";
import { createTransaction } from "./transaction.service";

const prisma = new PrismaClient();

// ---------- Internal helpers ----------

type Tx = Prisma.TransactionClient;

/**
 * Ensure a system "user" exists for each pool type.
 */
async function ensureUser(
  tx: Tx,
  firebaseUid: string,
  email: string,
  firstName: string,
  role: UserRole
) {
  let user = await tx.user.findUnique({ where: { firebaseUid } });
  if (!user) {
    user = await tx.user.create({
      data: {
        firebaseUid,
        email,
        firstName,
        middleName: "",
        surName: "",
        isVerified: true,
        role,
      },
    });
  }
  return user;
}

/**
 * Ensure an account exists for a user with the specified type.
 */
export async function ensureAccount(
  tx: Tx,
  userId: string,
  type: AccountType
) {
  if (type === AccountType.USER) {
    let getUserWallet
    getUserWallet = await tx.wallet.findFirst({ where: { userId, type: WalletType.USER } });
    if (!getUserWallet) {
      throw new Error(`User ${userId} does not have a withdrawable wallet.`);
    }
    return getUserWallet;
  }

  let account = await tx.account.findFirst({ where: { accountNumber: userId, accountType: type } });
  if (!account) {
    account = await tx.account.create({
      data: {
        
        accountType: type,
        balance: 0,
        accountNumber: `ACCT-${Math.random().toString().slice(2, 10)}`
      },
    });
  }
  return account;
}

// ---------- Public: ensure system accounts ----------

/**
 * Ensure ALL system accounts exist (Investor, Company, Escrow, Insurance).
 * Called once before performing transactions that involve system pools.
 */
export async function ensureSystemAccounts() {
  return prisma.$transaction(async (tx) => {
    // System users
    const investor = await ensureUser(
      tx,
      "system-investor-pool",
      "investor-pool@system.local",
      "Investor Pool (System)",
      UserRole.SYSTEM
    );
    const company = await ensureUser(
      tx,
      "system-company-pool",
      "company-pool@system.local",
      "Company Pool (System)",
      UserRole.SYSTEM
    );
    const escrow = await ensureUser(
      tx,
      "system-escrow-pool",
      "escrow-pool@system.local",
      "Escrow Pool (System)",
      UserRole.SYSTEM
    );
    const insurance = await ensureUser(
      tx,
      "system-insurance-pool",
      "insurance-pool@system.local",
      "Insurance Pool (System)",
      UserRole.SYSTEM
    );

    const takaful = await ensureUser(
      tx,
      "system-takaful-pool",
      "takaful-pool@system.local",
      "Takaful Insurance Pool (System)",
      UserRole.SYSTEM
    );

    const farmerContribution = await ensureUser(
      tx,
      "contribution_pool",
      "contribution-pool@system.local",
      "contribution Pool (System)",
      UserRole.SYSTEM
    );
    const expenditure = await ensureUser(
      tx,
      "system-expenditure-pool",
      "expenditure-pool@system.local",
      "expenditure (System)",
      UserRole.SYSTEM
    );
    const commision = await ensureUser(
      tx,
      "system-commision-pool",
      "commision-pool@system.local",
      "commision Pool (System)",
      UserRole.SYSTEM
    );
    // System accounts
    const investorAccount = await ensureAccount(tx, investor.id, AccountType.INVESTOR_POOL);
    const companyAccount = await ensureAccount(tx, company.id, AccountType.COMPANY_POOL);
    const escrowAccount = await ensureAccount(tx, escrow.id, AccountType.ESCROW_POOL);
    const insuranceAccount = await ensureAccount(tx, insurance.id, AccountType.INSURANCE_POOL);
    const takafulAccount = await ensureAccount(tx, takaful.id, AccountType.TAKAFUL_POOL);
    const farmerContributionAccount = await ensureAccount(tx, farmerContribution.id, AccountType.TAKAFUL_POOL);
    const expenditureAccount = await ensureAccount(tx, expenditure.id, AccountType.TAKAFUL_POOL);
    const commisionAccount = await ensureAccount(tx, commision.id, AccountType.TAKAFUL_POOL);


    return {
      investorUser: investor,
      companyUser: company,
      escrowUser: escrow,
      insuranceUser: insurance,
      takafulUser: takaful,
      farmerContributionUser: farmerContribution,
      expenditureUser: expenditure,
      commisionUser: commision,
      investorAccount,
      companyAccount,
      escrowAccount,
      insuranceAccount,
      takafulAccount,
      farmerContributionAccount,
      expenditureAccount,
      commisionAccount
    };
  });
}

// ---------- Loan approval distribution ----------

export async function distributeOnLoanApproval(params: {
  loanId: string;
  farmerId: string;
  approvedAmount: number;
  commissionPercent: number;
}) {
  const {
    loanId,
    farmerId,
    approvedAmount,
    commissionPercent,
  } = params;

  if (approvedAmount <= 0) throw new Error("approvedAmount must be > 0");
  if (commissionPercent < 0) throw new Error("commissionPercent invalid");

  return prisma.$transaction(async (tx) => {
    const {
      investorUser,
      companyUser,
      investorAccount,
      companyAccount,
    } = await ensureSystemAccounts();

    // 1) Deduct from Investor Pool
    const investorAccountBalance = (investorAccount as any).balance ?? (investorAccount as any).Balance;
    if (investorAccountBalance < approvedAmount) {
      throw new Error("Investor Pool has insufficient balance for disbursement.");
    }
    const investorAccountAfter = await tx.account.update({
      where: { id: investorAccount.id },
      data: { balance: { decrement: approvedAmount } },
    });
    await createTransaction({
      tx,
      userId: investorUser.id,
      amount: -approvedAmount,
      description: `Loan disbursement for loan ${loanId}`,
      type: TransactionType.LOAN_DISBURSEMENT,
      balanceAfter: investorAccountAfter.balance,
      loanRequestId: loanId,
      fromAccountId: investorAccount.id,
    });

    // 2) Commission split
    const commission = (commissionPercent / 100) * approvedAmount;
    const companyCut = commission; // Removed ngoCut logic
    const netToFarmer = approvedAmount - commission;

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

    // 3) Credit farmer
    const farmerAccount = await ensureAccount(tx, farmerId, AccountType.USER);
    const withdrawablePart = +(netToFarmer * 0.1).toFixed(2);
    const unwithdrawablePart = +(netToFarmer - withdrawablePart).toFixed(2);

    const farmerAfter = await tx.account.update({
      where: { id: farmerAccount.id },
      data: {
        balance: { increment: withdrawablePart + unwithdrawablePart },
      },
    });

    await createTransaction({
      tx,
      userId: farmerId,
      amount: netToFarmer,
      description: `Loan credited (10% withdrawable, 90% unwithdrawable) for loan ${loanId}`,
      type: TransactionType.LOAN_DISBURSEMENT,
      balanceAfter: farmerAfter.balance,
      loanRequestId: loanId,
      toAccountId: farmerAccount.id,
    });

    return {
      commission,
      companyCut,
      netToFarmer,
      farmerSplit: {
        withdrawable: withdrawablePart,
        unwithdrawable: unwithdrawablePart,
      },
    };
  });
}

// ---------- Harvest settlement ----------

export async function settleHarvestMudarabah(params: {
  loanId: string;
  farmerId: string;
  grossRevenue: number;
  totalCosts: number;
  farmerShareRatio: number;
  investorShareRatio: number;
}) {
  const { loanId, farmerId, grossRevenue, totalCosts, farmerShareRatio, investorShareRatio } = params;

  if (farmerShareRatio + investorShareRatio !== 1) {
    throw new Error("farmerShareRatio + investorShareRatio must equal 1");
  }

  return prisma.$transaction(async (tx) => {
    const investorUser = await ensureUser(
      tx,
      "system-investor-pool",
      "investor-pool@system.local",
      "Investor Pool (System)",
      UserRole.ORGANIZATION
    );
    const investorAccount = await ensureAccount(tx, investorUser.id, AccountType.INVESTOR_POOL);
    const farmerAccount = await ensureAccount(tx, farmerId, AccountType.USER);

    const profit = Math.max(grossRevenue - totalCosts, 0);
    if (profit <= 0) {
      return { profit: 0, farmerShare: 0, investorShare: 0 };
    }

    const farmerShare = +(profit * farmerShareRatio).toFixed(2);
    const investorShare = +(profit * investorShareRatio).toFixed(2);

    // Farmer payout
    const farmerAfter = await tx.account.update({
      where: { id: farmerAccount.id },
      data: { balance: { increment: farmerShare } },
    });
    await createTransaction({
      tx,
      userId: farmerId,
      amount: farmerShare,
      description: `Harvest profit share for loan ${loanId}`,
      type: TransactionType.PROFIT_SHARE,
      balanceAfter: farmerAfter.balance,
      loanRequestId: loanId,
      toAccountId: farmerAccount.id,
    });

    // Investor payout
    const investorAfter = await tx.account.update({
      where: { id: investorAccount.id },
      data: { balance: { increment: investorShare } },
    });
    await createTransaction({
      tx,
      userId: investorUser.id,
      amount: investorShare,
      description: `Harvest profit share for loan ${loanId}`,
      type: TransactionType.PROFIT_SHARE,
      balanceAfter: investorAfter.balance,
      loanRequestId: loanId,
      toAccountId: investorAccount.id,
    });

    return { profit, farmerShare, investorShare };
  });
}

export async function markLoanAsApproved(loanId: string, approvedAmount: number) {
  return prisma.loanRequest.update({
    where: { id: loanId },
    data: {
      status: LoanStatus.APPROVED_PENDING_DISBURSEMENT,
      approvedAmount,
      approvedDate: new Date(),
    },
  });
}
export async function markLoanAsRejected(loanId: string, reason: string) {
  return prisma.loanRequest.update({
    where: { id: loanId },
    data: {
      status: LoanStatus.REJECTED,
      rejectionReason: reason,
      rejectedDate: new Date(),
    },
  });
}


