// src/controllers/repayment.controller.ts
import { Response } from "express";
import { PrismaClient, UserRole } from "@prisma/client";
import { CustomRequest } from "../middlewares/authenticateToken";
import { recordRepayment } from "../services/repayment.service";

const prisma = new PrismaClient();

/**
 * @route GET /repayments/:loanRequestId
 * @desc Fetch repayment schedule for a loan
 * @access Private (Farmer / Admin)
 */
export const getRepaymentSchedule = async (req: CustomRequest, res: Response) => {
  try {
    const { loanRequestId } = req.params;
    const me = req.user!;

    const loan = await prisma.loanRequest.findUnique({
      where: { id: loanRequestId },
      include: {
        repaymentSchedules: {
          include: { paidByTransaction: true },
          orderBy: { dueDate: "asc" },
        },
      },
    });

    if (!loan) {
      return res.status(404).json({ message: "Loan not found" });
    }

    // Farmers can only see their own repayment schedules
    if (me.role !== UserRole.ADMIN && loan.farmerId !== me.id) {
      return res.status(403).json({ message: "Forbidden" });
    }

    res.status(200).json({
      message: "Repayment schedule fetched successfully",
      schedules: loan.repaymentSchedules,
    });
  } catch (error: any) {
    console.error("Error fetching repayment schedule:", error);
    res
      .status(500)
      .json({ message: "Failed to fetch repayment schedule", error: error.message });
  }
};

/**
 * @route POST /repayments/:scheduleId/pay
 * @desc Pay a repayment installment
 * @access Private (Farmer)
 */
export const payInstallment = async (req: CustomRequest, res: Response) => {
  try {
    const me = req.user!;
    const { scheduleId } = req.params;

    if (!me?.id) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    const schedule = await prisma.repaymentSchedule.findUnique({
      where: { id: scheduleId },
      include: { loanRequest: true },
    });

    if (!schedule) {
      return res.status(404).json({ message: "Repayment schedule not found" });
    }

    // Farmers can only pay their own loan installments
    if (me.role !== UserRole.ADMIN && schedule.loanRequest.farmerId !== me.id) {
      return res.status(403).json({ message: "Forbidden" });
    }

    if (schedule.paid) {
      return res.status(400).json({ message: "This installment has already been paid" });
    }

    // Call repayment service (handles wallet, transaction, and marking as paid)
    const { repayment, transaction, wallet } = await recordRepayment(scheduleId, me.id);

    res.status(200).json({
      message: "Repayment successful",
      repayment,
      transaction,
      wallet,
    });
  } catch (error: any) {
    console.error("Error making repayment:", error);
    res
      .status(500)
      .json({ message: "Failed to make repayment", error: error.message });
  }
};
