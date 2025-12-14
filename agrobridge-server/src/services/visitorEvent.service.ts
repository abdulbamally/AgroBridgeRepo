// Visitor Event Tracking Service
// Persists visitor events to database (PostgreSQL)
// Events survive session expiry and browser restarts
// Enables identity merge on registration/login

import prisma from '../utils/prisma';

export type VisitorEventType =
  | 'page_view'
  | 'product_view'
  | 'cart_action'
  | 'loan_view'
  | 'search'
  | 'market_interaction'
  | 'product_click'
  | 'order_view'
  | 'wallet_view'
  | 'profile_view'
  | 'other';

export interface CreateVisitorEventInput {
  visitorId: string; // Anonymous visitor UUID
  sessionId: string; // Current session UUID
  userId?: string | null; // User ID if authenticated (nullable)
  eventType: VisitorEventType;
  payload?: Record<string, any>; // Flexible JSON payload
  ipAddress?: string | null;
  userAgent?: string | null;
}

/**
 * Create a visitor event record
 * Events are persisted to database and survive session expiry
 * @param input - Event data
 * @returns Created event record
 */
export const createVisitorEvent = async (
  input: CreateVisitorEventInput
): Promise<any> => {
  return await prisma.visitorEvent.create({
    data: {
      visitorId: input.visitorId,
      sessionId: input.sessionId,
      userId: input.userId || null,
      eventType: input.eventType,
      payload: input.payload || {},
      ipAddress: input.ipAddress || null,
      userAgent: input.userAgent || null,
    },
  });
};

/**
 * Backfill visitor events with user_id
 * Called during identity merge when visitor registers/logs in
 * Updates all events for a visitor_id to include the user_id
 * @param visitorId - Visitor ID to backfill
 * @param userId - User ID to associate with events
 * @returns Number of events updated
 */
export const backfillVisitorEvents = async (
  visitorId: string,
  userId: string
): Promise<number> => {
  const result = await prisma.visitorEvent.updateMany({
    where: {
      visitorId: visitorId,
      userId: null, // Only update events that don't already have a user_id
    },
    data: {
      userId: userId,
    },
  });

  return result.count;
};

/**
 * Get events for a visitor
 * @param visitorId - Visitor ID
 * @param limit - Maximum number of events to return
 * @returns Array of events
 */
export const getVisitorEvents = async (
  visitorId: string,
  limit: number = 100
): Promise<any[]> => {
  return await prisma.visitorEvent.findMany({
    where: {
      visitorId: visitorId,
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: limit,
  });
};

/**
 * Get events for a user (after identity merge)
 * @param userId - User ID
 * @param limit - Maximum number of events to return
 * @returns Array of events
 */
export const getUserEvents = async (
  userId: string,
  limit: number = 100
): Promise<any[]> => {
  return await prisma.visitorEvent.findMany({
    where: {
      userId: userId,
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: limit,
  });
};

/**
 * Get events by type for analytics
 * @param eventType - Event type to filter by
 * @param limit - Maximum number of events to return
 * @returns Array of events
 */
export const getEventsByType = async (
  eventType: VisitorEventType,
  limit: number = 1000
): Promise<any[]> => {
  return await prisma.visitorEvent.findMany({
    where: {
      eventType: eventType,
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: limit,
  });
};

