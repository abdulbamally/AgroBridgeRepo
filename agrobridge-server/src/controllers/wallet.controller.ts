// src/controllers/wallet.controller.ts
import { Response } from "express";
import {
  AccountType,
  TransactionStatus,
  TransactionType,
  UserRole,
  WalletType,
  Wallet,
} from "@prisma/client";
import { CustomRequest } from "../middlewares/authenticateToken";
import prisma from "../utils/prisma";

const ADMIN_ROLES = new Set<UserRole>([
  UserRole.ADMIN,
  UserRole.ADMIN_LEVEL_1,
  UserRole.ADMIN_LEVEL_2,
  UserRole.ADMIN_LEVEL_3,
]);



const logTransaction = async ({
  userId,
  amount,
  description,
  balanceAfter,
  type = TransactionType.DEPOSIT,
  status = TransactionStatus.COMPLETED,
  reference = undefined,
}: {
  userId: string;
  amount: number;
  description: string;
  balanceAfter: number;
  type?: TransactionType;
  status?: TransactionStatus;
  reference?: string;
}) => {
  try {
    await prisma.transaction.create({
      data: {
        userId,
        amount,
        description,
        balanceAfter,
        type,
        status,
        reference: reference ?? generateTransactionReference(),
      },
    });
  } catch (error) {
    console.error("Failed to log transaction:", error);
  }
};

/**
 * Generates a unique transaction reference string.
 */
