# Session Management Setup Guide

## Prerequisites

1. **Redis Server** must be running
2. **PostgreSQL** database (already configured)
3. **Node.js** dependencies installed

## Installation Steps

### 1. Install Dependencies

```bash
npm install redis cookie-parser
npm install --save-dev @types/cookie-parser
```

### 2. Run Database Migration

```bash
npm run prisma:migrate
```

This will create the `VisitorEvent` table in your database.

### 3. Start Redis

**macOS (Homebrew)**:
```bash
brew install redis
brew services start redis
```

**Linux**:
```bash
sudo apt-get install redis-server
sudo systemctl start redis
```

**Docker**:
```bash
docker run -d -p 6379:6379 redis:latest
```

**Verify Redis is running**:
```bash
redis-cli ping
# Should return: PONG
```

### 4. Configure Environment Variables

Add to your `.env` file:

```env
# Redis Configuration
REDIS_URL=redis://localhost:6379

# Optional: Custom Redis URL for production
# REDIS_URL=redis://user:password@host:port
```

### 5. Start the Server

```bash
npm run dev
```

You should see:
```
✅ Redis connected
✅ Redis initialized for session management
🚀 Server is running on http://localhost:5000
🔐 Session management enabled
```

## Testing the Implementation

### 1. Test Anonymous Session

```bash
curl -v http://localhost:5000/api/sessions/current
```

You should receive:
- HTTP 200 response
- `Set-Cookie: ag_session_id=...` header
- `Set-Cookie: ag_visitor_id=...` header
- JSON response with session info

### 2. Test Session Persistence

```bash
# First request
curl -c cookies.txt http://localhost:5000/api/sessions/current

# Second request (with cookies)
curl -b cookies.txt http://localhost:5000/api/sessions/current
```

The `sessionId` should be the same in both responses.

### 3. Test Identity Merge (Login Flow)

1. Visit site anonymously (get `visitor_id`)
2. Make some requests (creates visitor events)
3. Register/login with Firebase
4. Check database:

```sql
SELECT * FROM "VisitorEvent" 
WHERE visitor_id = 'your-visitor-id' 
AND user_id IS NOT NULL;
```

All events should now have a `user_id`.

### 4. Test WebSocket Presence

```javascript
// In browser console or WebSocket client
const socket = io('http://localhost:5000', {
  withCredentials: true // Important for cookies
});

socket.on('connect', () => {
  console.log('Connected:', socket.id);
  socket.emit('ping'); // Heartbeat
});
```

Check Redis:
```bash
redis-cli
> KEYS presence:*
> GET presence:{visitor_or_user_id}
```

## Troubleshooting

### Redis Connection Failed

**Error**: `Redis client not initialized`

**Solution**:
1. Verify Redis is running: `redis-cli ping`
2. Check `REDIS_URL` in `.env`
3. Check Redis logs for errors

### Cookies Not Being Set

**Possible causes**:
1. CORS configuration - ensure `credentials: true` in CORS
2. Cookie domain/path mismatch
3. HTTPS required in production (secure flag)

**Solution**:
```typescript
// In index.ts, ensure CORS allows credentials
app.use(cors({
  origin: process.env.FRONTEND_URL || "*",
  credentials: true, // ← This is critical
}));
```

### Session Not Persisting

**Check**:
1. Cookies are being sent in requests
2. Redis keys exist: `redis-cli KEYS session:*`
3. Session TTL: `redis-cli TTL session:{session_id}`

### Identity Merge Not Working

**Check**:
1. `authenticateToken` middleware runs after `sessionMiddleware`
2. Visitor events exist before merge
3. Database has backfilled events

**Debug**:
```typescript
// Add logging in identityMerge.service.ts
console.log('Merging:', { oldSessionId, userId, visitorId });
console.log('Events backfilled:', eventsBackfilled);
```

## Production Considerations

### 1. Redis High Availability

Use Redis Cluster or Sentinel for production:
```env
REDIS_URL=redis://sentinel-host:26379?sentinelMaster=mymaster
```

### 2. Cookie Security

Ensure production environment sets:
```env
NODE_ENV=production
```

This enables:
- `Secure` flag (HTTPS only)
- Proper `SameSite` settings

### 3. Session TTL Tuning

Adjust in `src/services/session.service.ts`:
```typescript
const ANONYMOUS_SESSION_TTL = 30 * 60; // 30 minutes
const AUTHENTICATED_SESSION_TTL = 7 * 24 * 60 * 60; // 7 days
```

### 4. Redis Memory Management

Monitor Redis memory:
```bash
redis-cli INFO memory
```

Set max memory policy:
```bash
redis-cli CONFIG SET maxmemory-policy allkeys-lru
```

### 5. Monitoring

Monitor session creation rate:
```bash
redis-cli --stat
```

Monitor active sessions:
```bash
redis-cli KEYS session:* | wc -l
```

## Architecture Diagram

```
┌─────────────┐
│   Client    │
│  (Browser)  │
└──────┬──────┘
       │ HTTP Request
       │ Cookies: ag_session_id, ag_visitor_id
       ▼
┌─────────────────────────────────┐
│   Express Middleware Stack      │
│  ┌───────────────────────────┐  │
│  │  sessionMiddleware        │  │ ← Creates/updates session
│  │  (Universal - all visitors)│  │
│  └───────────────────────────┘  │
│  ┌───────────────────────────┐  │
│  │  authenticateToken         │  │ ← Merges visitor→user
│  │  (Auth required routes)   │  │
│  └───────────────────────────┘  │
└──────┬──────────────────────────┘
       │
       ├─────────────────┐
       │                 │
       ▼                 ▼
┌─────────────┐   ┌──────────────┐
│    Redis    │   │  PostgreSQL  │
│             │   │              │
│ Sessions:   │   │ VisitorEvent │
│ session:*   │   │ (Analytics)  │
│             │   │              │
│ Presence:   │   │              │
│ presence:*  │   │              │
└─────────────┘   └──────────────┘
```

## Next Steps

1. ✅ Run migration
2. ✅ Start Redis
3. ✅ Configure environment
4. ✅ Test anonymous sessions
5. ✅ Test identity merge
6. ✅ Monitor Redis memory
7. ✅ Set up production Redis (if deploying)

## Support

For issues or questions:
1. Check `SESSION_MANAGEMENT.md` for architecture details
2. Review Redis logs: `redis-cli MONITOR`
3. Check server logs for session errors
4. Verify database migration completed successfully

