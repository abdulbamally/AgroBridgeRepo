// src/controllers/loanRequest.controller.ts
// -------------------------------------------------------------------
// Handles farmer loan requests and admin approval/rejection.
//
// 🔑 IMPORTANT:
// - Admin Level 2 & 3: can approve/reject loan requests
//   → Status becomes APPROVED_PENDING_DISBURSEMENT
// - Admin Level 1: can disburse funds
//   → Disbursement logic lives in admin.controller.ts only
//
// ❌ disburseLoanFunds has been removed from this controller to keep
// responsibilities clear and avoid duplication.
// -------------------------------------------------------------------

import { Response } from "express";
import {
  PrismaClient,
  UserRole,
  LoanStatus,
  LoanPurpose,
  FarmOwnershipStatus,
  CropType,
  LivestockCategory,
  ProfessionalProfile,
  Specialization,
} from "@prisma/client";
import { CustomRequest } from "../middlewares/authenticateToken";
import { creditWalletOnLoanApproval } from "./wallet.controller";
import { logAudit } from "../services/audit.service";
import { markLoanAsApproved, markLoanAsRejected } from "../services/commission.service";

const prisma = new PrismaClient();

// ---------------- Utility Mappers ----------------
function mapLoanPurpose(input?: string): LoanPurpose {
  switch (input) {
    case "CROP_FARMING": return LoanPurpose.CROP_FARMING;
    case "LIVESTOCK": return LoanPurpose.LIVESTOCK;
    case "EQUIPMENT": return LoanPurpose.EQUIPMENT;
    case "GENERAL": return LoanPurpose.GENERAL;
    case "UPGRADE": return LoanPurpose.UPGRADE;
    case "SUPPORT": return LoanPurpose.SUPPORT;
    default: return LoanPurpose.GENERAL;
  }
}

function mapCropType(input?: string | null): CropType | null {
  if (!input) return null;
  const key = input.toUpperCase().replace(/\s+/g, "_");
  const allowed = new Set(Object.values(CropType));
  return allowed.has(key as CropType) ? (key as CropType) : null;
}

async function autoAssignLoanSupervisors(loanPurpose: LoanPurpose) {
  const overseer = await prisma.user.findFirst({
    where: {
      role: UserRole.ADMIN_LEVEL_3,
      ProfessionalProfile: {
        specialization: Specialization.FIELD_OVERSEER,
      },
    },
  });

  let vet = null;
  if (loanPurpose === LoanPurpose.LIVESTOCK) {
    vet = await prisma.user.findFirst({
      where: {
        role: UserRole.ADMIN_LEVEL_3,
        ProfessionalProfile: {
          specialization: Specialization.VETERINARY,
        },
      },
    });
  }

  return {
    overseerId: overseer?.id ?? null,
    veterinaryId: vet?.id ?? null,
  };
}

