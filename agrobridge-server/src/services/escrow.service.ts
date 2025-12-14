// src/services/escrow.service.ts
import prisma from "../utils/prisma";
import {
  Prisma,
  TransactionStatus,
  TransactionType,
  WalletType,
  UserRole,
  Wallet,
} from "@prisma/client";
import { generateTransactionReference } from "../utils/helpers";

const COMMISSION_PCT = Number(process.env.MARKETPLACE_COMMISSION_PERCENT || 2.5); // % of goods amount

type PrismaClientOrTx = Prisma.TransactionClient | typeof prisma;

const computeTotal = (wallet: Pick<Wallet, "Balance">) =>
  (wallet.Balance ?? 0);

/**
 * Ensures that a system user exists to own all system wallets (ESCROW, COMPANY, etc.).
 */
async function ensureSystemUser(client: PrismaClientOrTx = prisma) {
  let systemUser = await client.user.findFirst({
    where: { firebaseUid: "system-escrow-user" },
  });
  if (!systemUser) {
    systemUser = await client.user.create({
      data: {
        firebaseUid: "system-escrow-user",
        email: "system@agrobridge.com",
        firstName: "Agrobridge",
        surName: "System",
        middleName: "",
        isVerified: true,
        isProfileComplete: true,
        role: UserRole.ADMIN,
      },
    });
  }
  return systemUser;
}

/**
 * Ensures a system wallet (like ESCROW_POOL, COMPANY_POOL, etc.) exists.
 */
async function ensureSystemWallet(type: WalletType, client: PrismaClientOrTx = prisma) {
  const systemUser = await ensureSystemUser(client);

  let w = await client.wallet.findFirst({ where: { type } });
  if (!w) {
    w = await client.wallet.create({
      data: {
        userId: systemUser.id,
        type,
        Balance: 0,
      },
    });
  }
  return w;
}

/**
 * Hold buyer funds in ESCROW (goodsAmount + deliveryFee).
 */
export async function holdInEscrow(params: {
  orderId: string;
  buyerId: string;
  goodsAmount: number;
  deliveryFee: number;
  description?: string;
}, tx?: Prisma.TransactionClient) {
  const { orderId, buyerId, goodsAmount, deliveryFee, description } = params;
  const total = goodsAmount + deliveryFee;
  if (total <= 0) throw new Error("Nothing to hold");

  const executor = async (client: Prisma.TransactionClient) => {
    const buyerWallet = await client.wallet.findUnique({ where: { userId: buyerId } });
    if (!buyerWallet || buyerWallet.Balance < total) {
      throw new Error("Insufficient buyer withdrawable balance");
    }

    const escrow = await ensureSystemWallet(WalletType.WITHDRAWABLE_WALLET, client);

    const updatedBuyer = await client.wallet.update({
      where: { id: buyerWallet.id },
      data: { Balance: { decrement: total } },
    });

    await client.wallet.update({
      where: { id: escrow.id },
      data: { Balance: { increment: total } },
    });

    await client.transaction.create({
      data: {
        userId: buyerId,
        amount: -total,
        type: TransactionType.PRODUCT_PAYMENT,
        status: TransactionStatus.COMPLETED,
        description:
          description ??
          `Order ${orderId}: ESCROW HOLD (goods=${goodsAmount}, delivery=${deliveryFee})`,
        balanceAfter: computeTotal(updatedBuyer),
        reference: generateTransactionReference(),
        orderId: orderId,
      },
    });

    return { held: total, goodsAmount, deliveryFee, buyerWallet: updatedBuyer };
  };

  if (tx) {
    return executor(tx);
  }
  return prisma.$transaction(executor);
}

/**
 * Release funds from ESCROW to seller, courier, and company commission.
 */
