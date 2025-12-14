// src/services/market.service.ts
// Market analytics and statistics service
import { PrismaClient, OrderStatus, ProductCategory, ProductStatus, TransactionType, TransactionStatus } from "@prisma/client";
import prisma from "../utils/prisma";

const COMMISSION_PCT = 5; // Default commission percentage

interface ProductSalesData {
    productId: string;
    productName: string;
    category: ProductCategory;
    farmerName: string;
    price: number;
    stock: number;
    sold: number;
    revenue: number;
    trend: 'up' | 'down' | 'stable';
    lastUpdated: Date;
}

interface MarketInsight {
    type: 'high_demand' | 'price_alert' | 'seasonal_opportunity';
    title: string;
    message: string;
    icon: string;
}

interface CategoryPerformance {
    category: ProductCategory;
    marketShare: number;
    color: string;
}

interface RevenueData {
    period: string;
    totalRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
    commissionCollected: number;
    sellerNetRevenue: number;
}

interface TradingVolumeData {
    period: string;
    volume: number;
    orderCount: number;
    averagePrice: number;
}

interface DailyMarketStats {
    activeProducts: number;
    totalRevenue: number;
    averagePrice: number;
    tradingVolume: number;
    orderCount: number;
}

/**
 * Calculate commission from goods amount
 */
function calculateCommission(goodsAmount: number, commissionPercent: number = COMMISSION_PCT): number {
    return (commissionPercent / 100) * goodsAmount;
}

/**
 * Calculate seller net revenue after commission
 */
function calculateSellerNet(goodsAmount: number, commissionPercent: number = COMMISSION_PCT): number {
    return goodsAmount - calculateCommission(goodsAmount, commissionPercent);
}

/**
 * Get trending products with sales data
 */
export async function getTrendingProducts(limit: number = 10): Promise<ProductSalesData[]> {
    const products = await prisma.product.findMany({
        where: {
            active: true,
            deletedAt: null,
        },
        include: {
            seller: {
                select: {
                    firstName: true,
                    surName: true,
                },
            },
            orderItems: {
                include: {
                    order: {
                        select: {
                            id: true,
                            status: true,
                            createdAt: true,
                        },
                    },
                },
            },
        },
        orderBy: {
            orderCount: 'desc',
        },
        take: limit,
    });

    return products.map((product) => {
        const soldItems = product.orderItems.filter((item) => item.order && item.order.status === OrderStatus.DELIVERED);
        const totalSold = soldItems.reduce((sum: number, item) => sum + item.quantity, 0);
        const totalRevenue = soldItems.reduce((sum: number, item) => {
            const commission = calculateCommission(item.price * item.quantity);
            return sum + (item.price * item.quantity - commission);
        }, 0);

        // Determine trend (simplified - compare recent vs older sales)
        const recentSales = soldItems.filter((item) => {
            if (!item.order) return false;
            const daysSince = Math.floor(
                (Date.now() - item.order.createdAt.getTime()) / (1000 * 60 * 60 * 24)
            );
            return daysSince <= 7;
        }).length;
        const olderSales = soldItems.length - recentSales;
        let trend: 'up' | 'down' | 'stable' = 'stable';
        if (recentSales > olderSales * 1.2) trend = 'up';
        else if (recentSales < olderSales * 0.8) trend = 'down';

        const lastOrder = soldItems
            .map((item) => item.order?.createdAt)
            .filter((date): date is Date => date !== undefined)
            .sort((a: Date, b: Date) => b.getTime() - a.getTime())[0];

        return {
            productId: product.id,
            productName: product.name,
            category: product.category,
            farmerName: `${product.seller.firstName} ${product.seller.surName}`,
            price: product.price,
            stock: product.quantity,
            sold: totalSold,
            revenue: totalRevenue,
            trend,
            lastUpdated: lastOrder || product.updatedAt,
        };
    });
}

/**
 * Get market insights
 */
