// Identity Merge Service
// Handles the critical transition from anonymous visitor to authenticated user
// Preserves all historical data by linking visitor_id to user_id
// Called during registration and login flows

import { rotateSession } from './session.service';
import { backfillVisitorEvents } from './visitorEvent.service';
import { registerPresence, removePresence } from './presence.service';

export interface IdentityMergeResult {
  newSessionId: string;
  visitorId: string;
  userId: string;
  eventsBackfilled: number;
}

/**
 * Merge visitor identity with user identity
 * This is the core function that preserves anonymous user data when they register/login
 * 
 * Process:
 * 1. Rotate session ID (session fixation protection)
 * 2. Link visitor_id to user_id in session
 * 3. Backfill all previous visitor events with user_id
 * 4. Update presence if WebSocket is connected
 * 
 * @param oldSessionId - Current session ID (will be rotated)
 * @param userId - User ID from authentication
 * @param visitorId - Visitor ID from current session
 * @returns IdentityMergeResult
 */
export const mergeVisitorToUser = async (
  oldSessionId: string,
  userId: string,
  visitorId: string
): Promise<IdentityMergeResult> => {
  // 1. Rotate session (creates new session_id, preserves visitor_id, links user_id)
  const { newSessionId, sessionData } = await rotateSession(oldSessionId, userId);

  // 2. Backfill all visitor events with user_id
  // This ensures all anonymous activity is linked to the user account
  const eventsBackfilled = await backfillVisitorEvents(visitorId, userId);

  // 3. Update presence if needed (WebSocket will handle this separately, but we ensure consistency)
  // Presence update happens in WebSocket connection handler

  return {
    newSessionId,
    visitorId: sessionData.visitor_id,
    userId,
    eventsBackfilled,
  };
};

/**
 * Get visitor ID from session
 * Helper function to extract visitor_id from session data
 * @param sessionId - Session ID
 * @returns Visitor ID or null
 */
export const getVisitorIdFromSession = async (sessionId: string): Promise<string | null> => {
  const { getSession } = await import('./session.service');
  const session = await getSession(sessionId);
  return session?.visitor_id || null;
};