// ---------------- Create Loan Request (Farmer only) ----------------
export const createLoanRequest = async (req: CustomRequest, res: Response) => {
  try {
    const farmerId = req.user?.id;
    if (!farmerId) return res.status(401).json({ message: "User not authenticated" });

    // Prevent multiple pending requests
    const existingPendingRequest = await prisma.loanRequest.findFirst({
      where: { farmerId, status: LoanStatus.PENDING },
    });
    if (existingPendingRequest) {
      return res.status(409).json({ message: "You already have a pending loan request." });
    }

    const {
      loanPurpose,
      farmingType,
      cropType,
      livestockType,
      amount,
      duration,
      commission,
      monthlyPayment,
      estimatedCost,
      documentUrls,
      farmDetails: {
        farmLocation,
        farmAreaName,
        farmVillage,
        farmName,
        farmSize,
        ownershipStatus,
        expectedYield
      },
      livestockDetails: {
        housingType,
        livestockQuantity,
        livestockLocation,
        livestockLga,
        livestockAreaAddress,
        expectedProfit,
      },
      guarantorData: {
        firstName,
        surName,
        middleName,
        guarantorPhone,
        guarantorAddress,
        guarantorPlaceOfWork,
      },
    } = req.body;
    console.log("Received loan request data:", req.body);
    const safePurpose = mapLoanPurpose(farmingType);
    const safeOwnership = ownershipStatus in FarmOwnershipStatus
      ? (ownershipStatus as FarmOwnershipStatus)
      : FarmOwnershipStatus.OTHER;
    const safeCrop = mapCropType(cropType);

    const newLoanRequest = await prisma.$transaction(async (tx) => {
      let guarantorId: string | undefined;
      let livestockDetailsId: string | undefined;

      // Create guarantor if provided
      if (firstName && guarantorPhone) {

        const newGuarantor = await tx.guarantor.create({ data: { firstName, surName, middleName, phoneNumber: guarantorPhone, address: guarantorAddress, placeOfWork: guarantorPlaceOfWork } });
        guarantorId = newGuarantor.id;
      }

      // Create livestock details if loan is for livestock
      let category;
      if (safePurpose === LoanPurpose.LIVESTOCK && livestockType) {
        category = farmingType === "LIVESTOCK" ? "LIVESTOCK" : "CROP_FARMING"; // Default to CROP_FARMING if unknown

        const newLivestockDetails = await tx.livestockLoanDetails.create({
          data: {
            housingType: housingType,
            numberOfAnimals: livestockQuantity,
            livestockLocation: livestockLocation,
            livestockLga: livestockLga,
            livestockAreaddress: livestockAreaAddress,
            livestockCategory: livestockType as LivestockCategory,
          },
        });
        livestockDetailsId = newLivestockDetails.id;

        return tx.loanRequest.create({
          data: {
            farmerId,

            livestockDetailsId,
            ownershipStatus: ownershipStatus,
            loanPurpose: safePurpose,
            requestedAmount: Number(amount),
            durationMonths: Number(duration),
            estimatedCost: Number(estimatedCost),
            reason: "Reason not provided", // Placeholder, consider adding to req.body
            documentUrls: documentUrls || [],
            estimatedYield: Number(expectedProfit),
            guarantorId,
          },
          include: { guarantor: true, livestockDetails: true },
        });

      }

      // Create loan request record
      return tx.loanRequest.create({
        data: {
          farmerId,
          loanPurpose: safePurpose,
          locationState: farmLocation,
          locationLGA: farmAreaName,
          locationVillage: farmVillage,
          farmAreaName: farmName,
          farmSize: Number(farmSize),
          ownershipStatus: safeOwnership,
          estimatedCost: Number(estimatedCost),
          durationMonths: Number(duration),
          requestedAmount: Number(amount),
          monthlyPayment: Number(amount),
          commission: Number(amount),
          reason: "Reason not provided", // Placeholder, consider adding to req.body
          documentUrls: documentUrls || [],
          cropType: safeCrop ?? undefined,
          estimatedYield: typeof expectedYield === "number" ? expectedYield : undefined,
          guarantorId, livestockDetailsId,
        },
        include: { guarantor: true, livestockDetails: true },
      });
    });

    res.status(201).json({
      message: "Loan request created successfully!",
      loanRequest: newLoanRequest,
    });
  } catch (error: any) {
    console.error("Error creating loan request:", error);
    res.status(500).json({ message: "Failed to create loan request", error: error.message });
  }
};

// ---------------- Process Loan Request (Admin Level 2 & 3) ----------------
// - Admin Level 2 & 3 can approve or reject a loan request
// - Approval does NOT disburse funds → sets status to APPROVED_PENDING_DISBURSEMENT
// - Disbursement is handled by Admin Level 1 in admin.controller.ts
// --------------------------------------------------------------------------
export const processLoanRequest = async (req: CustomRequest, res: Response) => {
  try {
    const role = req.user?.role;

    // Only allow Admin Level 2 & 3
    if (role !== UserRole.ADMIN_LEVEL_2 && role !== UserRole.ADMIN_LEVEL_3) {
      return res.status(403).json({
        message: "Forbidden: Only Level 2 or 3 Admin can process loans",
      });
    }

    const { id } = req.params;
    const { status, durationMonths = 6, approvedAmount } = req.body;

    const loan = await prisma.loanRequest.findUnique({ where: { id } });
    if (!loan) return res.status(404).json({ message: "Loan request not found" });
    if (loan.status !== LoanStatus.PENDING) {
      return res.status(400).json({ message: "Loan already processed" });
    }

    if (status === LoanStatus.REJECTED) {
      const updated = await prisma.loanRequest.update({
        where: { id },
        data: { status: LoanStatus.REJECTED },
      });
      return res.json({ message: "Loan rejected", loan: updated });
    }

    if (status === LoanStatus.APPROVED) {
      const finalApprovedAmount =
        typeof approvedAmount === "number" &&
          approvedAmount > 0 &&
          approvedAmount <= loan.requestedAmount
          ? approvedAmount
          : loan.requestedAmount;

      const assignments = await autoAssignLoanSupervisors(loan.loanPurpose);

      const updatedLoan = await prisma.loanRequest.update({
        where: { id },
        data: {
          status: LoanStatus.APPROVED_PENDING_DISBURSEMENT,
          approvedAmount: finalApprovedAmount,
          durationMonths,
          overseerId: assignments.overseerId,
          veterinaryId: assignments.veterinaryId,
        },
      });

      return res.json({
        message: "Loan approved. Awaiting disbursement by Level 1 Admin.",
        loan: updatedLoan,
      });
    }

    return res.status(400).json({ message: "Invalid status value" });
  } catch (error: any) {
    console.error("Error processing loan:", error);
    res.status(500).json({ message: "Failed to process loan", error: error.message });
  }
};

