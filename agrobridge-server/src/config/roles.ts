// src/config/roles.ts
// -------------------------------------------------------------
// Defines the hierarchy of roles in the system.
// Higher numbers = higher privileges.
// All roles from the Prisma UserRole enum are included.
// -------------------------------------------------------------

import { UserRole } from "@prisma/client";

// Role hierarchy: higher number = higher privilege
export const RoleHierarchy: Record<UserRole, number> = {
  // --- System / Admin roles ---
  [UserRole.SYSTEM]: 5,             // Super admin / internal system
  [UserRole.ADMIN_LEVEL_1]: 4,      // Highest privilege admin
  [UserRole.ADMIN_LEVEL_2]: 3,      // Mid-level admin
  [UserRole.ADMIN_LEVEL_3]: 2,      // Lowest numbered admin level
  [UserRole.ADMIN]: 1,              // Legacy / fallback admin (lowest admin privilege)
 
  // --- Core users ---
  [UserRole.FARMER]: 0,
  [UserRole.INVESTOR]: 0,
  [UserRole.BUSINESS]: 0,
  [UserRole.SUPPLIER]: 0,
  [UserRole.CUSTOMER]: 0,
  [UserRole.COOPERATIVE_MEMBER]: 0, // Cooperative members

  // --- Worker & delivery roles ---
  [UserRole.LABOR_WORKER]: 0,
  [UserRole.DELIVERY_PARTNER]: 0,
  [UserRole.DELIVERY_PERSON]: 0,

  // --- Organizations ---
  [UserRole.ORGANIZATION]: 0,
};
