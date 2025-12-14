// src/middlewares/authenticateToken.ts

import { Request, Response, NextFunction } from "express";
import admin from "../config/firebaseAdmin";
import prisma from "../utils/prisma";
import { UserRole } from "@prisma/client";
import { SessionRequest, getRequestSession } from "./sessionMiddleware";
import { mergeVisitorToUser } from "../services/identityMerge.service";
import { updateSession } from "../services/session.service";

// The AuthUser interface will now store the DB userId, not firebaseUid
export interface AuthUser {
  id: string; // This will be the user's UUID from PostgreSQL
  role: UserRole;
  firebaseUid?: string;
}

// Extend the Request type to include currentUser (Firebase) and user (from DB)
// Also extends SessionRequest to include session data
export interface CustomRequest extends SessionRequest {
  currentUser?: admin.auth.DecodedIdToken;
  user?: AuthUser;
}

export const authenticateToken = async (
  req: CustomRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication failed: No token provided or invalid format.",
    });
  }

  const idToken = authHeader.split("Bearer ")[1];
  
  try {
    // ✅ Verify Firebase ID token
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    if (!decodedToken) {
      return res
        .status(401)
        .json({ message: "Authentication failed: Invalid token." });
    }
    
    // ✅ Store Firebase user info
    req.currentUser = decodedToken;
    const firebaseUid = decodedToken.uid;

    // ✅ Find user in database by Firebase UID (not relying on custom claims)
    const userInDb = await prisma.user.findUnique({
      where: { firebaseUid: firebaseUid },
      select: { id: true, role: true, firebaseUid: true },
    });

    if (!userInDb) {
      return res
        .status(404)
        .json({ message: "Authentication failed: User not found in database." });
    }

    // ✅ Attach user info to request (using database ID, firebaseUid and role)
    req.user = {
      id: userInDb.id,
      role: userInDb.role,
      firebaseUid: userInDb.firebaseUid,
    } as unknown as AuthUser;

    // ✅ INTEGRATE WITH SESSION SYSTEM
    // If session middleware has run, merge visitor identity with user identity
    const session = getRequestSession(req);
    if (session && req.sessionId && !session.is_authenticated) {
      // This is a login/registration - merge visitor to user
      try {
        const mergeResult = await mergeVisitorToUser(
          req.sessionId,
          userInDb.id,
          session.visitor_id
        );

        // Update session cookie with new session ID (session rotation)
        const cookieOptions = {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax' as const,
          maxAge: 7 * 24 * 60 * 60 * 1000,
          path: '/',
        };
        res.cookie('ag_session_id', mergeResult.newSessionId, cookieOptions);

        // Update request session data
        req.sessionId = mergeResult.newSessionId;
        const updatedSession = await updateSession(mergeResult.newSessionId, userInDb.id);
        if (updatedSession) {
          req.session = updatedSession;
          req.isAuthenticated = true;
        }

        console.log(`Identity merged: visitor ${mergeResult.visitorId} → user ${mergeResult.userId} (${mergeResult.eventsBackfilled} events backfilled)`);
      } catch (mergeError) {
        console.error('Identity merge failed:', mergeError);
        // Continue with authentication even if merge fails (graceful degradation)
      }
    } else if (session && req.sessionId && session.is_authenticated) {
      // User is already authenticated, just update last_seen
      await updateSession(req.sessionId, userInDb.id);
    }

    next();
  } catch (error: any) {
    console.error("Error verifying Firebase ID token:", error);

    if (error.code === "auth/id-token-expired") {
      return res
        .status(401)
        .json({ message: "Authentication failed: Token expired." });
    }

    return res.status(401).json({
      message: "Authentication failed: Invalid token.",
      error: error.message,
    });
  }
};