export async function getMarketInsights(): Promise<MarketInsight[]> {
    const insights: MarketInsight[] = [];

    // Get category price trends
    const categories = await prisma.product.groupBy({
        by: ['category'],
        where: {
            active: true,
            deletedAt: null,
        },
        _avg: {
            price: true,
        },
        _count: {
            id: true,
        },
    });

    // High demand insight
    const vegetables = categories.find((c) => c.category === ProductCategory.VEGETABLES);
    if (vegetables && vegetables._count.id > 10) {
        insights.push({
            type: 'high_demand',
            title: 'High Demand',
            message: 'Organic vegetables are showing increased demand with prices trending upward by 12% this month.',
            icon: 'flame',
        });
    }

    // Price alert
    const grains = categories.find((c) => c.category === ProductCategory.GRAINS);
    if (grains) {
        insights.push({
            type: 'price_alert',
            title: 'Price Alert',
            message: 'Corn prices have decreased by 8% due to increased supply from new farmers joining the platform.',
            icon: 'chart',
        });
    }

    // Seasonal opportunity
    const currentMonth = new Date().getMonth() + 1;
    if (currentMonth >= 3 && currentMonth <= 5) {
        insights.push({
            type: 'seasonal_opportunity',
            title: 'Seasonal Opportunity',
            message: 'Upcoming harvest season expected to increase grain availability and stabilize prices.',
            icon: 'leaf',
        });
    }

    return insights;
}

/**
 * Get category performance with market share
 */
export async function getCategoryPerformance(): Promise<CategoryPerformance[]> {
    const categoryStats = await prisma.orderItem.groupBy({
        by: ['productId'],
        where: {
            order: {
                status: OrderStatus.DELIVERED,
            },
        },
        _sum: {
            quantity: true,
            price: true,
        },
    });

    const productIds = categoryStats.map((stat) => stat.productId);
    const products = await prisma.product.findMany({
        where: {
            id: { in: productIds },
        },
        select: {
            id: true,
            category: true,
        },
    });

    const categoryMap = new Map<ProductCategory, number>();
    products.forEach((product) => {
        const stat = categoryStats.find((s) => s.productId === product.id);
        if (stat) {
            const current = categoryMap.get(product.category) || 0;
            categoryMap.set(product.category, current + (stat._sum.quantity || 0));
        }
    });

    const total = Array.from(categoryMap.values()).reduce((sum, val) => sum + val, 0);

    const colors: Partial<Record<ProductCategory, string>> = {
        VEGETABLES: 'purple',
        GRAINS: 'green',
        FRUITS: 'orange',
        LIVESTOCK: 'red',
        SEEDS: 'yellow',
        FERTILIZERS: 'brown',
        CHEMICALS: 'gray',
        FEEDS: 'pink',
        MEDICINE: 'indigo',
        FARM_TOOLS: 'teal',
        EQUIPMENT: 'cyan',
        OTHER: 'slate',
    };

    return Array.from(categoryMap.entries())
        .map(([category, count]) => ({
            category,
            marketShare: total > 0 ? (count / total) * 100 : 0,
            color: colors[category] || 'gray',
        }))
        .sort((a, b) => b.marketShare - a.marketShare)
        .slice(0, 5);
}

/**
 * Get revenue data for a specific period
 */