// ---------------- Approve Loan Request ----------------
/**
 * Approve a loan request
 * Route: PATCH /api/loans/:id/approve
 * Allowed roles: ADMIN_LEVEL_2 or ADMIN_LEVEL_3
 */
export const approveLoan = async (req: CustomRequest, res: Response) => {
  try {
    const loanId = req.params.id;
    const { id: userId, role } = req.user ?? {};

    if (!userId || !role) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    // Check if user has permission to approve loans
    if (role !== UserRole.ADMIN_LEVEL_2 && role !== UserRole.ADMIN_LEVEL_3 && role !== UserRole.ADMIN) {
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

    // Auto-assign supervisors if needed
    const assignments = await autoAssignLoanSupervisors(loan.loanPurpose);

    // Approve the loan with supervisor assignments
    const updatedLoan = await prisma.loanRequest.update({
      where: { id: loanId },
      data: {
        status: LoanStatus.APPROVED_PENDING_DISBURSEMENT,
        approvedAmount: loan.requestedAmount,
        approvedDate: new Date(),
        overseerId: assignments.overseerId,
        veterinaryId: assignments.veterinaryId,
      },
    });

    // Log audit activity
    await logAudit({
      userId,
      role,
      action: "APPROVE_LOAN",
      details: {
        loanId,
        approvedAmount: loan.requestedAmount,
        newStatus: LoanStatus.APPROVED_PENDING_DISBURSEMENT,
        farmerId: loan.farmerId,
      },
    });

    return res.json({
      success: true,
      message: `Loan ${loanId} approved successfully. Awaiting disbursement by Level 1 Admin.`,
      loan: updatedLoan,
    });
  } catch (error: any) {
    console.error("Error approving loan:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to approve loan.", error: error?.message });
  }
};

// ---------------- Reject Loan Request ----------------
/**
 * Reject a loan request
 * Route: PATCH /api/loans/:id/reject
 * Allowed roles: ADMIN_LEVEL_1 or ADMIN_LEVEL_2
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
    if (role !== UserRole.ADMIN_LEVEL_1 && role !== UserRole.ADMIN_LEVEL_2 && role !== UserRole.ADMIN) {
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

    // Log audit activity
    await logAudit({
      userId,
      role,
      action: "REJECT_LOAN",
      details: {
        loanId,
        rejectionReason,
        newStatus: LoanStatus.REJECTED,
        farmerId: loan.farmerId,
        requestedAmount: loan.requestedAmount,
      },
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

// ---------------- Loan Statistics and Search Controllers ----------------

/**
 * Get comprehensive loan statistics and listings
 * Returns total loans, loans under review, approved loans, and total amount requested
 */