export async function releaseEscrow(params: {
  orderId: string;
  sellerId: string;
  courierId: string;
  goodsAmount: number;
  deliveryFee: number;
  commissionPercent?: number;
  description?: string;
}, tx?: Prisma.TransactionClient) {
  const {
    orderId,
    sellerId,
    courierId,
    goodsAmount,
    deliveryFee,
    commissionPercent = COMMISSION_PCT,
    description,
  } = params;

  const total = goodsAmount + deliveryFee;
  const commission = (commissionPercent / 100) * goodsAmount;
  const sellerNet = goodsAmount - commission;

  if (total <= 0) throw new Error("Nothing to release");
  if (sellerNet < 0) throw new Error("Commission exceeds goodsAmount");

  const executor = async (client: Prisma.TransactionClient) => {
    const escrow = await ensureSystemWallet(WalletType.WITHDRAWABLE_WALLET, client);
    const company = await ensureSystemWallet(WalletType.WITHDRAWABLE_WALLET, client);

    const escrowFresh = await client.wallet.findUnique({ where: { id: escrow.id } });
    if (!escrowFresh || escrowFresh.Balance < total) {
      throw new Error("ESCROW does not have enough balance to release");
    }

    await client.wallet.update({
      where: { id: escrow.id },
      data: { Balance: { decrement: total } },
    });

    const seller = await client.wallet.upsert({
      where: { userId: sellerId },
      update: { Balance: { increment: sellerNet } },
      create: {
        userId: sellerId,
        type: WalletType.WITHDRAWABLE_WALLET,
        Balance: sellerNet,
      },
    });

    const courier = await client.wallet.upsert({
      where: { userId: courierId },
      update: { Balance: { increment: deliveryFee } },
      create: {
        userId: courierId,
        type: WalletType.WITHDRAWABLE_WALLET,
        Balance: deliveryFee,
      },
    });

    const companyUpdated = await client.wallet.update({
      where: { id: company.id },
      data: { Balance: { increment: commission } },
    });

    await client.transaction.create({
      data: {
        userId: sellerId,
        amount: sellerNet,
        type: TransactionType.PRODUCT_PAYMENT,
        status: TransactionStatus.COMPLETED,
        description:
          description ??
          `Order ${orderId}: Seller payout. Commission = ${commission.toFixed(2)}`,
        balanceAfter: computeTotal(seller),
        reference: generateTransactionReference(),
        orderId: orderId,
      },
    });

    await client.transaction.create({
      data: {
        userId: courierId,
        amount: deliveryFee,
        type: TransactionType.DELIVERY_PAYMENT,
        status: TransactionStatus.COMPLETED,
        description: description ?? `Order ${orderId}: Delivery payout`,
        balanceAfter: computeTotal(courier),
        reference: generateTransactionReference(),
        orderId: orderId,
      },
    });

    await client.transaction.create({
      data: {
        userId: companyUpdated.userId ?? "SYSTEM",
        amount: commission,
        type: TransactionType.PRODUCT_PAYMENT,
        status: TransactionStatus.COMPLETED,
        description:
          description ??
          `Order ${orderId}: Marketplace commission (${commissionPercent}%)`,
        balanceAfter: computeTotal(companyUpdated),
        reference: generateTransactionReference(),
        orderId: orderId,
      },
    });

    return { released: total, breakdown: { sellerNet, commission, deliveryFee } };
  };

  if (tx) {
    return executor(tx);
  }
  return prisma.$transaction(executor);
}

/**
 * Refund buyer from ESCROW.
 */
export async function refundFromEscrow(params: {
  orderId: string;
  buyerId: string;
  amount: number;
  description?: string;
}, tx?: Prisma.TransactionClient) {
  const { orderId, buyerId, amount, description } = params;
  if (amount <= 0) throw new Error("amount must be > 0");

  const executor = async (client: Prisma.TransactionClient) => {
    const escrow = await ensureSystemWallet(WalletType.WITHDRAWABLE_WALLET, client);
    const escrowFresh = await client.wallet.findUnique({ where: { id: escrow.id } });
    if (!escrowFresh || escrowFresh.Balance < amount) {
      throw new Error("ESCROW does not have enough to refund");
    }

    await client.wallet.update({
      where: { id: escrow.id },
      data: { Balance: { decrement: amount } },
    });

    const buyer = await client.wallet.upsert({
      where: { userId: buyerId },
      update: { Balance: { increment: amount } },
      create: {
        userId: buyerId,
        type: WalletType.WITHDRAWABLE_WALLET,
        Balance: amount,
      },
    });

    await client.transaction.create({
      data: {
        userId: buyerId,
        amount,
        type: TransactionType.REFUND,
        status: TransactionStatus.COMPLETED,
        description: description ?? `Order ${orderId}: ESCROW REFUND`,
        balanceAfter: computeTotal(buyer),
        reference: generateTransactionReference(),
        orderId: orderId,
      },
    });

    return { refunded: amount };
  };

  if (tx) {
    return executor(tx);
  }
  return prisma.$transaction(executor);
}