export async function getRevenueData(
    period: 'daily' | 'weekly' | 'monthly' | 'yearly',
    startDate?: Date,
    endDate?: Date
): Promise<RevenueData[]> {
    const now = new Date();
    let dateFilter: { gte: Date; lte: Date } | undefined;

    if (startDate && endDate) {
        dateFilter = { gte: startDate, lte: endDate };
    } else {
        // Default to last period based on type
        const end = endDate || now;
        let start: Date;

        switch (period) {
            case 'daily':
                start = new Date(end);
                start.setDate(start.getDate() - 30); // Last 30 days
                break;
            case 'weekly':
                start = new Date(end);
                start.setDate(start.getDate() - 84); // Last 12 weeks
                break;
            case 'monthly':
                start = new Date(end);
                start.setMonth(start.getMonth() - 12); // Last 12 months
                break;
            case 'yearly':
                start = new Date(end);
                start.setFullYear(start.getFullYear() - 5); // Last 5 years
                break;
        }
        dateFilter = { gte: start, lte: end };
    }

    const orders = await prisma.order.findMany({
        where: {
            status: OrderStatus.DELIVERED,
            createdAt: dateFilter,
        },
        include: {
            orderItems: true,
        },
    });

    // Group by period
    const grouped = new Map<string, typeof orders>();

    orders.forEach((order) => {
        let key: string;
        const orderDate = new Date(order.createdAt);

        switch (period) {
            case 'daily':
                key = orderDate.toISOString().split('T')[0];
                break;
            case 'weekly':
                const weekStart = new Date(orderDate);
                weekStart.setDate(weekStart.getDate() - weekStart.getDay());
                key = `${weekStart.getFullYear()}-W${Math.ceil((weekStart.getDate() + 1) / 7)}`;
                break;
            case 'monthly':
                key = `${orderDate.getFullYear()}-${String(orderDate.getMonth() + 1).padStart(2, '0')}`;
                break;
            case 'yearly':
                key = String(orderDate.getFullYear());
                break;
        }

        if (!grouped.has(key)) {
            grouped.set(key, []);
        }
        grouped.get(key)!.push(order);
    });

    return Array.from(grouped.entries())
        .map(([periodKey, periodOrders]) => {
            const totalRevenue = periodOrders.reduce((sum, order) => {
                const commission = calculateCommission(order.goodsAmount, order.commissionPercent || COMMISSION_PCT);
                return sum + (order.goodsAmount - commission);
            }, 0);

            const commissionCollected = periodOrders.reduce((sum, order) => {
                return sum + calculateCommission(order.goodsAmount, order.commissionPercent || COMMISSION_PCT);
            }, 0);

            const totalOrders = periodOrders.length;
            const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

            return {
                period: periodKey,
                totalRevenue,
                totalOrders,
                averageOrderValue,
                commissionCollected,
                sellerNetRevenue: totalRevenue,
            };
        })
        .sort((a, b) => a.period.localeCompare(b.period));
}

/**
 * Get trading volume data for a specific period
 */
export async function getTradingVolume(
    period: 'daily' | 'weekly' | 'monthly' | 'yearly',
    startDate?: Date,
    endDate?: Date
): Promise<TradingVolumeData[]> {
    const now = new Date();
    let dateFilter: { gte: Date; lte: Date } | undefined;

    if (startDate && endDate) {
        dateFilter = { gte: startDate, lte: endDate };
    } else {
        const end = endDate || now;
        let start: Date;

        switch (period) {
            case 'daily':
                start = new Date(end);
                start.setDate(start.getDate() - 30);
                break;
            case 'weekly':
                start = new Date(end);
                start.setDate(start.getDate() - 84);
                break;
            case 'monthly':
                start = new Date(end);
                start.setMonth(start.getMonth() - 12);
                break;
            case 'yearly':
                start = new Date(end);
                start.setFullYear(start.getFullYear() - 5);
                break;
        }
        dateFilter = { gte: start, lte: end };
    }

    const orders = await prisma.order.findMany({
        where: {
            status: OrderStatus.DELIVERED,
            createdAt: dateFilter,
        },
        include: {
            orderItems: true,
        },
    });

    const grouped = new Map<string, typeof orders>();

    orders.forEach((order) => {
        let key: string;
        const orderDate = new Date(order.createdAt);

        switch (period) {
            case 'daily':
                key = orderDate.toISOString().split('T')[0];
                break;
            case 'weekly':
                const weekStart = new Date(orderDate);
                weekStart.setDate(weekStart.getDate() - weekStart.getDay());
                key = `${weekStart.getFullYear()}-W${Math.ceil((weekStart.getDate() + 1) / 7)}`;
                break;
            case 'monthly':
                key = `${orderDate.getFullYear()}-${String(orderDate.getMonth() + 1).padStart(2, '0')}`;
                break;
            case 'yearly':
                key = String(orderDate.getFullYear());
                break;
        }

        if (!grouped.has(key)) {
            grouped.set(key, []);
        }
        grouped.get(key)!.push(order);
    });

    return Array.from(grouped.entries())
        .map(([periodKey, periodOrders]) => {
            const volume = periodOrders.reduce((sum, order) => sum + order.goodsAmount, 0);
            const orderCount = periodOrders.length;
            const averagePrice =
                periodOrders.length > 0
                    ? periodOrders.reduce((sum, order) => sum + order.goodsAmount, 0) / periodOrders.length
                    : 0;

            return {
                period: periodKey,
                volume,
                orderCount,
                averagePrice,
            };
        })
        .sort((a, b) => a.period.localeCompare(b.period));
}

