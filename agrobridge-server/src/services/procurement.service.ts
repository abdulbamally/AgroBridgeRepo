import { stringify } from "querystring";
import prisma from "../utils/prisma";
import { TransactionType, TransactionStatus, ProcurementStatus, Prisma, ProductCategory } from "@prisma/client";
import { createTransaction } from "./transaction.service";

type Tx = Prisma.TransactionClient;

/**
 * Execute a procurement request by deducting from farmer's wallet and crediting supplier's wallet.
 * Only allows execution if procurement status is PENDING or APPROVED.
 * @param procId - Procurement request ID
 * @returns Success message with updated wallets
 */
export async function createProcurement() {

}
export async function deleteProcurement() {

}

/**
 * Reject a procurement request and mark it as CANCELLED.
 * @param procId - Procurement request ID
 * @returns Success message
 */

/**
 * Search procurement by ID or farmer email
 */
export async function searchProcurement(searchTerm: string) {
    const procurement = await prisma.procurementRequest.findFirst({
        where: {
            OR: [
                { id: searchTerm },
                { farmer: { email: { contains: searchTerm, mode: 'insensitive' } } },
            ],
        },
        include: {
            farmer: {
                select: {
                    id: true,
                    firstName: true,
                    surName: true,
                    email: true,
                    phoneNumber: true,
                    farmerProfile: {
                        select: {
                            farmState: true,
                            farmLga: true,
                        },
                    },
                },
            },
            items: {
                include: {
                    supplier: {
                        select: {
                            firstName: true,
                            surName: true,
                            email: true,
                        },
                    },
                },
            },
            LoanRequest: {
                select: {
                    id: true,
                    requestedAmount: true,
                    approvedAmount: true,
                    status: true,
                },
            },
        },
    });

    if (!procurement) {
        return null;
    }

    return {
        id: procurement.id,
        farmerId: procurement.farmerId,
        farmerName: `${procurement.farmer.firstName} ${procurement.farmer.surName}`,
        farmerEmail: procurement.farmer.email,
        farmerPhone: procurement.farmer.phoneNumber,
        totalAmount: Number(procurement.totalAmount),
        status: procurement.status,
        createdAt: procurement.createdAt.toISOString(),
        updatedAt: procurement.updatedAt.toISOString(),
        items: procurement.items.map((item) => ({
            id: item.id,
            productName: item.productName,
            quantity: item.quantity,
            estimatedPrice: Number(item.estimatedPrice),
            supplier: item.supplier
                ? {
                    name: `${item.supplier.firstName} ${item.supplier.surName}`,
                    email: item.supplier.email,
                }
                : null,
        })),
        loanRequest: procurement.LoanRequest?.[0] || null,
        location: procurement.farmer.farmerProfile?.farmState
            ? `${procurement.farmer.farmerProfile.farmState}${procurement.farmer.farmerProfile.farmLga ? `, ${procurement.farmer.farmerProfile.farmLga}` : ''}`
            : 'Unknown',
    };
}

/**
 * Disburse/Approve a procurement - deduct from farmer's unwithdrawable wallet
 */
export async function disburseProcurement(procurementId: string, userId?: string, userRole?: string) {
    return prisma.$transaction(async (tx) => {
        const procurement = await tx.procurementRequest.findUnique({
            where: { id: procurementId },
            include: {
                farmer: true,
                items: {
                    include: {
                        supplier: true,
                    },
                },
            },
        });

        if (!procurement) {
            throw new Error('Procurement request not found');
        }

        if (procurement.status !== ProcurementStatus.APPROVED && procurement.status !== ProcurementStatus.PENDING) {
            throw new Error(`Procurement status is ${procurement.status}. Only APPROVED or PENDING procurements can be disbursed.`);
        }

        const totalAmount = Number(procurement.totalAmount);
        const farmerId = procurement.farmerId;

        // Find farmer's unwithdrawable wallet
        const farmerUnwithdrawableWallet = await tx.wallet.findFirst({
            where: {
                userId: farmerId,
                type: 'UNWITHDRAWABLE_WALLET',
            },
        });

        if (!farmerUnwithdrawableWallet) {
            throw new Error(`Farmer's unwithdrawable wallet not found for farmer ${farmerId}`);
        }

        const currentBalance = Number(farmerUnwithdrawableWallet.Balance);
        if (currentBalance < totalAmount) {
            throw new Error(`Insufficient balance in farmer's unwithdrawable wallet. Available: N${currentBalance.toLocaleString()}, Required: N${totalAmount.toLocaleString()}`);
        }

        // Deduct from farmer's unwithdrawable wallet
        const updatedWallet = await tx.wallet.update({
            where: { id: farmerUnwithdrawableWallet.id },
            data: { Balance: { decrement: totalAmount } },
        });

        // Create transaction record
        await createTransaction({
            tx,
            userId: farmerId,
            amount: -totalAmount,
            description: `Procurement disbursement for procurement ${procurementId}`,
            type: TransactionType.PROCUREMENT_PAYMENT,
            balanceAfter: Number(updatedWallet.Balance),
            procurementId: procurementId,
        });

        // Update procurement status to PROCUREMENT_IN_PROGRESS (disbursed)
        const updatedProcurement = await tx.procurementRequest.update({
            where: { id: procurementId },
            data: {
                status: ProcurementStatus.PROCUREMENT_IN_PROGRESS,
                disburesement: new Date().toISOString(),
            },
        });

        return {
            success: true,
            procurement: updatedProcurement,
            farmerWalletBalance: Number(updatedWallet.Balance),
            disbursedAmount: totalAmount,
        };
    });
}

