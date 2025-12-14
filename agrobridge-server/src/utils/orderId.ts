// src/utils/orderId.ts
/**
 * Simple order id generator that combines a prefix, a role-based letter code,
 * the current year-month, and a zero-padded incremental number using a
 * random seed when no persistent counter is available.
 *
 * Example output: ORD-F-202510-000123
 */
export function generateOrderId(prefix = 'ORD', roleCode = 'U', sequence?: number) {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const dateSegment = `${year}${month}`;

  // If a sequence is provided (preferable, e.g., from DB counter), use it.
  // Otherwise generate a pseudo-random 6-digit number.
  const seq = typeof sequence === 'number' ? sequence : Math.floor(100000 + Math.random() * 900000);
  const seqPadded = String(seq).padStart(6, '0');

  return `${prefix}-${roleCode}-${dateSegment}-${seqPadded}`;
}

export default generateOrderId;
