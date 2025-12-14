// Session Controller
// Handles session management endpoints: logout, list sessions, revoke sessions

import { Response } from 'express';
import { CustomRequest } from '../middlewares/authenticateToken';
import { SessionRequest } from '../middlewares/sessionMiddleware';
import {
  deleteSession,
  deleteAllUserSessions,
  getUserSessions,
} from '../services/session.service';
import { removePresence } from '../services/presence.service';

/**
 * Logout current session
 * Deletes the current session and removes presence
 */
export const logout = async (req: CustomRequest, res: Response): Promise<void> => {
  try {
    if (!req.sessionId) {
      return res.status(400).json({ message: 'No active session' });
    }

    // Delete session from Redis
    await deleteSession(req.sessionId);

    // Remove presence if exists
    if (req.visitorId) {
      await removePresence(req.visitorId);
    }
    if (req.user?.id) {
      await removePresence(req.user.id);
    }

    // Clear cookies
    res.clearCookie('ag_session_id', { path: '/' });
    // Note: We don't clear visitor_id cookie to preserve analytics continuity

    res.json({
      message: 'Logged out successfully',
    });
  } catch (error: any) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Failed to logout', error: error.message });
  }
};

/**
 * Logout from all devices
 * Deletes all sessions for the authenticated user
 */
export const logoutAll = async (req: CustomRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Delete all user sessions
    const deletedCount = await deleteAllUserSessions(req.user.id);

    // Remove presence
    await removePresence(req.user.id);

    // Clear cookies
    res.clearCookie('ag_session_id', { path: '/' });

    res.json({
      message: 'Logged out from all devices',
      sessionsDeleted: deletedCount,
    });
  } catch (error: any) {
    console.error('Logout all error:', error);
    res.status(500).json({ message: 'Failed to logout from all devices', error: error.message });
  }
};

/**
 * Get all active sessions for the authenticated user
 * Returns list of sessions with device info and last activity
 */
export const getSessions = async (req: CustomRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const sessions = await getUserSessions(req.user.id);

    // Format response (don't expose sensitive data)
    const formattedSessions = sessions.map(({ sessionId, data }) => ({
      sessionId: sessionId === req.sessionId ? 'current' : sessionId.substring(0, 8) + '...',
      deviceInfo: data.user_agent || 'Unknown',
      ipAddress: data.ip_address || 'Unknown',
      lastActivity: new Date(data.last_seen).toISOString(),
      createdAt: new Date(data.created_at).toISOString(),
      isCurrent: sessionId === req.sessionId,
    }));

    res.json({
      sessions: formattedSessions,
      count: formattedSessions.length,
    });
  } catch (error: any) {
    console.error('Get sessions error:', error);
    res.status(500).json({ message: 'Failed to get sessions', error: error.message });
  }
};

/**
 * Revoke a specific session
 * Allows user to logout from a specific device
 */
export const revokeSession = async (req: CustomRequest, res: Response): Promise<void> => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const { sessionId } = req.params;
    if (!sessionId) {
      return res.status(400).json({ message: 'Session ID required' });
    }

    // Get all user sessions to verify ownership
    const userSessions = await getUserSessions(req.user.id);
    const targetSession = userSessions.find((s) => s.sessionId === sessionId);

    if (!targetSession) {
      return res.status(404).json({ message: 'Session not found or not owned by user' });
    }

    // Don't allow revoking current session (use logout instead)
    if (sessionId === req.sessionId) {
      return res.status(400).json({ message: 'Cannot revoke current session. Use logout instead.' });
    }

    // Delete the session
    await deleteSession(sessionId);

    res.json({
      message: 'Session revoked successfully',
    });
  } catch (error: any) {
    console.error('Revoke session error:', error);
    res.status(500).json({ message: 'Failed to revoke session', error: error.message });
  }
};

/**
 * Get current session info
 * Returns information about the current session
 */
export const getCurrentSession = async (req: SessionRequest, res: Response): Promise<void> => {
  try {
    if (!req.session) {
      return res.status(400).json({ message: 'No active session' });
    }

    res.json({
      sessionId: req.sessionId?.substring(0, 8) + '...',
      visitorId: req.visitorId?.substring(0, 8) + '...',
      isAuthenticated: req.isAuthenticated || false,
      userId: req.session.user_id || null,
      createdAt: new Date(req.session.created_at).toISOString(),
      lastActivity: new Date(req.session.last_seen).toISOString(),
    });
  } catch (error: any) {
    console.error('Get current session error:', error);
    res.status(500).json({ message: 'Failed to get session info', error: error.message });
  }
};