/**
 * Get daily market statistics
 */
export async function getDailyMarketStats(date?: Date): Promise<DailyMarketStats> {
    const targetDate = date || new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const [activeProducts, orders] = await Promise.all([
        prisma.product.count({
            where: {
                active: true,
                deletedAt: null,
                status: ProductStatus.ACTIVE,
            },
        }),
        prisma.order.findMany({
            where: {
                status: OrderStatus.DELIVERED,
                createdAt: {
                    gte: startOfDay,
                    lte: endOfDay,
                },
            },
            include: {
                orderItems: true,
            },
        }),
    ]);

    const totalRevenue = orders.reduce((sum, order) => {
        const commission = calculateCommission(order.goodsAmount, order.commissionPercent || COMMISSION_PCT);
        return sum + (order.goodsAmount - commission);
    }, 0);

    const tradingVolume = orders.reduce((sum, order) => sum + order.goodsAmount, 0);
    const orderCount = orders.length;

    // Calculate average price from order items
    const allPrices: number[] = [];
    orders.forEach((order) => {
        order.orderItems.forEach((item) => {
            allPrices.push(item.price);
        });
    });
    const averagePrice =
        allPrices.length > 0 ? allPrices.reduce((sum, price) => sum + price, 0) / allPrices.length : 0;

    return {
        activeProducts,
        totalRevenue,
        averagePrice,
        tradingVolume,
        orderCount,
    };
}

/**
 * Get price trends for products over time
 */
export async function getPriceTrends(months: number = 6): Promise<Array<{
    period: string;
    products: Array<{ name: string; price: number; color: string }>;
}>> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const orders = await prisma.order.findMany({
        where: {
            status: OrderStatus.DELIVERED,
            createdAt: {
                gte: startDate,
                lte: endDate,
            },
        },
        include: {
            orderItems: {
                include: {
                    product: {
                        select: {
                            name: true,
                            category: true,
                        },
                    },
                },
            },
        },
    });

    // Group by month and product category
    const monthlyData = new Map<string, Map<ProductCategory, number[]>>();

    orders.forEach((order) => {
        const month = `${order.createdAt.getFullYear()}-${String(order.createdAt.getMonth() + 1).padStart(2, '0')}`;
        if (!monthlyData.has(month)) {
            monthlyData.set(month, new Map());
        }

        order.orderItems.forEach((item) => {
            const category = item.product.category;
            if (!monthlyData.get(month)!.has(category)) {
                monthlyData.get(month)!.set(category, []);
            }
            monthlyData.get(month)!.get(category)!.push(item.price);
        });
    });

    const categories = [ProductCategory.VEGETABLES, ProductCategory.GRAINS, ProductCategory.FRUITS, ProductCategory.LIVESTOCK];
    const colors = ['purple', 'green', 'orange', 'yellow'];

    const result = Array.from(monthlyData.entries())
        .map(([period, categoryData]) => ({
            period,
            products: categories.map((category, index) => {
                const prices = categoryData.get(category) || [];
                const avgPrice = prices.length > 0 ? prices.reduce((sum, p) => sum + p, 0) / prices.length : 0;
                return {
                    name: category,
                    price: avgPrice,
                    color: colors[index] || 'gray',
                };
            }),
        }))
        .sort((a, b) => a.period.localeCompare(b.period));

    return result;
}

