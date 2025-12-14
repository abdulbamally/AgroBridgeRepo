import { PrismaClient } from '@prisma/client';
import { generateOrderId } from '../src/utils/orderId';

const prisma = new PrismaClient();

async function backfillOrderNumbers() {
  console.log('Starting order number backfill...');
  
  try {
    // Get all orders without order numbers
    const orders = await prisma.order.findMany({
      where: { orderNumber: null },
      include: { seller: true }, // Include seller to get their role for the role code
      orderBy: { createdAt: 'asc' } // Process oldest first
    });

    console.log(`Found ${orders.length} orders to backfill`);

    let counter = 1;
    for (const order of orders) {
      // Get role code from seller's role (first letter, or 'U' for unknown)
      const roleCode = order.seller?.role?.charAt(0) || 'U';
      
      // Generate order number with sequential counter
      const orderNumber = generateOrderId('ORD', roleCode, counter);
      
      // Update the order
      await prisma.order.update({
        where: { id: order.id },
        data: { orderNumber }
      });

      console.log(`Updated order ${order.id} with number ${orderNumber}`);
      counter++;
    }

    console.log('Backfill complete!');
  } catch (error) {
    console.error('Error during backfill:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the backfill
backfillOrderNumbers()
  .catch(console.error);