/**
 * Decline/Reject a procurement request
 */
export async function declineProcurement(procurementId: string, reason?: string) {
    const procurement = await prisma.procurementRequest.findUnique({
        where: { id: procurementId },
    });

    if (!procurement) {
        throw new Error('Procurement request not found');
    }

    if (procurement.status === ProcurementStatus.CANCELLED || procurement.status === ProcurementStatus.COMPLETED) {
        throw new Error(`Cannot decline procurement with status: ${procurement.status}`);
    }

    const updatedProcurement = await prisma.procurementRequest.update({
        where: { id: procurementId },
        data: {
            status: ProcurementStatus.CANCELLED,
        },
    });

    return {
        success: true,
        procurement: updatedProcurement,
        reason: reason || 'Procurement request declined by admin',
    };
}

/**
 * Batch process all approved procurements
 */
export async function batchProcessApprovedProcurements(userId?: string, userRole?: string) {
    const approvedProcurements = await prisma.procurementRequest.findMany({
        where: {
            status: ProcurementStatus.APPROVED,
        },
        include: {
            farmer: true,
            items: true,
        },
    });

    if (approvedProcurements.length === 0) {
        return {
            success: true,
            message: 'No approved procurements to process',
            processed: 0,
            failed: 0,
            totalAmount: 0,
            results: [],
            errors: [],
        };
    }

    const results: Array<{ procurementId: string; success: boolean; amount: number; error?: string }> = [];
    const errors: Array<{ procurementId: string; error: string }> = [];
    let totalDisbursed = 0;

    for (const procurement of approvedProcurements) {
        try {
            const result = await disburseProcurement(procurement.id, userId, userRole);
            results.push({
                procurementId: procurement.id,
                success: true,
                amount: Number(procurement.totalAmount),
            });
            totalDisbursed += Number(procurement.totalAmount);
        } catch (error: any) {
            errors.push({
                procurementId: procurement.id,
                error: error.message || 'Failed to process procurement',
            });
            results.push({
                procurementId: procurement.id,
                success: false,
                amount: Number(procurement.totalAmount),
                error: error.message || 'Failed to process procurement',
            });
        }
    }

    return {
        success: true,
        message: `Processed ${results.filter((r) => r.success).length} out of ${approvedProcurements.length} procurements`,
        processed: results.filter((r) => r.success).length,
        failed: errors.length,
        totalAmount: totalDisbursed,
        sourceAccount: 'Farmer Unwithdrawable Wallets',
        results,
        errors: errors.length > 0 ? errors : undefined,
    };
}

// ==================================================================
// Procurement Statistics Functions
// ==================================================================

interface ProcurementStats {
    totalProcurements: number;
    pendingApproval: number;
    totalValue: number;
    approvedValue: number;
}

interface ProcurementItemData {
    id: string;
    farmerId: string;
    farmerName: string;
    productName: string;
    category: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    totalCost: number;
    purchaseDate: string;
    status: string;
    location?: string;
}

interface MonthlyProcurementData {
    month: string;
    amount: number;
    orders: number;
}

interface CategoryDistribution {
    name: string;
    value: number;
    color: string;
}

interface ProcurementSummary {
    byStatus: Array<{ status: string; count: number; value: number }>;
    byCategory: Array<{ category: string; count: number; value: number }>;
    byRegion: Array<{ region: string; count: number; value: number }>;
}

/**
 * Get procurement statistics
 */
