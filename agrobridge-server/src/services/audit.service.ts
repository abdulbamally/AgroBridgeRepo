// src/services/audit.service.ts
// -------------------------------------------------------------
// Audit Service
// Centralized logging for user/admin/system actions
// Safe: failures here won’t break workflows
// -------------------------------------------------------------

import { UserRole } from "@prisma/client";
import prisma from "../utils/prisma"; // ✅ use shared Prisma instance

/**
 * Write an entry to the AuditLog table
 * - Non-blocking: logging failures do not throw
 */
export async function logAudit({
  userId,
  role,
  action,
  details,
}: {
  userId: string;
  role: UserRole;
  action: string;
  details?: unknown; // ✅ safer than `any`
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        role,
        action,
        details: details ? JSON.stringify(details) : null,
      },
    });
  } catch (err) {
    console.error("❌ [AuditService] Failed to log audit action:", err);
    // Do not throw — logging must never block workflow
  }
}