function generateTransactionReference(): string {
  return `TXN-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
}

/**
 * Fetch the authenticated user's wallet, lazily creating one if it does not exist.
 */
export const getWallet = async (req: CustomRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    let wallet = await prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) {
      wallet = await prisma.wallet.create({
        data: {
          userId,
          type: WalletType.USER,
          Balance: 0,
        },
      });
    }

    return res.status(200).json({
      message: "Wallet fetched successfully.",
      wallet,
    });
  } catch (error: any) {
    console.error("Error fetching wallet:", error);
    return res.status(500).json({ message: "Failed to fetch wallet", error: error.message });
  }
};

/**
 * High-level wallet statistics for admin dashboards.
 * Returns: total wallets count, total balance, farmer wallets count, and average balance
 */
export const getWalletStats = async (req: CustomRequest, res: Response) => {
  try {
    if (!req.user || !ADMIN_ROLES.has(req.user.role)) {
      return res.status(403).json({ message: "Unauthorized: Admin access required" });
    }

    const [totalWallets, totalBalanceResult, farmerWalletsCount, averageBalanceResult] = await Promise.all([
      // Total number of wallets in the system
      prisma.wallet.count(),

      // Total balance of all wallets on the platform
      prisma.wallet.aggregate({
        _sum: {
          Balance: true,
        },
      }),

      // Number of wallets that belong to farmers only
      prisma.wallet.count({
        where: {
          user: {
            role: UserRole.FARMER,
          },
        },
      }),

      // Average balance of all wallets
      prisma.wallet.aggregate({
        _avg: {
          Balance: true,
        },
      }),
    ]);

    const totalBalance = totalBalanceResult._sum.Balance ?? 0;
    const averageBalance = averageBalanceResult._avg.Balance ?? 0;

    return res.status(200).json({
      success: true,
      data: {
        totalWallets,
        totalBalance: Number(totalBalance),
        farmerWalletsCount,
        averageBalance: Number(averageBalance),
      },
    });
  } catch (error: any) {
    console.error("Error fetching wallet stats:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch wallet statistics",
      error: error.message
    });
  }
};

/**
 * Get wallet statistics grouped by user role categories
 * Returns: total balance and user count for each user role category
 */
export const getWalletCateggories = async (req: CustomRequest, res: Response) => {
  try {
    if (!req.user || !ADMIN_ROLES.has(req.user.role)) {
      return res.status(403).json({ message: "Unauthorized: Admin access required" });
    }

    // Fetch all wallets with their associated users
    const wallets = await prisma.wallet.findMany({
      where: {
        userId: { not: null }, // Only wallets with associated users
      },
      include: {
        user: {
          select: {
            role: true,
          },
        },
      },
    });

    // Group wallets by user role and calculate statistics
    const categoryStats: Record<string, { totalBalance: number; userCount: number }> = {};

    wallets.forEach((wallet) => {
      if (!wallet.user || !wallet.user.role) return;

      const role = wallet.user.role;
      const balance = wallet.Balance ?? 0;

      if (!categoryStats[role]) {
        categoryStats[role] = {
          totalBalance: 0,
          userCount: 0,
        };
      }

      categoryStats[role].totalBalance += Number(balance);
      categoryStats[role].userCount += 1;
    });

    // Format the response with readable category names
    const formattedCategories = Object.entries(categoryStats).map(([role, stats]) => ({
      category: role,
      categoryName: formatCategoryName(role),
      totalBalance: Number(stats.totalBalance.toFixed(2)),
      userCount: stats.userCount,
    }));

    // Sort by total balance (descending)
    formattedCategories.sort((a, b) => b.totalBalance - a.totalBalance);

    return res.status(200).json({
      success: true,
      data: formattedCategories,
      summary: {
        totalCategories: formattedCategories.length,
        totalUsers: formattedCategories.reduce((sum, cat) => sum + cat.userCount, 0),
        totalBalance: formattedCategories.reduce((sum, cat) => sum + cat.totalBalance, 0),
      },
    });
  } catch (error: any) {
    console.error("Error fetching wallet categories:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch wallet categories",
      error: error.message,
    });
  }
};

/**
 * Helper function to format user role enum to readable category name
 */
function formatCategoryName(role: string): string {
  const roleMap: Record<string, string> = {
    FARMER: "Farmer Wallet",
    SUPPLIER: "Supplier Wallet",
    DELIVERY_PARTNER: "Delivery Partner Wallet",
    DELIVERY_PERSON: "Delivery Person Wallet",
    BUSINESS: "Business Wallet",
    INVESTOR: "Investor Wallet",
    CUSTOMER: "Customer Wallet",
    LABOR_WORKER: "Labor Worker Wallet",
    ORGANIZATION: "Organization Wallet",
    COOPERATIVE_MEMBER: "Cooperative Member Wallet",
    ADMIN: "Admin Wallet",
    ADMIN_LEVEL_1: "Admin Level 1 Wallet",
    ADMIN_LEVEL_2: "Admin Level 2 Wallet",
    ADMIN_LEVEL_3: "Admin Level 3 Wallet",
    SYSTEM: "System Wallet",
  };

  return roleMap[role] || role;
}
/**
 * Lightweight wallet search utility for admin consoles.
 */
export const searchWallets = async (req: CustomRequest, res: Response) => {
  try {
    if (!req.user || !ADMIN_ROLES.has(req.user.role)) {
      return res.status(403).json({ message: "Unauthorized: Admin access required" });
    }

    const { searchTerm } = req.query;
    if (!searchTerm || typeof searchTerm !== "string") {
      return res.status(400).json({ message: "Search term is required" });
    }

    const wallets = await prisma.wallet.findMany({
      where: {
        OR: [
          { id: searchTerm },
          { user: { email: searchTerm } },
          { user: { phoneNumber: searchTerm } },
        ],
      },
      select: {
        id: true,
        type: true,
        Balance: true,
        createdAt: true,
        userId: true,
        user: {
          select: {
            id: true,
            firstName: true,
            surName: true,
            email: true,
            role: true,
            phoneNumber: true,
          },
        },
      },
      take: 25,
    });

    return res.status(200).json({
      success: true,
      message: `Found ${wallets.length} wallets matching "${searchTerm}"`,
      wallets: wallets.map((wallet) => ({
        walletId: wallet.id,
        userId: wallet.userId,
        walletUserName: `${wallet.user?.firstName ?? ""} ${wallet.user?.surName ?? ""}`.trim(),
        walletUserEmail: wallet.user?.email ?? null,
        walletUserPhone: wallet.user?.phoneNumber ?? null,
        walletUserRole: wallet.user?.role ?? null,
        walletUserType: wallet.type,
        totalBalance: Number(wallet.Balance ?? 0),
        createdAt: wallet.createdAt,
      })),
    });
  } catch (error: any) {
    console.error("Error searching wallets:", error);
    return res.status(500).json({ message: "Failed to search wallets", error: error.message });
  }
};



/**
 * Admin endpoint: list all wallets with associated user metadata.
 */
export const getAllWallets = async (req: CustomRequest, res: Response) => {
  try {
   
  } catch (error: any) {
    console.error("Error fetching wallets:", error);
    return res.status(500).json({ message: "Failed to fetch wallets", error: error.message });
  }
};

/**
 * Admin endpoint: retrieve system pool account balances.
 */

