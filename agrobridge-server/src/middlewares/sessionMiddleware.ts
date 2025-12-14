// Universal Session Middleware
// Handles session management for ALL visitors (anonymous and authenticated)
// Creates sessions on first visit, manages cookies, updates last_seen
// This middleware runs on every request and ensures every visitor has a session

import { Request, Response, NextFunction } from 'express';
import {
  getSession,
  createSession,
  updateSession,
  generateSessionId,
  generateVisitorId,
  SessionData,
} from '../services/session.service';
import { createVisitorEvent } from '../services/visitorEvent.service';

// Cookie names
const SESSION_COOKIE_NAME = 'ag_session_id';
const VISITOR_COOKIE_NAME = 'ag_visitor_id';

// Cookie options
const getCookieOptions = (isProduction: boolean = process.env.NODE_ENV === 'production') => ({
  httpOnly: true, // Prevent XSS attacks
  secure: isProduction, // HTTPS only in production
  sameSite: 'lax' as const, // CSRF protection
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days (for visitor_id cookie)
  path: '/',
});

// Extend Express Request to include session data
export interface SessionRequest extends Request {
  session?: SessionData;
  sessionId?: string;
  visitorId?: string;
  isAuthenticated?: boolean;
}

/**
 * Get client IP address from request
 * Handles proxies and load balancers
 */
const getClientIp = (req: Request): string | null => {
  return (
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    (req.headers['x-real-ip'] as string) ||
    req.socket.remoteAddress ||
    null
  );
};

/**
 * Get user agent from request
 */
const getUserAgent = (req: Request): string | null => {
  return req.headers['user-agent'] || null;
};

/**
 * Universal Session Middleware
 * 
 * This middleware:
 * 1. Creates a session for every visitor (anonymous or authenticated)
 * 2. Manages session cookies (ag_session_id, ag_visitor_id)
 * 3. Updates last_seen on every request (sliding expiration)
 * 4. Tracks basic events (page views)
 * 
 * Identity Layers:
 * - Visitor Identity: Anonymous, cookie-based (ag_visitor_id)
 * - Session Identity: Per-visit, short-lived (ag_session_id)
 * - User Identity: Authenticated account (handled by auth middleware)
 * - Presence Identity: Online/offline (handled by WebSocket)
 */
export const sessionMiddleware = async (
  req: SessionRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const ipAddress = getClientIp(req);
    const userAgent = getUserAgent(req);

    // Get or generate visitor_id from cookie
    let visitorId = req.cookies[VISITOR_COOKIE_NAME];
    if (!visitorId) {
      visitorId = generateVisitorId();
      // Set visitor_id cookie (long-lived, persists across sessions)
      res.cookie(VISITOR_COOKIE_NAME, visitorId, getCookieOptions());
    }

    // Get session_id from cookie
    let sessionId = req.cookies[SESSION_COOKIE_NAME];

    // Try to get existing session
    let session: SessionData | null = null;
    if (sessionId) {
      session = await getSession(sessionId);
    }

    // If no session exists or session expired, create new one
    if (!session) {
      sessionId = generateSessionId();
      session = await createSession(sessionId, visitorId, ipAddress, userAgent, null);
      // Set session_id cookie
      res.cookie(SESSION_COOKIE_NAME, sessionId, getCookieOptions());
    } else {
      // Update last_seen (sliding expiration)
      session = await updateSession(sessionId);
      if (!session) {
        // Session expired between check and update, create new one
        sessionId = generateSessionId();
        session = await createSession(sessionId, visitorId, ipAddress, userAgent, null);
        res.cookie(SESSION_COOKIE_NAME, sessionId, getCookieOptions());
      }
    }

    // Attach session data to request
    req.session = session;
    req.sessionId = sessionId;
    req.visitorId = visitorId;
    req.isAuthenticated = session.is_authenticated;

    // Track page view event (async, don't block request)
    // This persists to database and survives session expiry
    createVisitorEvent({
      visitorId: visitorId,
      sessionId: sessionId,
      userId: session.user_id || null,
      eventType: 'page_view',
      payload: {
        path: req.path,
        method: req.method,
      },
      ipAddress: ipAddress,
      userAgent: userAgent,
    }).catch((err) => {
      // Log but don't fail request if event tracking fails
      console.error('Failed to track visitor event:', err);
    });

    next();
  } catch (error) {
    console.error('Session middleware error:', error);
    // Don't fail the request if session management fails
    // Continue without session (graceful degradation)
    next();
  }
};

/**
 * Helper middleware to require authentication
 * Use this after sessionMiddleware to ensure user is authenticated
 */
export const requireAuth = (
  req: SessionRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.isAuthenticated || !req.session?.user_id) {
    return res.status(401).json({
      message: 'Authentication required',
    });
  }
  next();
};

/**
 * Helper to get session from request
 * Returns null if session middleware hasn't run
 */
export const getRequestSession = (req: SessionRequest): SessionData | null => {
  return req.session || null;
};

