// src/controllers/market.controller.ts
import { Response } from "express";
import { CustomRequest } from "../middlewares/authenticateToken";
import {
    getTrendingProducts,
    getMarketInsights,
    getCategoryPerformance,
    getRevenueData,
    getTradingVolume,
    getDailyMarketStats,
    getPriceTrends,
} from "../services/market.service";

/**
 * Get trending products
 */
export const getTrendingProductsController = async (req: CustomRequest, res: Response) => {
    try {
        const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
        const products = await getTrendingProducts(limit);

        return res.status(200).json({
            success: true,
            data: products,
        });
    } catch (error: any) {
        console.error("Error fetching trending products:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch trending products",
            error: error.message,
        });
    }
};

/**
 * Get market insights
 */
export const getMarketInsightsController = async (req: CustomRequest, res: Response) => {
    try {
        const insights = await getMarketInsights();

        return res.status(200).json({
            success: true,
            data: insights,
        });
    } catch (error: any) {
        console.error("Error fetching market insights:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch market insights",
            error: error.message,
        });
    }
};

/**
 * Get category performance
 */
export const getCategoryPerformanceController = async (req: CustomRequest, res: Response) => {
    try {
        const categories = await getCategoryPerformance();

        return res.status(200).json({
            success: true,
            data: categories,
        });
    } catch (error: any) {
        console.error("Error fetching category performance:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch category performance",
            error: error.message,
        });
    }
};

/**
 * Get revenue data
 */
export const getRevenueDataController = async (req: CustomRequest, res: Response) => {
    try {
        const period = (req.query.period as "daily" | "weekly" | "monthly" | "yearly") || "monthly";
        const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
        const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

        const revenueData = await getRevenueData(period, startDate, endDate);

        return res.status(200).json({
            success: true,
            data: revenueData,
        });
    } catch (error: any) {
        console.error("Error fetching revenue data:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch revenue data",
            error: error.message,
        });
    }
};

/**
 * Get trading volume
 */
export const getTradingVolumeController = async (req: CustomRequest, res: Response) => {
    try {
        const period = (req.query.period as "daily" | "weekly" | "monthly" | "yearly") || "monthly";
        const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
        const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

        const volumeData = await getTradingVolume(period, startDate, endDate);

        return res.status(200).json({
            success: true,
            data: volumeData,
        });
    } catch (error: any) {
        console.error("Error fetching trading volume:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch trading volume",
            error: error.message,
        });
    }
};

/**
 * Get daily market statistics
 */
export const getDailyMarketStatsController = async (req: CustomRequest, res: Response) => {
    try {
        const date = req.query.date ? new Date(req.query.date as string) : undefined;
        const stats = await getDailyMarketStats(date);

        return res.status(200).json({
            success: true,
            data: stats,
        });
    } catch (error: any) {
        console.error("Error fetching daily market stats:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch daily market stats",
            error: error.message,
        });
    }
};

/**
 * Get price trends
 */
export const getPriceTrendsController = async (req: CustomRequest, res: Response) => {
    try {
        const months = req.query.months ? parseInt(req.query.months as string) : 6;
        const trends = await getPriceTrends(months);

        return res.status(200).json({
            success: true,
            data: trends,
        });
    } catch (error: any) {
        console.error("Error fetching price trends:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch price trends",
            error: error.message,
        });
    }
};

