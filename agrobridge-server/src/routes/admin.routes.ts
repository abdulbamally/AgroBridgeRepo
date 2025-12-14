// src/routes/admin.routes.ts
// -------------------------------------------------------------
// Defines admin-specific routes for loans and grants.
// Protected with role-based access control (RBAC).
// -------------------------------------------------------------

import { Router } from "express";
import { authenticateToken } from "../middlewares/authenticateToken";
import { checkRole } from "../middlewares/checkRole";
import { UserRole } from "@prisma/client";
import * as AdminController from "../controllers/admin.controller";

const router = Router();

// -------------------------------------------------------------
// Loan approval endpoint
// Allowed roles: ADMIN_LEVEL_3, ADMIN_LEVEL_2
// ADMIN_LEVEL_3 = first screening, ADMIN_LEVEL_2 = deeper checks
// -------------------------------------------------------------
router.post(
  "/loans/:id/approve",
  authenticateToken,
  checkRole([UserRole.ADMIN_LEVEL_3, UserRole.ADMIN_LEVEL_2]),
  AdminController.approveLoan
);

// -------------------------------------------------------------
// Loan disbursement endpoint
// Allowed role: ADMIN_LEVEL_1 only
// Handles **multiple loan disbursements** at once
// Body: { loanIds: string[] }
// -------------------------------------------------------------
router.post(
  "/loans/disburse",
  authenticateToken,
  checkRole([UserRole.ADMIN_LEVEL_1]),
  AdminController.disburseLoan
);

// -------------------------------------------------------------
// Grant creation endpoint
// Allowed role: ADMIN_LEVEL_1 only
// Grants/subsidies can be created and assigned a purpose
// -------------------------------------------------------------
router.post(
  "/grants/create",
  authenticateToken,
  checkRole([UserRole.ADMIN_LEVEL_1]),
  AdminController.createGrant
);

export default router;
