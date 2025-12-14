// src/controllers/recommendation.controller.ts
import { Response } from 'express';
import { CustomRequest } from '../middlewares/authenticateToken';
import { RecommendationService } from '../services/recommendation.service';
import { userBehaviorService } from '../services/userBehavior.service';
import prisma from '../utils/prisma';

const recommendationService = new RecommendationService();

/**
 * Get personalized product recommendations
 */
export const getRecommendations = async (req: CustomRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { page = 1, limit = 20 } = req.query;

        const timeline = await recommendationService.getPersonalizedTimeline(
            req.user.id,
            parseInt(page as string),
            parseInt(limit as string)
        );

        // Get user's favorite status for each product
        const productIds = timeline.products.map((p: any) => p.id);
        const favorites = await prisma.savedProduct.findMany({
            where: {
                userId: req.user.id,
                productId: { in: productIds },
            },
        });

        const favoriteSet = new Set(favorites.map(f => f.productId));

        // Add favorite status to products
        const productsWithFavorites = timeline.products.map((product: any) => ({
            ...product,
            isFavorite: favoriteSet.has(product.id),
        }));

        res.json({
            ...timeline,
            products: productsWithFavorites,
        });
    } catch (error: any) {
        console.error('Error getting recommendations:', error);
        res.status(500).json({ error: 'Failed to load recommendations', message: error.message });
    }
};

/**
 * Toggle favorite product
 */
export const toggleFavorite = async (req: CustomRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { productId } = req.body;

        if (!productId) {
            return res.status(400).json({ error: 'Product ID is required' });
        }

        const result = await userBehaviorService.toggleFavorite(req.user.id, productId);

        res.json(result);
    } catch (error: any) {
        console.error('Error toggling favorite:', error);
        res.status(500).json({ error: 'Failed to toggle favorite', message: error.message });
    }
};

/**
 * Get user's favorite products
 */
export const getFavorites = async (req: CustomRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const favorites = await userBehaviorService.getUserFavorites(req.user.id);

        res.json({
            success: true,
            favorites: favorites.map(f => ({
                ...f.product,
                savedAt: f.savedAt,
            })),
        });
    } catch (error: any) {
        console.error('Error getting favorites:', error);
        res.status(500).json({ error: 'Failed to get favorites', message: error.message });
    }
};

/**
 * Track product view
 */
export const trackProductView = async (req: CustomRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { productId, durationMs } = req.body;

        if (!productId) {
            return res.status(400).json({ error: 'Product ID is required' });
        }

        await userBehaviorService.trackProductView(req.user.id, productId, durationMs);

        res.json({ success: true });
    } catch (error: any) {
        console.error('Error tracking view:', error);
        res.status(500).json({ error: 'Failed to track view', message: error.message });
    }
};

/**
 * Track product click/interaction
 */
export const trackProductClick = async (req: CustomRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { productId, action } = req.body;

        if (!productId || !action) {
            return res.status(400).json({ error: 'Product ID and action are required' });
        }

        await userBehaviorService.trackProductClick(req.user.id, productId, action);

        res.json({ success: true });
    } catch (error: any) {
        console.error('Error tracking click:', error);
        res.status(500).json({ error: 'Failed to track click', message: error.message });
    }
};

/**
 * Track search query
 */
export const trackSearch = async (req: CustomRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { query, filters } = req.body;

        if (!query) {
            return res.status(400).json({ error: 'Search query is required' });
        }

        await userBehaviorService.trackSearch(req.user.id, query, filters);

        res.json({ success: true });
    } catch (error: any) {
        console.error('Error tracking search:', error);
        res.status(500).json({ error: 'Failed to track search', message: error.message });
    }
};

