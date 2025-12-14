// src/routes/order.routes.ts

import { Router, Response } from 'express';
import { OrderStatus, PaymentStatus, UserRole } from '@prisma/client';
import { z } from 'zod';
import { authenticateToken, CustomRequest } from '../middlewares/authenticateToken';
import { checkRole } from '../middlewares/checkRole';
import { createOrder, acceptOrder, deliverOrder, getOrderStats, searchOrders, checkout, getUserOrders } from '../controllers/order.controller';
import prisma from '../utils/prisma';
import { holdInEscrow } from '../services/escrow.service';
const router = Router();

// Zod schema for a single item in the order
const orderItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1),
});

// Schema for creating an order
const createOrderSchema = z.object({
  buyerId: z.string().uuid(),
  items: z.array(orderItemSchema).min(1),
  deliveryFee: z.number().min(0).default(0),
  shippingAddress: z.string().min(5),
  sellerContact: z.string().optional(),
});

/**
 * @route POST /api/orders
 * @description Creates a new order, deducts funds from the buyer's wallet, and creates a transaction.
 * @access Protected (only authenticated users can create orders)
 */
router.post(
  '/',
  authenticateToken,
  checkRole([UserRole.CUSTOMER, UserRole.FARMER]),
  async (req: CustomRequest, res: Response) => {
    try {
      const { buyerId, items, deliveryFee, shippingAddress, sellerContact } = createOrderSchema.parse(req.body);

      if (!req.user || req.user.id !== buyerId) {
        return res.status(403).json({ message: 'Forbidden. You cannot perform this action.' });
      }

      const result = await prisma.$transaction(async (tx) => {
        // Step 1: Fetch products
        const productIds = items.map((item) => item.productId);
        const products = await tx.product.findMany({ where: { id: { in: productIds } } });

        if (products.length !== productIds.length) {
          throw new Error('One or more products not found.');
        }

        let goodsAmount = 0;
        const orderItemsData = [];
        let sellerId: string | null = null;

        for (const item of items) {
          const product = products.find((p) => p.id === item.productId);
          if (!product) continue;

          if (product.quantity < item.quantity) {
            throw new Error(`Insufficient stock for product: ${product.name}.`);
          }

          if (sellerId === null) sellerId = product.sellerId;
          else if (sellerId !== product.sellerId) throw new Error('All items must be from the same seller.');

          goodsAmount += product.price * item.quantity;
          orderItemsData.push({
            productId: item.productId,
            quantity: item.quantity,
            price: product.price,
          });
        }

        if (!sellerId) throw new Error('No seller found for products.');

        const totalAmount = goodsAmount + deliveryFee;

        // Step 2: Buyer wallet check
        const buyerWallet = await tx.wallet.findUnique({ where: { userId: buyerId } });
        if (!buyerWallet || buyerWallet.Balance < totalAmount) {
          throw new Error('Insufficient funds.');
        }

        // Step 3: Create Order
        const newOrder = await tx.order.create({
          data: {
            buyerId,
            sellerId,
            goodsAmount,
            deliveryFee,
            status: OrderStatus.PROCESSING,
            shippingAddress,
            sellerContact,
            orderItems: {
              createMany: { data: orderItemsData },
            },
            paymentStatus: PaymentStatus.Paid
          },
        });

        const escrowHold = await holdInEscrow(
          {
            orderId: newOrder.id,
            buyerId,
            goodsAmount,
            deliveryFee,
            description: `Payment for order ${newOrder.id}`,
          },
          tx
        );

        // Step 4: Reduce stock
        for (const item of items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { quantity: { decrement: item.quantity } },
          });
        }

        return { newOrder, escrowHold };
      });

      return res.status(201).json({
        message: 'Order created successfully. Funds held in escrow.',
        order: result.newOrder,
        escrow: result.escrowHold,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid input.', errors: error.issues });
      }
      console.error('Order creation failed:', error);
      return res.status(500).json({ message: 'Failed to create order.' });
    }
  }
);


router.post(
  '/checkout',
  authenticateToken,
  checkout
);

router.get('/stats', authenticateToken, checkRole([UserRole.ADMIN, UserRole.ADMIN_LEVEL_1, UserRole.ADMIN_LEVEL_2, UserRole.ADMIN_LEVEL_3, UserRole.FARMER]), getOrderStats)


// Delivery person accepts an order
router.post(
  '/:orderId/accept',
  authenticateToken,
  checkRole([UserRole.DELIVERY_PERSON]),
  acceptOrder
);

// Delivery person marks as delivered
router.post(
  '/:orderId/deliver',
  authenticateToken,
  checkRole([UserRole.DELIVERY_PERSON]),
  deliverOrder
);

router.get('/search', searchOrders)

// Get user orders (both as buyer and seller)
router.get('/user', authenticateToken, getUserOrders)

export default router;
