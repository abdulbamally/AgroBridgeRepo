// Redis Configuration for Session Management
// Redis is used for:
// 1. Session state (session:{session_id}) - TTL-based, sliding expiration
// 2. Presence tracking (presence:{visitor_or_user_id}) - WebSocket online/offline status

import { createClient, RedisClientType } from 'redis';

let redisClient: RedisClientType | null = null;

/**
 * Initialize Redis client connection
 * Uses REDIS_URL from environment or defaults to localhost:6379
 */
export const initRedis = async (): Promise<RedisClientType> => {
    if (redisClient && redisClient.isOpen) {
        return redisClient;
    }

    const redisUrl = process.env.REDIS_URL;

    redisClient = createClient({
        url: redisUrl,
        socket: {
            reconnectStrategy: (retries: number) => {
                if (retries > 10) {
                    console.error('Redis: Max reconnection attempts reached');
                    return new Error('Max reconnection attempts reached');
                }
                return Math.min(retries * 100, 3000);
            },
        },
    });

    redisClient.on('error', (err: Error) => {
        console.error('Redis Client Error:', err);
    });

    redisClient.on('connect', () => {
        console.log('✅ Redis connected');
    });

    redisClient.on('disconnect', () => {
        console.warn('⚠️ Redis disconnected');
    });

    await redisClient.connect();
    return redisClient;
};

/**
 * Get Redis client instance
 * Throws if Redis is not initialized
 */
export const getRedis = (): RedisClientType => {
    if (!redisClient || !redisClient.isOpen) {
        throw new Error('Redis client not initialized. Call initRedis() first.');
    }
    return redisClient;
};

/**
 * Gracefully close Redis connection
 */
export const closeRedis = async (): Promise<void> => {
    if (redisClient && redisClient.isOpen) {
        await redisClient.quit();
        redisClient = null;
    }
};

export default redisClient;

