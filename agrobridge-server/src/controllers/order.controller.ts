// src/controllers/order.controller.ts

import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { CustomRequest } from '../middlewares/authenticateToken';
import { z } from 'zod';
import { OrderStatus, Wallet, UserRole, PaymentStatus, TransactionType, TransactionStatus, Status, Prisma } from '@prisma/client';
import { holdInEscrow, releaseEscrow } from '../services/escrow.service';
import { emitNotificationToUser } from '../index';
import { createTransaction } from '../services/transaction.service';

/**
 * Zod schema for a single item in the order.
 */
const orderItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1),
});

/**
 * Schema for creating an order.
 */
const createOrderSchema = z.object({
  items: z.array(orderItemSchema).min(1),
  deliveryFee: z.number().min(0).default(0),
  shippingAddress: z.string().min(5),
  sellerContact: z.string().optional(),
});

/**
 * Create Order
 */
export const createOrder = async (req: CustomRequest, res: Response) => {
  const { items, deliveryFee, shippingAddress, sellerContact } = createOrderSchema.parse(req.body);
  const userId = req.user?.id;

  if (!userId) return res.status(401).json({ message: 'User not authenticated.' });

  try {
    const orderResult = await prisma.$transaction(async (tx) => {
      // 1. Fetch product details
      const productIds = items.map((item) => item.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });

      let goodsAmount = 0;
      let sellerId: string | null = null;

      for (const item of items) {
        const product = products.find((p) => p.id === item.productId);
        if (!product) throw new Error(`Product ${item.productId} not found`);

        if (sellerId === null) sellerId = product.sellerId;
        else if (sellerId !== product.sellerId)
          throw new Error('All products in one order must be from the same seller');

        goodsAmount += product.price * item.quantity;
      }

      const totalAmount = goodsAmount + deliveryFee;

      // 2. Wallet check
      const userWallet: Wallet | null = await tx.wallet.findUnique({ where: { userId } });
      if (!userWallet) throw new Error('User wallet not found');
      if (userWallet.Balance < totalAmount)
        throw new Error('Insufficient funds in wallet.');

      const buyerProfile = await tx.user.findUnique({
        where: { id: userId },
        select: { phoneNumber: true },
      });

      // 3. Create order
      const newOrder = await tx.order.create({
        data: {
          buyerId: userId,
          sellerId: sellerId!,
          goodsAmount,
          deliveryFee,
          status: OrderStatus.PROCESSING,
          shippingAddress,
          sellerContact,
          buyerContact: buyerProfile?.phoneNumber,
          paymentStatus: PaymentStatus.Paid
        },
      });

      // 4. Hold funds in escrow
      await holdInEscrow(
        {
          orderId: newOrder.id,
          buyerId: userId,
          goodsAmount,
          deliveryFee,
          description: `Payment for order ${newOrder.id}`,
        },
        tx
      );

      // 5. Order items
      await tx.orderItem.createMany({
        data: items.map((item) => ({
          orderId: newOrder.id,
          productId: item.productId,
          quantity: item.quantity,
          price: products.find((p) => p.id === item.productId)?.price || 0,
        })),
      });

      return { newOrder };
    });

    res.status(201).json({ message: 'Order created successfully!', order: orderResult.newOrder });
  } catch (e: any) {
    console.error('Error creating order:', e);
    if (e.message.includes('Insufficient funds'))
      return res.status(402).json({ message: e.message });
    res.status(500).json({ message: 'Failed to create order.', error: e.message });
  }
};

/**
 * Accept Order (delivery person)
 */
export const acceptOrder = async (req: CustomRequest, res: Response) => {
  const { orderId } = req.params;
  const deliveryPersonId = req.user?.id;
  if (!deliveryPersonId) return res.status(401).json({ message: 'User not authenticated.' });

  try {
    const updatedOrder = await prisma.order.update({
      where: { id: orderId, status: OrderStatus.PROCESSING },
      data: { status: OrderStatus.ACCEPTED, deliveryPersonId },
    });

    res.status(200).json({ message: 'Order accepted.', order: updatedOrder });
  } catch (e: any) {
    res.status(400).json({ message: e.message || 'Failed to accept order.' });
  }
};

/**
 * Deliver Order (release escrow)
 */