export async function getProcurementStats(): Promise<ProcurementStats> {
    const [totalProcurements, pendingCount, totalValueResult, approvedValueResult] = await Promise.all([
        prisma.procurementRequest.count(),
        prisma.procurementRequest.count({
            where: { status: ProcurementStatus.PENDING },
        }),
        prisma.procurementRequest.aggregate({
            _sum: { totalAmount: true },
        }),
        prisma.procurementRequest.aggregate({
            where: { status: ProcurementStatus.APPROVED },
            _sum: { totalAmount: true },
        }),
    ]);

    return {
        totalProcurements,
        pendingApproval: pendingCount,
        totalValue: Number(totalValueResult._sum.totalAmount || 0),
        approvedValue: Number(approvedValueResult._sum.totalAmount || 0),
    };
}

/**
 * Get all procurement requests with details
 */
export async function getAllProcurements(): Promise<ProcurementItemData[]> {
    const procurements = await prisma.procurementRequest.findMany({
        include: {
            farmer: {
                select: {
                    id: true,
                    firstName: true,
                    surName: true,
                    farmerProfile: {
                        select: {
                            farmState: true,
                            farmLga: true,
                        },
                    },
                },
            },
            items: true,
        },
        orderBy: {
            createdAt: 'desc',
        },
    });

    return procurements.map((procurement) => {
        // Get the first item for display (or aggregate if multiple items)
        const firstItem = procurement.items[0];
        const totalItems = procurement.items.length;
        const totalQuantity = procurement.items.reduce((sum, item) => sum + item.quantity, 0);
        const avgUnitPrice = procurement.items.length > 0
            ? procurement.items.reduce((sum, item) => sum + item.estimatedPrice, 0) / procurement.items.length
            : 0;

        // Map status
        const statusMap: Record<ProcurementStatus, string> = {
            PENDING: 'pending',
            APPROVED: 'approved',
            PROCUREMENT_IN_PROGRESS: 'invoiced',
            DELIVERED: 'delivered',
            COMPLETED: 'paid',
            CANCELLED: 'cancelled',
        };

        // Determine category from product name or use first item's category if available
        let category = 'Other';
        if (firstItem?.productName) {
            const productNameLower = firstItem.productName.toLowerCase();
            if (productNameLower.includes('fertilizer') || productNameLower.includes('npk')) {
                category = 'Fertilizer';
            } else if (productNameLower.includes('seed')) {
                category = 'Seeds';
            } else if (productNameLower.includes('pesticide') || productNameLower.includes('roundup')) {
                category = 'Pesticide';
            } else if (productNameLower.includes('tool') || productNameLower.includes('equipment')) {
                category = 'Equipment';
            } else if (productNameLower.includes('feed')) {
                category = 'Feed';
            }
        }

        // Get location
        const location = procurement.farmer.farmerProfile?.farmState
            ? `${procurement.farmer.farmerProfile.farmState}${procurement.farmer.farmerProfile.farmLga ? `, ${procurement.farmer.farmerProfile.farmLga}` : ''}`
            : 'Unknown';

        return {
            id: procurement.id,
            farmerId: procurement.farmerId,
            farmerName: `${procurement.farmer.firstName} ${procurement.farmer.surName}`,
            productName: totalItems > 1
                ? `${firstItem?.productName || 'Multiple Items'} (+${totalItems - 1} more)`
                : firstItem?.productName || 'N/A',
            category,
            quantity: totalQuantity,
            unit: firstItem?.quantity ? 'units' : 'items',
            unitPrice: avgUnitPrice,
            totalCost: Number(procurement.totalAmount),
            purchaseDate: procurement.createdAt.toISOString(),
            status: statusMap[procurement.status] || 'pending',
            location,
        };
    });
}

/**
 * Get monthly procurement trends
 */
export async function getMonthlyProcurementTrends(months: number = 6): Promise<MonthlyProcurementData[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const procurements = await prisma.procurementRequest.findMany({
        where: {
            createdAt: {
                gte: startDate,
                lte: endDate,
            },
        },
        select: {
            totalAmount: true,
            createdAt: true,
        },
    });

    // Group by month
    const monthlyMap = new Map<string, { amount: number; count: number }>();

    procurements.forEach((procurement) => {
        const monthKey = `${procurement.createdAt.getFullYear()}-${String(procurement.createdAt.getMonth() + 1).padStart(2, '0')}`;
        const current = monthlyMap.get(monthKey) || { amount: 0, count: 0 };
        monthlyMap.set(monthKey, {
            amount: current.amount + Number(procurement.totalAmount),
            count: current.count + 1,
        });
    });

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    return Array.from(monthlyMap.entries())
        .map(([monthKey, data]) => {
            const [year, month] = monthKey.split('-');
            const monthIndex = parseInt(month) - 1;
            return {
                month: monthNames[monthIndex] || month,
                amount: data.amount,
                orders: data.count,
            };
        })
        .sort((a, b) => {
            // Sort by month order
            const monthOrder = monthNames.indexOf(a.month) - monthNames.indexOf(b.month);
            return monthOrder;
        });
}

