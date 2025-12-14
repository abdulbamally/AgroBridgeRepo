// Presence Service - WebSocket presence tracking in Redis
// Key pattern: presence:{visitor_or_user_id}
// TTL: 60 seconds (requires heartbeat/ping to keep alive)
// Anonymous users use visitor_id, authenticated users use user_id

import { getRedis } from '../config/redis';

export interface PresenceData {
  socket_id: string;
  status: 'online' | 'offline';
  last_ping: number; // Unix timestamp
  visitor_id?: string; // For anonymous users
  user_id?: string; // For authenticated users
}

const PRESENCE_TTL = 60; // 60 seconds - requires heartbeat to stay alive

/**
 * Register presence for a visitor or user
 * @param identityId - visitor_id (for anonymous) or user_id (for authenticated)
 * @param socketId - WebSocket socket ID
 * @param isAuthenticated - Whether the user is authenticated
 */
export const registerPresence = async (
  identityId: string,
  socketId: string,
  isAuthenticated: boolean
): Promise<void> => {
  const redis = getRedis();
  const key = `presence:${identityId}`;
  
  const presenceData: PresenceData = {
    socket_id: socketId,
    status: 'online',
    last_ping: Date.now(),
    ...(isAuthenticated ? { user_id: identityId } : { visitor_id: identityId }),
  };

  await redis.setEx(key, PRESENCE_TTL, JSON.stringify(presenceData));
};

/**
 * Update presence heartbeat (ping)
 * Extends TTL to keep presence alive
 * @param identityId - visitor_id or user_id
 */
export const updatePresencePing = async (identityId: string): Promise<void> => {
  const redis = getRedis();
  const key = `presence:${identityId}`;
  
  const existing = await redis.get(key);
  if (existing) {
    const presence: PresenceData = JSON.parse(existing);
    presence.last_ping = Date.now();
    await redis.setEx(key, PRESENCE_TTL, JSON.stringify(presence));
  }
};

/**
 * Remove presence (user disconnected)
 * @param identityId - visitor_id or user_id
 */
export const removePresence = async (identityId: string): Promise<void> => {
  const redis = getRedis();
  const key = `presence:${identityId}`;
  await redis.del(key);
};

/**
 * Get presence data
 * @param identityId - visitor_id or user_id
 * @returns PresenceData or null if not found/expired
 */
export const getPresence = async (identityId: string): Promise<PresenceData | null> => {
  const redis = getRedis();
  const key = `presence:${identityId}`;
  
  const data = await redis.get(key);
  if (!data) {
    return null;
  }

  return JSON.parse(data) as PresenceData;
};

/**
 * Check if a user/visitor is online
 * @param identityId - visitor_id or user_id
 * @returns boolean
 */
export const isOnline = async (identityId: string): Promise<boolean> => {
  const presence = await getPresence(identityId);
  return presence !== null && presence.status === 'online';
};

/**
 * Get all online users (authenticated only)
 * Scans presence keys and filters for user_id
 * @returns Array of user IDs that are online
 */
export const getOnlineUsers = async (): Promise<string[]> => {
  const redis = getRedis();
  const pattern = `presence:*`;
  const onlineUsers: string[] = [];

  const keys = await redis.keys(pattern);
  
  for (const key of keys) {
    const data = await redis.get(key);
    if (data) {
      const presence: PresenceData = JSON.parse(data);
      if (presence.user_id && presence.status === 'online') {
        onlineUsers.push(presence.user_id);
      }
    }
  }

  return onlineUsers;
};

