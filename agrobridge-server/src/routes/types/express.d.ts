// src/types/express.d.ts

import { UserRole } from "@prisma/client";
import { DecodedIdToken } from "firebase-admin/auth";

// -------------------------------------------------------------
// Extend Express Request interface with custom properties
// -------------------------------------------------------------
declare global {
  namespace Express {
    export interface Request {
      // Firebase decoded token (from authentication middleware)
      currentUser?: DecodedIdToken;

      // Our application-level user info
      user?: {
        id: string;
        role: UserRole;
        email?: string;
        fullName?: string;
      };
    }
  }
}

export {};