export const deliverOrder = async (req: CustomRequest, res: Response) => {
  const { orderId } = req.params;
  const deliveryPersonId = req.user?.id;
  if (!deliveryPersonId) return res.status(401).json({ message: 'User not authenticated.' });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: {
          buyer: { select: { wallet: true } },
          seller: { select: { wallet: true } },
          deliveryPerson: { select: { wallet: true } },
        },
      });
      if (!order) throw new Error('Order not found.');
      if (order.status !== OrderStatus.ACCEPTED)
        throw new Error(`Order is currently '${order.status}', cannot deliver.`);
      if (order.deliveryPersonId !== deliveryPersonId)
        throw new Error('Forbidden. You are not assigned to this order.');

      await releaseEscrow(
        {
          orderId,
          sellerId: order.sellerId,
          courierId: deliveryPersonId,
          goodsAmount: order.goodsAmount,
          deliveryFee: order.deliveryFee ?? 0,
          description: `Order ${orderId}: delivery complete`,
        },
        tx
      );

      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.DELIVERED },
      });

      return updatedOrder;
    });

    res.status(200).json({ message: 'Order delivered and funds released.', order: result });
  } catch (e: any) {
    res.status(400).json({ message: e.message || 'Failed to deliver order.' });
  }
};

/**
 * Get Pending Orders
 */
export const getPendingOrders = async (req: CustomRequest, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      where: { status: OrderStatus.PROCESSING },
      include: {
        orderItems: { include: { product: true } },
        seller: { select: { id: true, firstName: true, phoneNumber: true } },
        buyer: { select: { id: true, firstName: true, phoneNumber: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.status(200).json({ message: 'Pending orders retrieved.', orders });
  } catch (e: any) {
    res.status(500).json({ message: e.message || 'Failed to fetch pending orders.' });
  }
};

export const getOrderStats = async (req: CustomRequest, res: Response) => {
  try {
    // Get order counts by status
    const [totalOrders, activeOrders, completedOrders, disputedOrders] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({
        where: { status: 'PROCESSING' }
      }),
      prisma.order.count({
        where: {
          status: 'DELIVERED'
        }
      }),
      prisma.order.count({
        where: {
          status: 'DISPUTED'
        }
      })
    ]);


    return res.status(200).json({

      totalOrders,
      activeOrders,
      completedOrders,
      disputedOrders


    });
  } catch (error: any) {
    console.error('Error fetching loan stats:', error);
    return res.status(500).json({ message: 'Failed to fetch loan statistics', error: error.message });
  }
};

/**
 * Checkout - Process multiple orders (grouped by seller), deduct funds, transfer to escrow, and assign delivery
 */
const checkoutSchema = z.object({
  buyerId: z.string().uuid(),
  items: z.array(orderItemSchema).min(1),
  deliveryFee: z.number().min(0).default(0),
  shippingAddress: z.string().min(5),
  paymentMethod: z.enum(['wallet', 'card']).default('wallet'),
});

