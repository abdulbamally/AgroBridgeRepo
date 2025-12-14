// src/routes/market.routes.ts
import { Router } from "express";
import { authenticateToken } from "../middlewares/authenticateToken";
import {
    getTrendingProductsController,
    getMarketInsightsController,
    getCategoryPerformanceController,
    getRevenueDataController,
    getTradingVolumeController,
    getDailyMarketStatsController,
    getPriceTrendsController,
} from "../controllers/market.controller";

const router = Router();

/**
 * @route GET /api/market/trending-products
 * @description Get trending products with sales data
 * @access Protected
 */
router.get("/trending-products", authenticateToken, getTrendingProductsController);

/**
 * @route GET /api/market/insights
 * @description Get market insights and alerts
 * @access Protected
 */
router.get("/insights", authenticateToken, getMarketInsightsController);

/**
 * @route GET /api/market/categories
 * @description Get category performance with market share
 * @access Protected
 */
router.get("/categories", authenticateToken, getCategoryPerformanceController);

/**
 * @route GET /api/market/revenue
 * @description Get revenue data for a period (daily, weekly, monthly, yearly)
 * @access Protected
 */
router.get("/revenue", authenticateToken, getRevenueDataController);

/**
 * @route GET /api/market/trading-volume
 * @description Get trading volume data for a period
 * @access Protected
 */
router.get("/trading-volume", authenticateToken, getTradingVolumeController);

/**
 * @route GET /api/market/daily-stats
 * @description Get daily market statistics (active products, revenue, average price, trading volume)
 * @access Protected
 */
router.get("/daily-stats", authenticateToken, getDailyMarketStatsController);

/**
 * @route GET /api/market/price-trends
 * @description Get price trends over time
 * @access Protected
 */
router.get("/price-trends", authenticateToken, getPriceTrendsController);

export default router;

