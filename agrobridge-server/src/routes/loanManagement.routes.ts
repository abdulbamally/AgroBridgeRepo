// src/routes/loanRequest.routes.ts
import { Router } from "express";
import { authenticateToken } from "../middlewares/authenticateToken";
import {
  createLoanRequest,
  getAllLoanRequests,
  processLoanRequest,
  getMyLoanRequests,
  getLoanById,
  approveLoan,
  rejectLoan,
  getLoanRepayments,
  reassignLoanSupervisors,
  recordHarvestSettlement,   // ✅ FIXED: now imported
} from "../controllers/loanRequest.controller";

const router = Router();

/**
 * Loan Request Routes
 */

// Create a new loan request (Farmer only)
router.post("/", authenticateToken, createLoanRequest);

// Get current user's loan requests (Farmer only)
router.get("/mine", authenticateToken, getMyLoanRequests);

// Get loan by id (Owner or Admin)
router.get("/:id", authenticateToken, getLoanById);

// Admin: get all loan requests
router.get("/", authenticateToken, getAllLoanRequests);

// Admin: process approve/reject (generic)
router.patch("/process/:id", authenticateToken, processLoanRequest);

// Admin: approve loan (shortcut, auto-assign supervisors, generate repayment schedule)
router.post("/:id/approve", authenticateToken, approveLoan);
// Admin: reject loan 
router.post("/:id/reject", authenticateToken, rejectLoan);

// ✅ Admin: reassign supervisors (overseer, vet, insurance)
router.patch("/:id/reassign", authenticateToken, reassignLoanSupervisors);

// ✅ Get repayment schedule for a loan
router.get("/:id/repayments", authenticateToken, getLoanRepayments);

// Mark a repayment (installment) as paid (implementation pending)
router.post("/repayments/:repaymentId/pay", authenticateToken);

// ✅ Record harvest settlement (profit-sharing / Mudarabah model)
router.post("/:id/harvest", authenticateToken, recordHarvestSettlement);

export default router;