export const checkout = async (req: CustomRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: 'User not authenticated.' });
  }

  try {
    const { buyerId, items, deliveryFee, shippingAddress, paymentMethod } = checkoutSchema.parse(req.body);

    if (req.user.id !== buyerId) {
      return res.status(403).json({ message: 'Forbidden. You cannot perform this action.' });
    }

    const result = await prisma.$transaction(async (tx) => {
      // Step 1: Fetch products and group by seller
      const productIds = items.map((item) => item.productId);
      const products = await tx.product.findMany({ where: { id: { in: productIds } } });

      if (products.length !== productIds.length) {
        throw new Error('One or more products not found.');
      }

      // Group items by seller
      const itemsBySeller = new Map<string, typeof items>();
      const sellerProducts = new Map<string, typeof products>();

      for (const item of items) {
        const product = products.find((p) => p.id === item.productId);
        if (!product) continue;

        if (product.quantity < item.quantity) {
          throw new Error(`Insufficient stock for product: ${product.name}.`);
        }

        const sellerId = product.sellerId;
        if (!itemsBySeller.has(sellerId)) {
          itemsBySeller.set(sellerId, []);
          sellerProducts.set(sellerId, []);
        }
        itemsBySeller.get(sellerId)!.push(item);
        sellerProducts.get(sellerId)!.push(product);
      }

      // Step 2: Check wallet balance
      const buyerWallet = await tx.wallet.findUnique({ where: { userId: buyerId } });
      if (!buyerWallet) throw new Error('Buyer wallet not found.');

      let totalAmount = 0;
      for (const [sellerId, sellerItems] of itemsBySeller) {
        const sellerProds = sellerProducts.get(sellerId)!;
        const goodsAmount = sellerItems.reduce(
          (sum, item) => sum + (sellerProds.find((p) => p.id === item.productId)?.price || 0) * item.quantity,
          0
        );
        totalAmount += goodsAmount + deliveryFee;
      }

      if (paymentMethod === 'wallet' && buyerWallet.Balance < totalAmount) {
        throw new Error('Insufficient funds in wallet.');
      }

      // Step 3: Deduct from buyer wallet
      let newBalance = buyerWallet.Balance;
      if (paymentMethod === 'wallet') {
        const updatedWallet = await tx.wallet.update({
          where: { userId: buyerId },
          data: { Balance: { decrement: totalAmount } },
        });
        newBalance = updatedWallet.Balance;
      }

      // Step 4: Create orders for each seller and assign delivery agents
      const buyerProfile = await tx.user.findUnique({
        where: { id: buyerId },
        select: { phoneNumber: true },
      });

      const createdOrders = [];
      const assignedDeliveryAgents = [];

      for (const [sellerId, sellerItems] of itemsBySeller) {
        const sellerProds = sellerProducts.get(sellerId)!;
        const goodsAmount = sellerItems.reduce(
          (sum, item) => sum + (sellerProds.find((p) => p.id === item.productId)?.price || 0) * item.quantity,
          0
        );

        // Create order
        const newOrder = await tx.order.create({
          data: {
            buyerId,
            sellerId,
            goodsAmount,
            deliveryFee,
            status: OrderStatus.PROCESSING,
            shippingAddress,
            buyerContact: buyerProfile?.phoneNumber,
            paymentStatus: paymentMethod === 'wallet' ? PaymentStatus.Paid : PaymentStatus.PENDING,
          },
        });

        // Create order items
        await tx.orderItem.createMany({
          data: sellerItems.map((item) => ({
            orderId: newOrder.id,
            productId: item.productId,
            quantity: item.quantity,
            price: sellerProds.find((p) => p.id === item.productId)?.price || 0,
          })),
        });

        // Update product quantities
        for (const item of sellerItems) {
          await tx.product.update({
            where: { id: item.productId },
            data: { quantity: { decrement: item.quantity } },
          });
        }

        // Hold funds in escrow
        await holdInEscrow(
          {
            orderId: newOrder.id,
            buyerId,
            goodsAmount,
            deliveryFee,
            description: `Payment for order ${newOrder.id}`,
          },
          tx
        );

        // Auto-assign delivery agent (find available delivery person)
        const deliveryAgent = await tx.user.findFirst({
          where: {
            role: UserRole.DELIVERY_PERSON,
            accountStatus: Status.ACTIVE,
          },
          include: {
            deliveryPartnerProfile: true,
          },
        });

        if (deliveryAgent) {
          await tx.order.update({
            where: { id: newOrder.id },
            data: { deliveryPersonId: deliveryAgent.id, status: OrderStatus.ACCEPTED },
          });

          // Create notification for delivery agent
          let notification = null;
          try {
            notification = await tx.notification.create({
              data: {
                userId: deliveryAgent.id,
                title: 'New Delivery Order',
                message: `You have been assigned a new delivery order: ${newOrder.id}. Please proceed to pick up the items.`,
                type: 'ORDER_UPDATE',
                referenceId: newOrder.id,
              },
            });

            await tx.userNotification.create({
              data: {
                userId: deliveryAgent.id,
                notificationId: notification.id,
              },
            });

            // Emit real-time notification
            if (notification) {
              emitNotificationToUser(deliveryAgent.id, {
                id: notification.id,
                notificationId: notification.id,
                title: notification.title,
                message: notification.message,
                type: notification.type,
                referenceId: notification.referenceId,
                isRead: false,
                createdAt: notification.createdAt.toISOString(),
              });
            }
          } catch (notifError: any) {
            // Log notification error but don't fail the checkout
            console.error('Error creating notification for delivery agent:', notifError);
          }

          assignedDeliveryAgents.push({
            orderId: newOrder.id,
            deliveryAgentId: deliveryAgent.id,
            deliveryAgentName: `${deliveryAgent.firstName} ${deliveryAgent.surName}`,
          });
        }

        createdOrders.push(newOrder);
      }

      // Create transaction record using the service function
      await createTransaction({
        tx,
        userId: buyerId,
        amount: totalAmount,
        type: TransactionType.PRODUCT_PAYMENT,
        status: TransactionStatus.COMPLETED,
        description: `Checkout for ${createdOrders.length} order(s)`,
        balanceAfter: Number(newBalance),
      });

      return {
        orders: createdOrders,
        assignedDeliveryAgents,
        totalAmount,
      };
    });

    res.status(201).json({
      success: true,
      message: 'Checkout completed successfully!',
      data: result,
    });
  } catch (error: any) {
    console.error('Checkout error:', error);
    console.error('Error stack:', error.stack);
    if (error.message?.includes('Insufficient')) {
      return res.status(402).json({ success: false, message: error.message });
    }
    if (error instanceof z.ZodError) {
      return res.status(400).json({ success: false, message: 'Invalid input.', errors: error.issues });
    }
    res.status(500).json({
      success: false,
      message: 'Failed to process checkout.',
      error: error.message || 'Unknown error',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

export const searchOrders = async (req: CustomRequest, res: Response) => {
  try {
    const { searchquerry } = req.query;
    const rawQuery = (searchquerry as string | undefined) ?? '';
    const query = rawQuery.toString().trim();

    let orders;

    // If no search term provided, return the most recent 100 orders
    if (!query) {
      orders = await prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: {
          orderNumber: true,
          buyer: {
            select: {
              id: true,
              firstName: true,
              surName: true,
              email: true,
            },
          },
          seller: {
            select: {
              id: true,
              firstName: true,
              surName: true,
            },
          },
          orderItems: {
            select: {
              product: {
                select: {
                  name: true,
                  unit: true,
                },
              },
              quantity: true,
              price: true,
            },
          },
          goodsAmount: true,
          status: true,
          createdAt: true,
          shippingAddress: true,
          paymentStatus: true,
          disputeReason: true,
        },
      });
    } else {
      // When a term is provided, search by human-facing order number
      orders = await prisma.order.findMany({
        where: { orderNumber: query },
        select: {
          orderNumber: true,
          buyer: {
            select: {
              id: true,
              firstName: true,
              surName: true,
              email: true,
            },
          },
          seller: {
            select: {
              id: true,
              firstName: true,
              surName: true,
            },
          },
          orderItems: {
            select: {
              product: {
                select: {
                  name: true,
                  unit: true,
                },
              },
              quantity: true,
              price: true,
            },
          },
          goodsAmount: true,
          status: true,
          createdAt: true,
          shippingAddress: true,
          paymentStatus: true,
          disputeReason: true,
        },
      });
    }

    return res.status(200).json({
      message: `Found ${orders.length} orders matching the search term "${query}"`,
      orders: orders.map((order) => ({
        orderId: order.orderNumber,
        customerId: order.buyer.id,
        customerName: `${order.buyer.firstName} ${order.buyer.surName}`,
        customerEmail: order.buyer.email,
        sellerId: order.seller.id,
        sellerName: `${order.seller.firstName} ${order.seller.surName}`,
        products: order.orderItems.map((product) => ({
          name: product.product.name,
          quantity: product.quantity,
          price: product.price,
          unit: product.product.unit,
        })),
        totalAmount: order.goodsAmount,
        status: order.status,
        orderDate: order.createdAt,
        deliveryDate: '24 hours',
        deliveryAddress: order.shippingAddress,
        paymentStatus: order.paymentStatus,
        disputeReason: order.disputeReason,
      })),
    });
  } catch (error: any) {
    console.error('Error searching orders:', error);
    return res.status(500).json({ message: 'Failed to search orders', error: error.message });
  }
};

/**
 * Get User Orders
 * Returns all orders for the authenticated user (both as buyer and seller)
 */
export const getUserOrders = async (req: CustomRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    // Fetch orders where user is either buyer or seller
    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { buyerId: userId },
          { sellerId: userId }
        ]
      },
      include: {
        buyer: {
          select: {
            id: true,
            firstName: true,
            surName: true,
            email: true,
          }
        },
        seller: {
          select: {
            id: true,
            firstName: true,
            surName: true,
            email: true,
          }
        },
        orderItems: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                unit: true,
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Transform orders to match frontend expectations
    const transformedOrders = orders.map((order) => ({
      id: order.id,
      orderId: order.orderNumber || order.id,
      product: order.orderItems[0]?.product ? {
        id: order.orderItems[0].product.id,
        name: order.orderItems[0].product.name,
        price: order.orderItems[0].product.price,
      } : undefined,
      productId: order.orderItems[0]?.productId,
      productName: order.orderItems[0]?.product?.name,
      customer: order.buyer ? {
        firstName: order.buyer.firstName,
        surname: order.buyer.surName,
      } : undefined,
      supplier: order.seller ? {
        firstName: order.seller.firstName,
        surname: order.seller.surName,
      } : undefined,
      totalAmount: order.goodsAmount,
      goodsAmount: order.goodsAmount,
      quantity: order.orderItems.reduce((sum, item) => sum + item.quantity, 0),
      status: order.status,
      createdAt: order.createdAt.toISOString(),
      date: order.createdAt.toISOString(),
      deliveryDate: undefined, // Not available in Order model
      paymentMethod: undefined, // Not available in Order model (paymentStatus is available)
      paymentStatus: order.paymentStatus,
      notes: undefined, // Not available in Order model
    }));

    return res.status(200).json({
      message: 'Orders retrieved successfully.',
      orders: transformedOrders,
    });
  } catch (error: any) {
    console.error('Error fetching user orders:', error);
    return res.status(500).json({ message: 'Failed to retrieve orders.', error: error.message });
  }
};
