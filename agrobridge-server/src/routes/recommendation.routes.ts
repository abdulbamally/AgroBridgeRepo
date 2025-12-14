// src/routes/recommendation.routes.ts
import { Router } from 'express';
import { authenticateToken } from '../middlewares/authenticateToken';
import {
    getRecommendations,
    toggleFavorite,
    getFavorites,
    trackProductView,
    trackProductClick,
    trackSearch,
} from '../controllers/recommendation.controller';

const router = Router();

/**
 * @route GET /api/recommendations
 * @description Get personalized product recommendations
 * @access Protected
 */
router.get('/', authenticateToken, getRecommendations);

/**
 * @route POST /api/recommendations/favorite
 * @description Toggle favorite status for a product
 * @access Protected
 */
router.post('/favorite', authenticateToken, toggleFavorite);

/**
 * @route GET /api/recommendations/favorites
 * @description Get user's favorite products
 * @access Protected
 */
router.get('/favorites', authenticateToken, getFavorites);

/**
 * @route POST /api/recommendations/track-view
 * @description Track when a user views a product
 * @access Protected
 */
router.post('/track-view', authenticateToken, trackProductView);

/**
 * @route POST /api/recommendations/track-click
 * @description Track when a user clicks/interacts with a product
 * @access Protected
 */
router.post('/track-click', authenticateToken, trackProductClick);

/**
 * @route POST /api/recommendations/track-search
 * @description Track user search queries
 * @access Protected
 */
router.post('/track-search', authenticateToken, trackSearch);

export default router;

