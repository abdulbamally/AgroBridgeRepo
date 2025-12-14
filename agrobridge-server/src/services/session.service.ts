// Session Service - Redis-based session management
// Handles universal session management for both anonymous and authenticated users
// Key pattern: session:{session_id}
// TTL: 30 minutes for anonymous, 7 days for authenticated (sliding expiration)

import { getRedis } from '../config/redis';
import { randomUUID } from 'crypto';

export interface SessionData {
    visitor_id: string; // Persistent visitor UUID (survives session rotation)
    user_id: string | null; // User ID if authenticated
    is_authenticated: boolean;
    created_at: number; // Unix timestamp
    last_seen: number; // Unix timestamp (updated on each access)
    ip_address: string | null;
    user_agent: string | null;
    device_fingerprint?: string; // Hash of user-agent + IP for soft fingerprinting
}

// TTL constants (in seconds)
const ANONYMOUS_SESSION_TTL = 30 * 60; // 30 minutes
const AUTHENTICATED_SESSION_TTL = 7 * 24 * 60 * 60; // 7 days

/**
 * Generate a new session ID
 */
export const generateSessionId = (): string => {
    return randomUUID();
};

/**
 * Generate a new visitor ID
 */
export const generateVisitorId = (): string => {
    return randomUUID();
};

/**
 * Create a device fingerprint hash (soft fingerprinting)
 * Combines user-agent and IP address for basic device identification
 */
export const generateDeviceFingerprint = (userAgent: string | null, ipAddress: string | null): string => {
    const crypto = require('crypto');
    const combined = `${userAgent || 'unknown'}|${ipAddress || 'unknown'}`;
    return crypto.createHash('sha256').update(combined).digest('hex').substring(0, 16);
};

/**
 * Create a new session in Redis
 * @param sessionId - New session ID (generated on session rotation)
 * @param visitorId - Visitor ID (persists across sessions)
 * @param ipAddress - Client IP address
 * @param userAgent - Client user agent string
 * @param userId - Optional user ID if authenticated
 * @returns SessionData
 */
export const createSession = async (
    sessionId: string,
    visitorId: string,
    ipAddress: string | null,
    userAgent: string | null,
    userId: string | null = null
): Promise<SessionData> => {
    const redis = getRedis();
    const now = Date.now();
    const isAuthenticated = userId !== null;

    const sessionData: SessionData = {
        visitor_id: visitorId,
        user_id: userId,
        is_authenticated: isAuthenticated,
        created_at: now,
        last_seen: now,
        ip_address: ipAddress,
        user_agent: userAgent,
        device_fingerprint: generateDeviceFingerprint(userAgent, ipAddress),
    };

    const ttl = isAuthenticated ? AUTHENTICATED_SESSION_TTL : ANONYMOUS_SESSION_TTL;
    const key = `session:${sessionId}`;

    await redis.setEx(key, ttl, JSON.stringify(sessionData));

    return sessionData;
};

/**
 * Get session data from Redis
 * @param sessionId - Session ID to retrieve
 * @returns SessionData or null if not found/expired
 */
export const getSession = async (sessionId: string): Promise<SessionData | null> => {
    const redis = getRedis();
    const key = `session:${sessionId}`;

    const data = await redis.get(key);
    if (!data) {
        return null;
    }

    return JSON.parse(data) as SessionData;
};

/**
 * Update session last_seen timestamp and extend TTL (sliding expiration)
 * This is called on every request to keep active sessions alive
 * @param sessionId - Session ID to update
 * @param userId - Optional user ID (if session is being authenticated)
 * @returns Updated SessionData or null if session not found
 */
export const updateSession = async (
    sessionId: string,
    userId: string | null = null
): Promise<SessionData | null> => {
    const redis = getRedis();
    const key = `session:${sessionId}`;

    const existing = await getSession(sessionId);
    if (!existing) {
        return null;
    }

    // Update session data
    const updated: SessionData = {
        ...existing,
        last_seen: Date.now(),
        user_id: userId !== null ? userId : existing.user_id,
        is_authenticated: userId !== null || existing.is_authenticated,
    };

    // Determine TTL based on authentication status
    const ttl = updated.is_authenticated ? AUTHENTICATED_SESSION_TTL : ANONYMOUS_SESSION_TTL;

    await redis.setEx(key, ttl, JSON.stringify(updated));

    return updated;
};

/**
 * Rotate session ID (session fixation protection)
 * Creates a new session with the same visitor_id but new session_id
 * Used when user logs in or registers
 * @param oldSessionId - Current session ID
 * @param userId - User ID to associate with new session
 * @returns New session ID and SessionData
 */
export const rotateSession = async (
    oldSessionId: string,
    userId: string
): Promise<{ newSessionId: string; sessionData: SessionData }> => {
    const oldSession = await getSession(oldSessionId);
    if (!oldSession) {
        throw new Error('Cannot rotate: old session not found');
    }

    // Generate new session ID
    const newSessionId = generateSessionId();

    // Create new session with same visitor_id but new session_id
    const newSessionData = await createSession(
        newSessionId,
        oldSession.visitor_id, // Preserve visitor_id
        oldSession.ip_address,
        oldSession.user_agent,
        userId
    );

    // Delete old session
    await deleteSession(oldSessionId);

    return {
        newSessionId,
        sessionData: newSessionData,
    };
};

/**
 * Delete a session from Redis
 * @param sessionId - Session ID to delete
 */
export const deleteSession = async (sessionId: string): Promise<void> => {
    const redis = getRedis();
    const key = `session:${sessionId}`;
    await redis.del(key);
};

/**
 * Delete all sessions for a user (logout from all devices)
 * @param userId - User ID whose sessions should be deleted
 * @returns Number of sessions deleted
 */
export const deleteAllUserSessions = async (userId: string): Promise<number> => {
    const redis = getRedis();
    const pattern = `session:*`;
    let deletedCount = 0;

    // Scan for all session keys
    const keys = await redis.keys(pattern);

    for (const key of keys) {
        const data = await redis.get(key);
        if (data) {
            const session: SessionData = JSON.parse(data);
            if (session.user_id === userId) {
                await redis.del(key);
                deletedCount++;
            }
        }
    }

    return deletedCount;
};

/**
 * Get all active sessions for a user
 * @param userId - User ID
 * @returns Array of session IDs and their data
 */
export const getUserSessions = async (userId: string): Promise<Array<{ sessionId: string; data: SessionData }>> => {
    const redis = getRedis();
    const pattern = `session:*`;
    const sessions: Array<{ sessionId: string; data: SessionData }> = [];

    const keys = await redis.keys(pattern);

    for (const key of keys) {
        const data = await redis.get(key);
        if (data) {
            const session: SessionData = JSON.parse(data);
            if (session.user_id === userId) {
                const sessionId = key.replace('session:', '');
                sessions.push({ sessionId, data: session });
            }
        }
    }

    return sessions;
};

/**
 * Cleanup expired sessions (called by cleanup job)
 * Redis TTL handles expiration automatically, but this can be used for logging/analytics
 */
export const cleanupExpiredSessions = async (): Promise<void> => {
    // Redis automatically deletes keys when TTL expires
    // This function can be used for logging or additional cleanup if needed
    const redis = getRedis();
    const pattern = `session:*`;
    const keys = await redis.keys(pattern);

    // Check which sessions are still valid (optional logging)
    for (const key of keys) {
        const ttl = await redis.ttl(key);
        if (ttl < 0) {
            // Session expired but key still exists (shouldn't happen, but cleanup)
            await redis.del(key);
        }
    }
};

