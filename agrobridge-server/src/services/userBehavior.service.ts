// src/services/userBehavior.service.ts
// Service to track and analyze user behavior for recommendations

import prisma from '../utils/prisma';

export class UserBehaviorService {
    /**
     * Track when a user views a product
     */
    async trackProductView(userId: string, productId: string, durationMs?: number) {
        try {
            // Create or update view record
            await prisma.productView.create({
                data: {
                    userId,
                    productId,
                    durationMs: durationMs || null,
                },
            });

            // Increment product views count
            await prisma.product.update({
                where: { id: productId },
                data: { viewsCount: { increment: 1 } },
            });
        } catch (error) {
            console.error('Error tracking product view:', error);
            // Don't throw - behavior tracking shouldn't break the app
        }
    }

    /**
     * Track when a user clicks/interacts with a product
     */
    async trackProductClick(userId: string, productId: string, action: string) {
        try {
            await prisma.productClick.create({
                data: {
                    userId,
                    productId,
                    action, // "view_details", "contact_seller", "save", "add_to_cart", etc.
                },
            });

            // Increment product clicks count
            await prisma.product.update({
                where: { id: productId },
                data: { viewsCount: { increment: 1 } },
            });
        } catch (error) {
            console.error('Error tracking product click:', error);
        }
    }

    /**
     * Track user search queries
     */
    async trackSearch(userId: string, query: string, filters?: any) {
        try {
            await prisma.userSearch.create({
                data: {
                    userId,
                    query,
                    results: filters ? JSON.parse(JSON.stringify(filters)) : null,
                },
            });
        } catch (error) {
            console.error('Error tracking search:', error);
        }
    }

    /**
     * Toggle favorite/saved product
     */
    async toggleFavorite(userId: string, productId: string): Promise<{ isFavorite: boolean }> {
        try {
            // Check if already saved
            const existing = await prisma.savedProduct.findUnique({
                where: {
                    userId_productId: {
                        userId,
                        productId,
                    },
                },
            });

            if (existing) {
                // Remove from favorites
                await prisma.savedProduct.delete({
                    where: {
                        userId_productId: {
                            userId,
                            productId,
                        },
                    },
                });

                // Track the action
                await this.trackProductClick(userId, productId, 'unfavorite');

                return { isFavorite: false };
            } else {
                // Add to favorites
                await prisma.savedProduct.create({
                    data: {
                        userId,
                        productId,
                    },
                });

                // Track the action
                await this.trackProductClick(userId, productId, 'favorite');

                return { isFavorite: true };
            }
        } catch (error) {
            console.error('Error toggling favorite:', error);
            throw error;
        }
    }

    /**
     * Check if a product is favorited by user
     */
    async isFavorite(userId: string, productId: string): Promise<boolean> {
        try {
            const saved = await prisma.savedProduct.findUnique({
                where: {
                    userId_productId: {
                        userId,
                        productId,
                    },
                },
            });
            return !!saved;
        } catch (error) {
            console.error('Error checking favorite:', error);
            return false;
        }
    }

    /**
     * Get user's favorite products
     */
    async getUserFavorites(userId: string) {
        try {
            return await prisma.savedProduct.findMany({
                where: { userId },
                include: {
                    product: {
                        include: {
                            seller: {
                                select: {
                                    id: true,
                                    firstName: true,
                                    surName: true,
                                    rating: true,
                                },
                            },
                            imageUrls: {
                                select: {
                                    id: true,
                                },
                            },
                        },
                    },
                },
                orderBy: { savedAt: 'desc' },
            });
        } catch (error) {
            console.error('Error getting favorites:', error);
            return [];
        }
    }

    /**
     * Track page view (for analytics)
     */
    async trackPageView(userId: string, page: string, metadata?: any) {
        try {
            // You could create a PageView model if needed
            // For now, we'll track it as a search with special format
            await prisma.userSearch.create({
                data: {
                    userId,
                    query: `page_view:${page}`,
                    results: metadata ? JSON.parse(JSON.stringify(metadata)) : null,
                },
            });
        } catch (error) {
            console.error('Error tracking page view:', error);
        }
    }

    /**
     * Get user behavior summary for recommendations
     */
    async getUserBehaviorSummary(userId: string) {
        try {
            const [views, searches, favorites, clicks] = await Promise.all([
                prisma.productView.count({
                    where: {
                        userId,
                        viewedAt: {
                            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
                        },
                    },
                }),
                prisma.userSearch.count({
                    where: {
                        userId,
                        searchedAt: {
                            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
                        },
                    },
                }),
                prisma.savedProduct.count({
                    where: { userId },
                }),
                prisma.productClick.count({
                    where: {
                        userId,
                        clickedAt: {
                            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
                        },
                    },
                }),
            ]);

            return {
                views,
                searches,
                favorites,
                clicks,
            };
        } catch (error) {
            console.error('Error getting behavior summary:', error);
            return {
                views: 0,
                searches: 0,
                favorites: 0,
                clicks: 0,
            };
        }
    }
}

export const userBehaviorService = new UserBehaviorService();

