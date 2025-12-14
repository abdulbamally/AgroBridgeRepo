// Session Routes
// Handles session management endpoints

import { Router } from 'express';
import {
  logout,
  logoutAll,
  getSessions,
  revokeSession,
  getCurrentSession,
} from '../controllers/session.controller';
import { authenticateToken } from '../middlewares/authenticateToken';
import { sessionMiddleware } from '../middlewares/sessionMiddleware';

const router = Router();

// All routes require session middleware (universal session management)
router.use(sessionMiddleware);

// Get current session info (no auth required - works for anonymous users)
router.get('/current', getCurrentSession);

// Logout current session (no auth required - works for anonymous users)
router.post('/logout', logout);

// Authenticated routes
router.use(authenticateToken);

// Logout from all devices
router.post('/logout-all', logoutAll);

// Get all active sessions
router.get('/sessions', getSessions);

// Revoke a specific session
router.delete('/sessions/:sessionId', revokeSession);

export default router;

