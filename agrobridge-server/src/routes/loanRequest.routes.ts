// src/routes/loanRequest.routes.ts
import { Router } from "express";
import { authenticateToken } from "../middlewares/authenticateToken";
import { checkRole } from "../middlewares/checkRole";
import {
  createLoanRequest,
  getAllLoanRequests,
  processLoanRequest,
  getMyLoanRequests,
  getLoanDetails,
  updateAndProcessLoan,
  getLoanRepayments,
  reassignLoanSupervisors,
  recordHarvestSettlement,
  getLoanStats,
  searchLoansByContact,
  approveLoan,     // ✅ ADMIN_LEVEL_2 & LEVEL_3 approve loan (no disbursement)
  rejectLoan,      // ✅ ADMIN_LEVEL_1 or LEVEL_2 reject loan
} from "../controllers/loanRequest.controller";
import { disburseLoan, rejectDisburseLoan } from "../controllers/finance.controller";


const router = Router();

/**
 * Loan Request Routes
 * ------------------------------------------------------
 * Farmers: request loans, view their own loans
 * Admins: approve, reject, reassign supervisors, disburse
 * ------------------------------------------------------
 */

// ✅ Farmer: create a new loan request
router.post("/", authenticateToken, createLoanRequest);

// ✅ Admin: loan statistics (requires authentication; role check is inside controller)
router.get("/stats", authenticateToken, getLoanStats);
router.get("/search", searchLoansByContact);



// ✅ Farmer: get current user's loan requests
router.get("/mine", authenticateToken, getMyLoanRequests);

// ✅ Farmer/Admin: get loan by id
router.get("/:id", authenticateToken, getLoanDetails);

// ✅ Admin: get all loan requests
router.get("/", authenticateToken, checkRole('ADMIN'), getAllLoanRequests);

// ✅ Step 1: Admin Level 2, 3, or ADMIN approves loan (status → APPROVED_PENDING_DISBURSEMENT)
router.patch("/:id/approve", authenticateToken, checkRole(['ADMIN', 'ADMIN_LEVEL_2', 'ADMIN_LEVEL_3']), approveLoan);
// ✅ Step 1: Admin Level 1, 2, or ADMIN rejects loan (status → rejected)
router.patch("/:id/reject", authenticateToken, checkRole(['ADMIN', 'ADMIN_LEVEL_1', 'ADMIN_LEVEL_2']), rejectLoan);
// ✅ Step 2: Admin Level 1 disburses approved loans (status → DISBURSED + triggers distribution)

// ✅ Admin: reassign supervisors (overseer, vet, insurance)
router.patch("/:id/reassign", authenticateToken, checkRole(['ADMIN_LEVEL_1', 'ADMIN_LEVEL_2']), reassignLoanSupervisors);



// ✅ Farmer/Admin: get repayment schedule for a loan
router.get("/:id/repayments", authenticateToken, checkRole(['FARMER', 'ADMIN']), getLoanRepayments);

// TODO: Mark a repayment (installment) as paid
router.post("/repayments/:repaymentId/pay", checkRole('ADMIN_LEVEL_1'), authenticateToken);

// ✅ Record harvest settlement (profit-sharing / Mudarabah model)
router.post("/:id/harvest", authenticateToken, recordHarvestSettlement);

export default router;
