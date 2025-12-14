# Session Management Architecture

## Overview

AgroBridge implements a **universal session management system** that treats anonymous visitors as first-class citizens. Every visitor (registered or not, logged in or not) has a session from their first visit.

## Core Principles

### 1. Universal Session Management
- **Every visitor has a session**: Anonymous users get sessions just like authenticated users
- **Cookie-based**: Uses secure HTTP-only cookies (`ag_session_id`, `ag_visitor_id`)
- **Redis-backed**: Session state stored in Redis with TTL-based expiration
- **Sliding expiration**: Sessions extend on activity (last_seen updates)

### 2. Identity Layers (Never Collapse These)

The system maintains **four distinct identity layers**:

| Layer | Description | Storage | Lifetime |
|-------|-------------|---------|----------|
| **Visitor Identity** | Anonymous, cookie-based | Cookie: `ag_visitor_id` | Persistent (7 days) |
| **Session Identity** | Per-visit, short-lived | Cookie: `ag_session_id` | 30 min (anon) / 7 days (auth) |
| **User Identity** | Authenticated account | Database + Firebase | Permanent |
| **Presence Identity** | Online/offline status | Redis: `presence:{id}` | 60 seconds (heartbeat) |

**Critical**: These layers are **never collapsed**. A visitor can have a `visitor_id` before they have a `user_id`, and both are maintained.

### 3. Redis Responsibilities

#### Session State
- **Key pattern**: `session:{session_id}`
- **TTL**: 
  - Anonymous: 30 minutes
  - Authenticated: 7 days
- **Sliding expiration**: TTL resets on each access
- **Data structure**:
```json
{
  "visitor_id": "uuid",
  "user_id": null | "uuid",
  "is_authenticated": false,
  "created_at": timestamp,
  "last_seen": timestamp,
  "ip_address": "...",
  "user_agent": "...",
  "device_fingerprint": "hash"
}
```

#### Presence (WebSocket)
- **Key pattern**: `presence:{visitor_or_user_id}`
- **TTL**: 60 seconds (requires heartbeat)
- **Data structure**:
```json
{
  "socket_id": "...",
  "status": "online",
  "last_ping": timestamp,
  "visitor_id" | "user_id": "uuid"
}
```

### 4. Database Responsibilities

#### Visitor Events
- **Table**: `VisitorEvent`
- **Purpose**: Persist analytics/events that survive session expiry
- **Fields**:
  - `visitor_id` (required)
  - `session_id` (required)
  - `user_id` (nullable - filled on identity merge)
  - `event_type` (page_view, product_view, cart_action, etc.)
  - `payload` (JSON)
  - `ip_address`, `user_agent`

**Events tracked**:
- Page views
- Product views
- Cart actions
- Loan views
- Searches
- Market interactions

### 5. Identity Merge on Registration/Login

When a visitor registers or logs in:

1. **Session Rotation**: Generate new `session_id` (session fixation protection)
2. **Link Identities**: Update session with `user_id`, preserve `visitor_id`
3. **Backfill Events**: Update all previous `visitor_id` events with `user_id`
4. **Update Cookies**: Set new `ag_session_id` cookie
5. **Preserve History**: All anonymous activity is now linked to user account

**Critical**: Historical data is **never lost**. All visitor events are backfilled with `user_id`.

### 6. WebSocket Integration

WebSocket presence is **loosely coupled** to HTTP sessions:

- On connect: Validate session, register presence in Redis
- On disconnect: Remove presence key
- Heartbeat: Ping/pong updates `last_ping` in Redis
- Anonymous users: Use `visitor_id` for presence
- Authenticated users: Use `user_id` for presence

### 7. Security Features

- **Session Fixation Protection**: Session ID rotated on login
- **Secure Cookies**: HttpOnly, Secure (production), SameSite=Lax
- **Short TTL for Anonymous**: 30 minutes (reduces risk)
- **Longer TTL for Authenticated**: 7 days (better UX)
- **No Sensitive Data in Cookies**: Only session/visitor IDs
- **Soft Device Fingerprinting**: Hash of user-agent + IP