/**
 * Get category distribution
 */
export async function getCategoryDistribution(): Promise<CategoryDistribution[]> {
    const procurements = await prisma.procurementRequest.findMany({
        include: {
            items: true,
        },
    });

    const categoryMap = new Map<string, number>();

    procurements.forEach((procurement) => {
        procurement.items.forEach((item) => {
            let category = 'Other';
            const productNameLower = item.productName.toLowerCase();

            if (productNameLower.includes('fertilizer') || productNameLower.includes('npk')) {
                category = 'Fertilizer';
            } else if (productNameLower.includes('seed')) {
                category = 'Seeds';
            } else if (productNameLower.includes('pesticide') || productNameLower.includes('roundup')) {
                category = 'Pesticide';
            } else if (productNameLower.includes('tool') || productNameLower.includes('equipment')) {
                category = 'Equipment';
            } else if (productNameLower.includes('feed')) {
                category = 'Feed';
            }

            const current = categoryMap.get(category) || 0;
            categoryMap.set(category, current + Number(item.estimatedPrice * item.quantity));
        });
    });

    const total = Array.from(categoryMap.values()).reduce((sum, val) => sum + val, 0);
    const colorMap: Record<string, string> = {
        Fertilizer: '#8884d8',
        Seeds: '#82ca9d',
        Equipment: '#ffc658',
        Pesticide: '#ff7300',
        Feed: '#8dd1e1',
        Other: '#d3d3d3',
    };

    return Array.from(categoryMap.entries())
        .map(([name, value]) => ({
            name,
            value: total > 0 ? (value / total) * 100 : 0,
            color: colorMap[name] || '#8884d8',
        }))
        .sort((a, b) => b.value - a.value);
}

/**
 * Get procurement summary by status, category, and region
 */
export async function getProcurementSummary(): Promise<ProcurementSummary> {
    const procurements = await prisma.procurementRequest.findMany({
        include: {
            farmer: {
                include: {
                    farmerProfile: {
                        select: {
                            farmState: true,
                            farmLga: true,
                        },
                    },
                },
            },
            items: true,
        },
    });

    // By Status
    const byStatus = new Map<string, { count: number; value: number }>();
    procurements.forEach((proc) => {
        const status = proc.status.toLowerCase().replace(/_/g, ' ');
        const current = byStatus.get(status) || { count: 0, value: 0 };
        byStatus.set(status, {
            count: current.count + 1,
            value: current.value + Number(proc.totalAmount),
        });
    });

    // By Category
    const byCategory = new Map<string, { count: number; value: number }>();
    procurements.forEach((proc) => {
        proc.items.forEach((item) => {
            let category = 'Other';
            const productNameLower = item.productName.toLowerCase();

            if (productNameLower.includes('fertilizer') || productNameLower.includes('npk')) {
                category = 'Fertilizer';
            } else if (productNameLower.includes('seed')) {
                category = 'Seeds';
            } else if (productNameLower.includes('pesticide') || productNameLower.includes('roundup')) {
                category = 'Pesticide';
            } else if (productNameLower.includes('tool') || productNameLower.includes('equipment')) {
                category = 'Equipment';
            } else if (productNameLower.includes('feed')) {
                category = 'Feed';
            }

            const current = byCategory.get(category) || { count: 0, value: 0 };
            byCategory.set(category, {
                count: current.count + 1,
                value: current.value + Number(item.estimatedPrice * item.quantity),
            });
        });
    });

    // By Region
    const byRegion = new Map<string, { count: number; value: number }>();
    procurements.forEach((proc) => {
        const region = proc.farmer.farmerProfile?.farmState || 'Unknown';
        const current = byRegion.get(region) || { count: 0, value: 0 };
        byRegion.set(region, {
            count: current.count + 1,
            value: current.value + Number(proc.totalAmount),
        });
    });

    return {
        byStatus: Array.from(byStatus.entries()).map(([status, data]) => ({
            status: status.charAt(0).toUpperCase() + status.slice(1),
            count: data.count,
            value: data.value,
        })),
        byCategory: Array.from(byCategory.entries()).map(([category, data]) => ({
            category,
            count: data.count,
            value: data.value,
        })),
        byRegion: Array.from(byRegion.entries()).map(([region, data]) => ({
            region,
            count: data.count,
            value: data.value,
        })),
    };
}

