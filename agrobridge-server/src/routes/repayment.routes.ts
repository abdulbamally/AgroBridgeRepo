// src/routes/repayment.routes.ts
import { Router } from "express";
import { authenticateToken } from "../middlewares/authenticateToken";
import { getRepaymentSchedule, payInstallment } from "../controllers/repayment.controller";

const router = Router();

/**
 * @route GET /repayments/:loanRequestId
 * @desc Get repayment schedule for a loan
 */
router.get("/:loanRequestId", authenticateToken, getRepaymentSchedule);

/**
 * @route POST /repayments/schedules/:scheduleId/pay
 * @desc Pay a specific installment
 */
router.post("/schedules/:scheduleId/pay", authenticateToken, payInstallment);

export default router;
