
import { Router } from "express";
import {
  approveProcurement,
  disburseLoan,
  getFinanceDashboardStats,
  rejectDisburseLoan,
  rejectProcurement,
  createCompanyAccount,
  getApprovedLoansPendingDisbursement,
  batchDisburseLoans,
} from "../controllers/finance.controller";
import { authenticateToken } from "../middlewares/authenticateToken";
import { checkRole } from "../middlewares/checkRole";
import { UserRole } from "@prisma/client";

const router = Router();

/**
 * @route GET /api/finance/stats
 * @description Get high-level financial statistics for the admin dashboard.
 * @access Private (Admin)
 */
router.get(
  "/stats",
  authenticateToken,
  checkRole([UserRole.ADMIN, UserRole.ADMIN_LEVEL_1, UserRole.ADMIN_LEVEL_2]),
  getFinanceDashboardStats
);

/**
 * @route GET /api/finance/approved-loans
 * @description Get approved loans pending disbursement
 * @access Private (Admin)
 */
router.get(
  "/approved-loans",
  authenticateToken,
  checkRole([UserRole.ADMIN, UserRole.ADMIN_LEVEL_1]),
  getApprovedLoansPendingDisbursement
);

/**
 * @route POST /api/finance/disburse
 * @description Disburse a single loan
 * @access Private (Admin)
 */
router.post(
  "/disburse",
  authenticateToken,
  checkRole([UserRole.ADMIN, UserRole.ADMIN_LEVEL_1]),
  disburseLoan
);

/**
 * @route POST /api/finance/batch-disburse
 * @description Batch disburse multiple loans
 * @access Private (Admin)
 */
router.post(
  "/batch-disburse",
  authenticateToken,
  checkRole([UserRole.ADMIN, UserRole.ADMIN_LEVEL_1]),
  batchDisburseLoans
);

router.post("/reject-disburse", authenticateToken, checkRole([UserRole.ADMIN]), checkRole('ADMIN'), rejectDisburseLoan);
router.post("/approve-procurements", authenticateToken, checkRole([UserRole.ADMIN]), approveProcurement);
router.post("/reject-procurements", authenticateToken, checkRole([UserRole.ADMIN]), rejectProcurement);
router.post("/accounts/create", authenticateToken, checkRole([UserRole.ADMIN]), createCompanyAccount);


export default router;
