"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateOrderId = generateOrderId;
// src/utils/orderId.ts
/**
 * Simple order id generator that combines a prefix, a role-based letter code,
 * the current year-month, and a zero-padded incremental number using a
 * random seed when no persistent counter is available.
 *
 * Example output: ORD-F-202510-000123
 */
function generateOrderId(prefix, roleCode, sequence) {
    if (prefix === void 0) { prefix = 'ORD'; }
    if (roleCode === void 0) { roleCode = 'U'; }
    var now = new Date();
    var year = now.getFullYear();
    var month = String(now.getMonth() + 1).padStart(2, '0');
    var dateSegment = "".concat(year).concat(month);
    // If a sequence is provided (preferable, e.g., from DB counter), use it.
    // Otherwise generate a pseudo-random 6-digit number.
    var seq = typeof sequence === 'number' ? sequence : Math.floor(100000 + Math.random() * 900000);
    var seqPadded = String(seq).padStart(6, '0');
    return "".concat(prefix, "-").concat(roleCode, "-").concat(dateSegment, "-").concat(seqPadded);
}
exports.default = generateOrderId;