## File Structure

```
src/
├── config/
│   └── redis.ts                 # Redis client initialization
├── services/
│   ├── session.service.ts        # Session CRUD operations
│   ├── presence.service.ts       # WebSocket presence management
│   ├── visitorEvent.service.ts  # Event tracking (database)
│   └── identityMerge.service.ts # Visitor-to-user identity merge
├── middlewares/
│   ├── sessionMiddleware.ts      # Universal session middleware
│   └── authenticateToken.ts     # Auth middleware (integrates with sessions)
├── controllers/
│   └── session.controller.ts    # Session endpoints
└── routes/
    └── session.routes.ts         # Session routes
```

## API Endpoints

### Session Management

- `GET /api/sessions/current` - Get current session info (no auth required)
- `POST /api/sessions/logout` - Logout current session (no auth required)
- `POST /api/sessions/logout-all` - Logout from all devices (auth required)
- `GET /api/sessions/sessions` - List all active sessions (auth required)
- `DELETE /api/sessions/sessions/:sessionId` - Revoke specific session (auth required)

## Usage Examples

### Middleware Usage

```typescript
// Universal session middleware (runs on every request)
app.use(sessionMiddleware);

// Require authentication
app.use('/protected', authenticateToken);
```

### Accessing Session in Controllers

```typescript
import { SessionRequest } from '../middlewares/sessionMiddleware';

export const myController = (req: SessionRequest, res: Response) => {
  const session = req.session; // SessionData
  const sessionId = req.sessionId; // string
  const visitorId = req.visitorId; // string
  const isAuthenticated = req.isAuthenticated; // boolean
};
```

### Tracking Events

```typescript
import { createVisitorEvent } from '../services/visitorEvent.service';

await createVisitorEvent({
  visitorId: req.visitorId!,
  sessionId: req.sessionId!,
  userId: req.session?.user_id || null,
  eventType: 'product_view',
  payload: { productId: '123' },
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
});
```

### Identity Merge (on login/registration)

```typescript
import { mergeVisitorToUser } from '../services/identityMerge.service';

const result = await mergeVisitorToUser(
  oldSessionId,
  userId,
  visitorId
);
// Returns: { newSessionId, visitorId, userId, eventsBackfilled }
```

## Environment Variables

```env
# Redis
REDIS_URL=redis://localhost:6379

# Cookie settings (handled automatically)
NODE_ENV=production  # Enables secure cookies
```

## Migration Steps

1. **Run Prisma migration**:
```bash
npm run prisma:migrate
```

2. **Start Redis**:
```bash
redis-server
```

3. **Update environment variables**:
```env
REDIS_URL=redis://localhost:6379
```

4. **Restart server**: Session management is now active

## Testing

### Test Anonymous Session
```bash
curl http://localhost:5000/api/sessions/current
# Should return session info with isAuthenticated: false
```

### Test Identity Merge
1. Visit site anonymously (get visitor_id)
2. Register/login
3. Check that events are backfilled:
```sql
SELECT * FROM "VisitorEvent" WHERE visitor_id = '...' AND user_id IS NOT NULL;
```

## Troubleshooting

### Redis Connection Issues
- Check Redis is running: `redis-cli ping`
- Verify `REDIS_URL` environment variable
- Check Redis logs for connection errors

### Session Not Persisting
- Verify cookies are being set (check browser DevTools)
- Check cookie domain/path settings
- Ensure `cookie-parser` middleware is installed

### Identity Merge Not Working
- Check that `authenticateToken` middleware runs after `sessionMiddleware`
- Verify visitor events exist before merge
- Check database for backfilled events

## Performance Considerations

- **Redis TTL**: Automatic cleanup, no manual deletion needed
- **Sliding Expiration**: Only active sessions consume memory
- **Event Tracking**: Async, non-blocking (doesn't slow requests)
- **Presence Cleanup**: Automatic via TTL (60 seconds)

## Future Enhancements

- Session analytics dashboard
- Device management UI
- Suspicious activity detection
- Multi-device session limits
- Geographic session tracking

