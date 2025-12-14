// src/controllers/admin.controller.ts
// -------------------------------------------------------------------
// Controller functions for admin operations.
// -------------------------------------------------------------------

import { Response } from "express";
import prisma from "../utils/prisma";
import { LoanStatus, UserRole } from "@prisma/client";
import { logAudit } from "../services/audit.service";
import { CustomRequest } from "../middlewares/authenticateToken";
import { markLoanAsApproved, markLoanAsRejected } from "../services/commission.service";

export const adminSignIn = async (req: CustomRequest, res: Response) => {
  try {
    // Placeholder implementation for admin sign-in
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }
    const adminUser = await prisma.user.findUnique({ where: { email } });
    if (
      !adminUser ||
      !([UserRole.ADMIN_LEVEL_1, UserRole.ADMIN_LEVEL_2, UserRole.ADMIN_LEVEL_3] as UserRole[]).includes(adminUser.role)
    ) {
      return res.status(401).json({ message: "Invalid admin credentials." });
    }
    res.status(200).json({ message: "Admin sign-in successful (placeholder).", adminUser: adminUser });
  } catch (error: any) {
    console.error("Error during admin sign-in:", error);
    return res
      .status(500)
      .json({ message: "Admin sign-in failed.", error: error?.message });
  }
};

/**
 * Approve a loan request
 * -------------------------------------------------------------------
 * Allowed roles: ADMIN_LEVEL_2 or ADMIN_LEVEL_3
 * Route: PATCH /api/loans/:id/approve
 */
export const approveLoan = async (req: CustomRequest, res: Response) => {
  try {
    const loanId = req.params.id;
    const { id: userId, role } = req.user ?? {};

    if (!userId || !role) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    // ✅ Type-safe role check
    if (role !== UserRole.ADMIN_LEVEL_2 && role !== UserRole.ADMIN_LEVEL_3) {
      return res.status(403).json({
        success: false,
        message: "Only Admin Level 2 or 3 can approve loan requests.",
      });
    }

    const loan = await prisma.loanRequest.findUnique({ where: { id: loanId } });
    if (!loan) {
      return res.status(404).json({ success: false, message: "Loan not found" });
    }

    if (loan.status !== LoanStatus.PENDING) {
      return res.status(400).json({
        success: false,
        message: `Loan is not pending approval. Current status: ${loan.status}`
      });
    }

    const updatedLoan = await markLoanAsApproved(loanId, loan.requestedAmount);

    await logAudit({
      userId,
      role,
      action: "APPROVE_LOAN",
      details: { loanId, approvedAmount: loan.requestedAmount, newStatus: LoanStatus.APPROVED_PENDING_DISBURSEMENT },
    });

    return res.json({
      success: true,
      message: `Loan ${loanId} approved successfully.`,
      loan: updatedLoan,
    });
  } catch (error: any) {
    console.error("Error approving loan:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to approve loan.", error: error?.message });
  }
};


/**
 * Reject a loan request
 * -------------------------------------------------------------------
 * Allowed roles: ADMIN_LEVEL_1 or ADMIN_LEVEL_2
 * Route: PATCH /api/loans/:id/reject
 */
export const rejectLoan = async (req: CustomRequest, res: Response) => {
  try {
    const loanId = req.params.id;
    const { id: userId, role } = req.user ?? {};
    const { reason } = req.body || {};

    if (!userId || !role) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    // Check if user has permission to reject loans
    if (role !== UserRole.ADMIN_LEVEL_1 && role !== UserRole.ADMIN_LEVEL_2) {
      return res.status(403).json({
        success: false,
        message: "Only Admin Level 1 or 2 can reject loan requests.",
      });
    }

    const loan = await prisma.loanRequest.findUnique({ where: { id: loanId } });
    if (!loan) {
      return res.status(404).json({ success: false, message: "Loan not found" });
    }

    if (loan.status !== LoanStatus.PENDING) {
      return res.status(400).json({
        success: false,
        message: `Loan is not pending approval. Current status: ${loan.status}`
      });
    }

    const rejectionReason = reason || "Loan request rejected by admin";
    const updatedLoan = await markLoanAsRejected(loanId, rejectionReason);

    await logAudit({
      userId,
      role,
      action: "REJECT_LOAN",
      details: { loanId, rejectionReason, newStatus: LoanStatus.REJECTED },
    });

    return res.json({
      success: true,
      message: `Loan ${loanId} rejected successfully.`,
      loan: updatedLoan,
    });
  } catch (error: any) {
    console.error("Error rejecting loan:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to reject loan.", error: error?.message });
  }
};
/**
 * Disburse loan(s)
 * -------------------------------------------------------------------
 * Allowed role: ADMIN_LEVEL_1 only
 */


/**
 * Create "grant" / subsidy
 * -------------------------------------------------------------------
 * Allowed role: ADMIN_LEVEL_1 only
 */
export const createGrant = async (req: CustomRequest, res: Response) => {
  try {
    const { title, purpose, amount, fundedBy } = req.body;
    const { id: userId, role } = req.user ?? {};

    if (!userId || !role) {
      return res.status(401).json({ message: "Unauthorized." });
    }

    if (role !== UserRole.ADMIN_LEVEL_1) {
      return res.status(403).json({
        message: "Only Admin Level 1 can create grants.",
      });
    }

    if (!title || !purpose || typeof amount !== "number" || isNaN(amount)) {
      return res.status(400).json({ message: "Missing or invalid required fields" });
    }

    const pool = await prisma.fundingPool.create({
      data: {
        name: title,
        description: purpose,
        totalAmount: amount,
        availableAmount: amount,
      },
    });

    await logAudit({
      userId,
      role,
      action: "CREATE_GRANT_POOL",
      details: { poolId: pool.id, title, purpose, amount, fundedBy },
    });

    return res.json({
      message: "Grant pool created successfully.",
      pool,
    });
  } catch (error: any) {
    console.error("Error creating grant:", error);
    return res
      .status(500)
      .json({ message: "Failed to create grant.", error: error?.message });
  }
};
