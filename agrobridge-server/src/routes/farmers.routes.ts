import { Router } from "express";
import { authenticateToken } from "../middlewares/authenticateToken";
import { checkRole } from "../middlewares/checkRole";
import { UserRole } from "@prisma/client";
import {
    getFarmerStats,
    getAllFarmers,
    getFarmerById,
} from "../controllers/farmer.controller";

const router = Router();

/**
 * @route GET /api/farmers/stats
 * @description Get farmer statistics (total farmers, active farmers, avg repayment rate, total loans value)
 * @access Protected (Admin)
 */
router.get(
    "/stats",
    authenticateToken,
    checkRole([UserRole.ADMIN, UserRole.ADMIN_LEVEL_1, UserRole.ADMIN_LEVEL_2, UserRole.ADMIN_LEVEL_3]),
    getFarmerStats
);

/**
 * @route GET /api/farmers
 * @description Get all farmers with filtering and search
 * @access Protected (Admin)
 */
router.get(
    "/",
    authenticateToken,
    checkRole([UserRole.ADMIN, UserRole.ADMIN_LEVEL_1, UserRole.ADMIN_LEVEL_2, UserRole.ADMIN_LEVEL_3]),
    getAllFarmers
);

/**
 * @route GET /api/farmers/:id
 * @description Get single farmer details by ID
 * @access Protected (Admin)
 */
router.get(
    "/:id",
    authenticateToken,
    checkRole([UserRole.ADMIN, UserRole.ADMIN_LEVEL_1, UserRole.ADMIN_LEVEL_2, UserRole.ADMIN_LEVEL_3]),
    getFarmerById
);

export default router;