export const getLoanStats = async (req: CustomRequest, res: Response) => {
  try {
    // Check admin authorization
    if (!req.user || !['ADMIN', 'ADMIN_LEVEL_1', 'ADMIN_LEVEL_2', 'ADMIN_LEVEL_3'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Unauthorized: Admin access required' });
    }

    // Get loan counts by status
    const [totalLoans, loansUnderReview, approvedLoans, totalAmount] = await Promise.all([
      prisma.loanRequest.count(),
      prisma.loanRequest.count({
        where: { status: 'PENDING' }
      }),
      prisma.loanRequest.count({
        where: {
          status: {
            in: ['APPROVED', 'APPROVED_PENDING_DISBURSEMENT', 'DISBURSED']
          }
        }
      }),
      prisma.loanRequest.aggregate({
        _sum: { requestedAmount: true }
      })
    ]);

    // Get detailed loan information (limit to 100 most recent loans)
    const loanDetails = await prisma.loanRequest.findMany({
      select: {
        serialNo: true,
        createdAt: true,
        status: true,
        loanPurpose: true,
        requestedAmount: true,
        farmer: {
          select: {
            firstName: true,
            surName: true,
            email: true,
            phoneNumber: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return res.status(200).json({
      summary: {
        totalLoans,
        loansUnderReview,
        approvedLoans,
        totalAmountRequested: totalAmount._sum.requestedAmount || 0
      },
      loans: loanDetails.map(loan => ({
        loanId: loan.serialNo,
        farmerName: `${loan.farmer.firstName} ${loan.farmer.surName}`,
        email: loan.farmer.email,
        purpose: loan.loanPurpose,
        amount: loan.requestedAmount,
        status: loan.status,
        submissionDate: loan.createdAt
      }))
    });
  } catch (error: any) {
    console.error('Error fetching loan stats:', error);
    return res.status(500).json({ message: 'Failed to fetch loan statistics', error: error.message });
  }
};

/**
 * Search loans by email or phone number
 */
export const searchLoansByContact = async (req: CustomRequest, res: Response) => {
  try {
    const { searchTerm } = req.query;

    if (!searchTerm) {
      return res.status(400).json({ message: 'Search term is required' });
    }

    const loans = await prisma.loanRequest.findMany({
      where: {
        farmer: {
          OR: [
            { email: { contains: searchTerm as string, mode: 'insensitive' } },
            { phoneNumber: { contains: searchTerm as string } },
            { id: { contains: searchTerm as string } }
          ]
        }
      },
      include: {
        farmer: {
          select: {
            firstName: true,
            surName: true,
            email: true,
            phoneNumber: true
          }
        }
      }
    });

    return res.status(200).json({
      message: `Found ${loans.length} loans matching the search term "${searchTerm}"`,
      loans: loans.map(loan => ({
        id: loan.id,
        farmerName: `${loan.farmer.firstName} ${loan.farmer.surName}`,
        email: loan.farmer.email,
        phone: loan.farmer.phoneNumber,
        amount: loan.requestedAmount,
        status: loan.status,
        purpose: loan.loanPurpose,
        submissionDate: loan.createdAt
      }))
    });
  } catch (error: any) {
    console.error('Error searching loans:', error);
    return res.status(500).json({ message: 'Failed to search loans', error: error.message });
  }
};

/**
 * Search loans by category (loan purpose)
 */
export const searchLoansByCategory = async (req: CustomRequest, res: Response) => {
  try {
    const { category } = req.query;

    if (!category) {
      return res.status(400).json({ message: 'Loan category is required' });
    }

    const loans = await prisma.loanRequest.findMany({
      where: {
        loanPurpose: category as LoanPurpose
      },
      include: {
        farmer: {
          select: {
            firstName: true,
            surName: true,
            email: true
          }
        }
      }
    });

    return res.status(200).json({
      message: `Found ${loans.length} loans in category "${category}"`,
      loans: loans.map(loan => ({
        id: loan.id,
        farmerName: `${loan.farmer.firstName} ${loan.farmer.surName}`,
        email: loan.farmer.email,
        amount: loan.requestedAmount,
        status: loan.status,
        purpose: loan.loanPurpose,
        submissionDate: loan.createdAt
      }))
    });
  } catch (error: any) {
    console.error('Error searching loans by category:', error);
    return res.status(500).json({ message: 'Failed to search loans by category', error: error.message });
  }
};

/**
 * Search loans by status
 */
export const searchLoansByStatus = async (req: CustomRequest, res: Response) => {
  try {
    const { status } = req.query;

    if (!status) {
      return res.status(400).json({ message: 'Loan status is required' });
    }

    const loans = await prisma.loanRequest.findMany({
      where: {
        status: status as LoanStatus
      },
      include: {
        farmer: {
          select: {
            firstName: true,
            surName: true,
            email: true
          }
        }
      }
    });

    return res.status(200).json({
      message: `Found ${loans.length} loans with status "${status}"`,
      loans: loans.map(loan => ({
        id: loan.id,
        farmerName: `${loan.farmer.firstName} ${loan.farmer.surName}`,
        email: loan.farmer.email,
        amount: loan.requestedAmount,
        purpose: loan.loanPurpose,
        submissionDate: loan.createdAt,
        status: loan.status

      }))
    });
  } catch (error: any) {
    console.error('Error searching loans by status:', error);
    return res.status(500).json({ message: 'Failed to search loans by status', error: error.message });
  }
};

/**
 * Get detailed information about a specific loan
 */
export const getLoanDetails = async (req: CustomRequest, res: Response) => {
  try {
    const { id } = req.params;

    const loan = await prisma.loanRequest.findUnique({
      where: { id },
      include: {
        farmer: {
          select: {
            firstName: true,
            surName: true,
            email: true,
            phoneNumber: true,
            state: true,
            lga: true,
            creditScore: true
          }
        },
        guarantor: true,
        livestockDetails: true,

      }
    });

    if (!loan) {
      return res.status(404).json({ message: 'Loan not found' });
    }

    return res.status(200).json({
      message: 'Loan details retrieved successfully',
      loan
    });
  } catch (error: any) {
    console.error('Error fetching loan details:', error);
    return res.status(500).json({ message: 'Failed to fetch loan details', error: error.message });
  }
};

/**
 * Update loan amount and approve/reject loan
 */
export const updateAndProcessLoan = async (req: CustomRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status, approvedAmount, rejectionReason } = req.body;

    // Verify admin authorization
    if (!req.user || !['ADMIN', 'ADMIN_LEVEL_1', 'ADMIN_LEVEL_2', 'ADMIN_LEVEL_3'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Unauthorized: Admin access required' });
    }

    const loan = await prisma.loanRequest.findUnique({
      where: { id },
      select: { status: true, requestedAmount: true }
    });

    if (!loan) {
      return res.status(404).json({ message: 'Loan not found' });
    }

    // Validate the approved amount if provided
    if (approvedAmount && (approvedAmount <= 0 || approvedAmount > loan.requestedAmount)) {
      return res.status(400).json({
        message: 'Invalid approved amount. Must be greater than 0 and not exceed requested amount.'
      });
    }

    // Update the loan
    const updatedLoan = await prisma.loanRequest.update({
      where: { id },
      data: {
        status: status as LoanStatus,
        approvedAmount: approvedAmount || undefined,
        approvedDate: status === 'APPROVED' ? new Date() : undefined,
        rejectionReason: rejectionReason || undefined
      },
      include: {
        farmer: {
          select: {
            firstName: true,
            surName: true,
            email: true
          }
        }
      }
    });

    creditWalletOnLoanApproval(id, approvedAmount)


    return res.status(200).json({
      message: `Loan has been ${status.toLowerCase()} successfully`,
      loan: updatedLoan
    });
  } catch (error: any) {
    console.error('Error processing loan:', error);
    return res.status(500).json({ message: 'Failed to process loan', error: error.message });
  }
};

export const getMyLoanRequests = async (req: CustomRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    // Fetch all loans where the user is either the farmer (requester) or the investor (funder)
    const loans = await prisma.loanRequest.findMany({
      where: {
        OR: [
          { farmerId: userId },
          { investorId: userId }
        ]
      },
      select: {
        id: true,
        requestedAmount: true,
        approvedAmount: true,
        loanPurpose: true,
        status: true,
        disbursedDate: true,
        dueDate: true,
        rejectionReason: true,
        approvedDate: true,
        repaidAmount: true,
        monthlyPayment: true,
        progressPercentage: true,
        createdAt: true,
        durationMonths: true,





        livestockDetails: true,
        repaymentSchedules: true,
        farmer: {
          select: { id: true, firstName: true, surName: true, email: true, phoneNumber: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Build counts by status (helps client filter active/pending/rejected/disbursed)
    const statusCounts: Record<string, number> = {};
    for (const l of loans) {
      const key = String(l.status);
      statusCounts[key] = (statusCounts[key] || 0) + 1;
    }

    return res.status(200).json({
      message: 'User loans retrieved successfully',
      total: loans.length,
      counts: statusCounts,
      loans,
    });
  } catch (error: any) {
    console.error('Error fetching user loans:', error);
    return res.status(500).json({ message: 'Failed to fetch user loans', error: error.message });
  }
};

// Get all loan requests (admin) - limited to 100 most recent
export const getAllLoanRequests = async (req: CustomRequest, res: Response) => {
  try {
    // Route already protected by authenticateToken + checkRole('ADMIN')
    const loans = await prisma.loanRequest.findMany({
      where: {status: LoanStatus.PENDING},
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        farmer: {
          select: {
            id: true,
            firstName: true,
            surName: true,
            email: true,
            phoneNumber: true,
          },
        },
        guarantor: true,
        livestockDetails: true,
        repaymentSchedules: true,
      },
    });

    return res.status(200).json(loans);
  } catch (error: any) {
    console.error('Error fetching all loan requests:', error);
    return res
      .status(500)
      .json({ message: 'Failed to fetch loan requests', error: error.message });
  }
};

// Keep other controller stubs
export const reassignLoanSupervisors = async (req: CustomRequest, res: Response) => { /* unchanged */ };
export const getLoanRepayments = async (req: CustomRequest, res: Response) => { /* unchanged */ };
export const recordHarvestSettlement = async (req: CustomRequest, res: Response) => { /* unchanged */ };
