// src/controllers/auth.controller.ts
import { Request, Response } from "express";
import admin from "../config/firebaseAdmin";
import prisma from "../utils/prisma";
import { UserRole } from "@prisma/client";

// --- DEPRECATED: Generate Custom Firebase Token ---
// ⚠️ SECURITY WARNING: This endpoint is disabled because it doesn't verify passwords.
// Use Firebase Client SDK for authentication instead:
// 1. Frontend: signInWithEmailAndPassword() -> getIdToken()
// 2. Backend: Use the ID token in Authorization header

export const generateCustomToken = async (req: Request, res: Response) => {
  return res.status(410).json({
    message: "This endpoint has been disabled for security reasons. Please use Firebase Client SDK authentication.",
    instructions: {
      frontend: "Use signInWithEmailAndPassword() then getIdToken()",
      backend: "Send ID token in Authorization: Bearer <token> header"
    }
  });
};

// Alternative: If you need server-side authentication for admin purposes,
// implement proper password verification or use service accounts
