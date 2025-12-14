// src/controllers/escrow.controller.ts
import { Response } from "express";
import { CustomRequest } from "../middlewares/authenticateToken";
import { holdInEscrow, releaseEscrow, refundFromEscrow } from "../services/escrow.service";
import { UserRole } from "@prisma/client";

/**
 * Buyer pays for goods + delivery → funds are held in ESCROW.
 */
export const holdPurchase = async (req: CustomRequest, res: Response) => {
  try {
    const buyerId = req.user?.id;
    const { orderId, goodsAmount, deliveryFee, description } = req.body;

    if (!buyerId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    if (!orderId) {
      return res.status(400).json({ message: "orderId is required" });
    }

    const data = await holdInEscrow({
      orderId,
      buyerId,
      goodsAmount: Number(goodsAmount || 0),
      deliveryFee: Number(deliveryFee || 0),
      description,
    });

    return res.status(200).json({ message: "Funds held in ESCROW", data });
  } catch (e: any) {
    console.error("Error in holdPurchase:", e);
    return res.status(400).json({ message: e.message || "Failed to hold in ESCROW" });
  }
};

/**
 * Admin/Organization releases funds from ESCROW:
 * - Commission → company
 * - Goods payout → seller
 * - Delivery fee → courier
 */
export const releasePurchase = async (req: CustomRequest, res: Response) => {
  try {
    if (req.user?.role !== UserRole.ADMIN && req.user?.role !== UserRole.ORGANIZATION) {
      return res.status(403).json({ message: "Forbidden: Only management can release ESCROW" });
    }

    const {
      orderId,
      sellerId,
      courierId,
      goodsAmount,
      deliveryFee,
      commissionPercent,
      description,
    } = req.body;

    const data = await releaseEscrow({
      orderId,
      sellerId,
      courierId,
      goodsAmount: Number(goodsAmount || 0),
      deliveryFee: Number(deliveryFee || 0),
      commissionPercent:
        commissionPercent !== undefined ? Number(commissionPercent) : undefined,
      description,
    });

    return res.status(200).json({ message: "ESCROW released", data });
  } catch (e: any) {
    console.error("Error in releasePurchase:", e);
    return res.status(400).json({ message: e.message || "Failed to release ESCROW" });
  }
};

/**
 * Admin/Organization refunds buyer from ESCROW.
 */
export const refundPurchase = async (req: CustomRequest, res: Response) => {
  try {
    if (req.user?.role !== UserRole.ADMIN && req.user?.role !== UserRole.ORGANIZATION) {
      return res.status(403).json({ message: "Forbidden: Only management can refund from ESCROW" });
    }

    const { orderId, buyerId, amount, description } = req.body;

    if (!orderId || !buyerId || !amount) {
      return res.status(400).json({ message: "orderId, buyerId and amount are required" });
    }

    const data = await refundFromEscrow({
      orderId,
      buyerId,
      amount: Number(amount),
      description,
    });

    return res.status(200).json({ message: "ESCROW refund completed", data });
  } catch (e: any) {
    console.error("Error in refundPurchase:", e);
    return res.status(400).json({ message: e.message || "Failed to refund from ESCROW" });
  }
};
