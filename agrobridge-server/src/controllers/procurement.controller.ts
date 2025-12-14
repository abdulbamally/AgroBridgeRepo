import { Response } from "express";
import { CustomRequest } from "../middlewares/authenticateToken";
import { UserRole, ProcurementStatus } from "@prisma/client";
import {
    createProcurement,
    deleteProcurement,
    getProcurementStats,
    getAllProcurements,
    getMonthlyProcurementTrends,
    getCategoryDistribution,
    getProcurementSummary,
    searchProcurement,
    disburseProcurement,
    declineProcurement,
    batchProcessApprovedProcurements,
} from "../services/procurement.service";
import prisma from "../utils/prisma";
import { logAudit } from "../services/audit.service";

/**
 * Management/Admin spends from farmer's unwithdrawable balance
 */
export async function preapareProcurement(req: CustomRequest, res: Response) {

}
export async function preapareRemoveProcurement(req: CustomRequest, res: Response) {

}

/**
 * Get procurement statistics
 */
export const getProcurementStatsController = async (req: CustomRequest, res: Response) => {
    try {
        const stats = await getProcurementStats();
        return res.status(200).json({
            success: true,
            data: stats,
        });
    } catch (error: any) {
        console.error("Error fetching procurement stats:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch procurement statistics",
            error: error.message,
        });
    }
};

/**
 * Get all procurements
 */
export const getAllProcurementsController = async (req: CustomRequest, res: Response) => {
    try {
        const procurements = await getAllProcurements();
        return res.status(200).json({
            success: true,
            data: procurements,
        });
    } catch (error: any) {
        console.error("Error fetching procurements:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch procurements",
            error: error.message,
        });
    }
};

/**
 * Get monthly procurement trends
 */
export const getMonthlyProcurementTrendsController = async (req: CustomRequest, res: Response) => {
    try {
        const months = req.query.months ? parseInt(req.query.months as string) : 6;
        const trends = await getMonthlyProcurementTrends(months);
        return res.status(200).json({
            success: true,
            data: trends,
        });
    } catch (error: any) {
        console.error("Error fetching monthly procurement trends:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch monthly procurement trends",
            error: error.message,
        });
    }
};

/**
 * Get category distribution
 */
export const getCategoryDistributionController = async (req: CustomRequest, res: Response) => {
    try {
        const distribution = await getCategoryDistribution();
        return res.status(200).json({
            success: true,
            data: distribution,
        });
    } catch (error: any) {
        console.error("Error fetching category distribution:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch category distribution",
            error: error.message,
        });
    }
};

/**
 * Get procurement summary
 */
export const getProcurementSummaryController = async (req: CustomRequest, res: Response) => {
    try {
        const summary = await getProcurementSummary();
        return res.status(200).json({
            success: true,
            data: summary,
        });
    } catch (error: any) {
        console.error("Error fetching procurement summary:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch procurement summary",
            error: error.message,
        });
    }
};

/**
 * Search procurement by ID or farmer email
 */
export const searchProcurementController = async (req: CustomRequest, res: Response) => {
    try {
        const { searchTerm } = req.query;

        if (!searchTerm || typeof searchTerm !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Search term is required',
            });
        }

        const procurement = await searchProcurement(searchTerm);

        if (!procurement) {
            return res.status(404).json({
                success: false,
                message: 'Procurement not found',
            });
        }

        return res.status(200).json({
            success: true,
            data: procurement,
        });
    } catch (error: any) {
        console.error('Error searching procurement:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to search procurement',
            error: error.message,
        });
    }
};

/**
 * Disburse/Approve a procurement
 */
export const disburseProcurementController = async (req: CustomRequest, res: Response) => {
    try {
        const { procurementId } = req.body;
        const { id: userId, role } = req.user ?? {};

        if (!userId || !role) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized',
            });
        }

        if (!procurementId) {
            return res.status(400).json({
                success: false,
                message: 'Procurement ID is required',
            });
        }

        const result = await disburseProcurement(procurementId, userId, role);

        await logAudit({
            userId,
            role,
            action: 'DISBURSE_PROCUREMENT',
            details: {
                procurementId,
                disbursedAmount: result.disbursedAmount,
                farmerId: result.procurement.farmerId,
            },
        });

        return res.status(200).json({
            success: true,
            message: 'Procurement disbursed successfully',
            data: result,
        });
    } catch (error: any) {
        console.error('Error disbursing procurement:', error);
        return res.status(400).json({
            success: false,
            message: error.message || 'Failed to disburse procurement',
            error: error.message,
        });
    }
};

/**
 * Decline/Reject a procurement
 */
export const declineProcurementController = async (req: CustomRequest, res: Response) => {
    try {
        const { procurementId, reason } = req.body;
        const { id: userId, role } = req.user ?? {};

        if (!userId || !role) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized',
            });
        }

        if (!procurementId) {
            return res.status(400).json({
                success: false,
                message: 'Procurement ID is required',
            });
        }

        const result = await declineProcurement(procurementId, reason);

        await logAudit({
            userId,
            role,
            action: 'DECLINE_PROCUREMENT',
            details: {
                procurementId,
                reason: result.reason,
            },
        });

        return res.status(200).json({
            success: true,
            message: 'Procurement declined successfully',
            data: result,
        });
    } catch (error: any) {
        console.error('Error declining procurement:', error);
        return res.status(400).json({
            success: false,
            message: error.message || 'Failed to decline procurement',
            error: error.message,
        });
    }
};

/**
 * Batch process all approved procurements
 */
export const batchProcessApprovedProcurementsController = async (req: CustomRequest, res: Response) => {
    try {
        const { id: userId, role } = req.user ?? {};

        if (!userId || !role) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized',
            });
        }

        const result = await batchProcessApprovedProcurements(userId, role);

        await logAudit({
            userId,
            role,
            action: 'BATCH_PROCESS_PROCUREMENTS',
            details: {
                processed: result.processed,
                failed: result.failed,
                totalAmount: result.totalAmount,
            },
        });

        return res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error: any) {
        console.error('Error batch processing procurements:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to batch process procurements',
            error: error.message,
        });
    }
};
