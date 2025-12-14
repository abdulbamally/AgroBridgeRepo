import { Router } from "express";
import {
    preapareProcurement,
    preapareRemoveProcurement,
    getProcurementStatsController,
    getAllProcurementsController,
    getMonthlyProcurementTrendsController,
    getCategoryDistributionController,
    getProcurementSummaryController,
    batchProcessApprovedProcurementsController,
    declineProcurementController,
    disburseProcurementController,
    searchProcurementController,
} from "../controllers/procurement.controller";
import { authenticateToken } from "../middlewares/authenticateToken";

const router = Router();

/**
 * Procurement Routes
 * Management/Admin spends from farmer's unwithdrawable balance
 */
router.post('/create-procurement', authenticateToken, preapareProcurement);
router.post('/delete-procurement', authenticateToken, preapareRemoveProcurement);

/**
 * @route GET /api/procurements/stats
 * @description Get procurement statistics
 * @access Protected
 */
router.get('/stats', authenticateToken, getProcurementStatsController);

/**
 * @route GET /api/procurements/all
 * @description Get all procurement requests
 * @access Protected
 */
router.get('/all', authenticateToken, getAllProcurementsController);

/**
 * @route GET /api/procurements/trends
 * @description Get monthly procurement trends
 * @access Protected
 */
router.get('/trends', authenticateToken, getMonthlyProcurementTrendsController);

/**
 * @route GET /api/procurements/categories
 * @description Get category distribution
 * @access Protected
 */
router.get('/categories', authenticateToken, getCategoryDistributionController);

/**
 * @route GET /api/procurements/summary
 * @description Get procurement summary by status, category, and region
 * @access Protected
 */
router.get('/summary', authenticateToken, getProcurementSummaryController);

/**
 * @route GET /api/procurements/search
 * @description Search procurement by ID or farmer email
 * @access Protected
 */
router.get('/search', authenticateToken, searchProcurementController);

/**
 * @route POST /api/procurements/disburse
 * @description Disburse/Approve a procurement
 * @access Protected (Admin)
 */
router.post('/disburse', authenticateToken, disburseProcurementController);

/**
 * @route POST /api/procurements/decline
 * @description Decline/Reject a procurement
 * @access Protected (Admin)
 */
router.post('/decline', authenticateToken, declineProcurementController);

/**
 * @route POST /api/procurements/batch-process
 * @description Batch process all approved procurements
 * @access Protected (Admin)
 */
router.post('/batch-process', authenticateToken, batchProcessApprovedProcurementsController);

export default router;
