 import { CustomRequest } from '../middlewares/authenticateToken';
import { Request, Response } from 'express';

import { Router } from "express";
import {
  fundWallet,
  getTransactionHistory,
  getUserTransactions,
  createTransaction,
  getAccounts,
  getPendingActions,
  transferFundsBetweenWallets,
  getMyTransactionHistory
} from "../services/transaction.service";
import { authenticateToken } from "../middlewares/authenticateToken";

const router = Router();

// Fund wallet (mock payment)
router.post("/fund", authenticateToken, fundWallet);

// Get current user's transactions
router.get("/history", authenticateToken, getTransactionHistory);

router.get("/myhistory", authenticateToken, getMyTransactionHistory);

router.get("/accounts", authenticateToken, getAccounts);

// Admin: Get all transactions
router.get("/user/:id", authenticateToken, getUserTransactions);


router.get("/pending-actions", authenticateToken, getPendingActions);

/**
 * Transfer funds between wallets
 * @route POST /api/transactions/transfer
 * @access Private (authenticated users)
 */
router.post('/transfer', authenticateToken, async (req: CustomRequest, res: Response) => {
  try {
    const { fromWalletId, toWalletId, amount, description } = req.body;
    const { id: userId, role } = req.user ?? {};

    // Validate required fields
    if (!fromWalletId || !toWalletId || !amount) {
      return res.status(400).json({
        success: false,
        message: 'fromWalletId, toWalletId, and amount are required',
      });
    }

    if (typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Amount must be a positive number',
      });
    }

    // Perform the transfer
    const result = await transferFundsBetweenWallets(
      fromWalletId,
      toWalletId,
      amount,
      description,
      userId,
      role
    );

    return res.status(200).json({
      success: true,
      message: result.message,
      fromWalletBalance: result.fromWalletBalance,
      toWalletBalance: result.toWalletBalance,
      transactionId: result.transactionId,
    });
  } catch (err: any) {
    console.error('Error transferring funds:', err);
    return res.status(400).json({
      success: false,
      error: err.message || 'Failed to transfer funds',
    });
  }
});

export default router;
