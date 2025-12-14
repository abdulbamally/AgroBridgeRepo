// src/index.ts

// ✅ Load environment variables first
import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import http from 'http';
import { Server } from 'socket.io';
import { PrismaClient } from '@prisma/client';

// Session Management
import { initRedis } from './config/redis';
import { sessionMiddleware } from './middlewares/sessionMiddleware';
import { registerPresence, updatePresencePing, removePresence } from './services/presence.service';
import { getSession } from './services/session.service';

// Routes
import orderRoutes from "./routes/order.routes";
import marketRoutes from "./routes/market.routes";
import usersRoutes from "./routes/user.routes";
import loanRequestRoutes from "./routes/loanRequest.routes";
import escrowRoutes from "./routes/escrow.routes";
import repaymentRoutes from "./routes/repayment.routes";
import authRoutes from "./routes/auth.routes";
import profileRoutes from "./routes/profile.route";
import laborWorkerRoutes from "./routes/labor-worker.route";
import businessRoutes from "./routes/business";
import walletRoutes from "./routes/wallet/index";
import productRoutes from "./routes/product.routes";
import transactionRoutes from "./routes/transaction.routes";
import harvestRoutes from "./routes/harvest.routes";
import poolRoutes from "./routes/pool.routes";
import procurementRoutes from "./routes/procurement.routes";
import validationRoutes from "./routes/validation.route";
import testrouter from "./routes/test.route";
import { adminSignIn } from "./controllers/admin.controller";
import financeRoutes from "./routes/finance.routes";
import farmersRoutes from "./routes/farmers.routes";
import notificationRoutes from "./routes/notification.routes";
import recommendationRoutes from "./routes/recommendation.routes";
import checkOutRoute from "./routes/checkOut.route";
import sessionRoutes from "./routes/session.routes";
const multer = require('multer');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});
const PORT = process.env.PORT || 5000;

// ✅ Initialize Redis (must be done before middleware)
let redisInitialized = false;
initRedis()
  .then(() => {
    redisInitialized = true;
    console.log('✅ Redis initialized for session management');
  })
  .catch((err) => {
    console.error('❌ Redis initialization failed:', err);
    console.warn('⚠️ Session management will not work without Redis');
  });

// ✅ Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || "*",
  credentials: true, // Allow cookies
}));
app.use(express.json());
app.use(cookieParser()); // Parse cookies for session management

// ✅ Universal Session Middleware (runs on every request)
// Creates sessions for all visitors (anonymous and authenticated)
app.use(sessionMiddleware);

(global as any).io = io;
(global as any).prisma = new PrismaClient();

// Routes
app.use('/', testrouter)
app.use('/admin', adminSignIn)

// ✅ Attach routes
app.use("/api/users", usersRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/loans", loanRequestRoutes);
app.use("/api/products", productRoutes);
app.use("/api/wallets", walletRoutes);
app.use('/api/finance', financeRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/procurements", procurementRoutes);
app.use("/api/market", marketRoutes);
app.use("/api/farmers", farmersRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/check-out", checkOutRoute);
app.use("/api/sessions", sessionRoutes); // Session management routes

app.use("/repayments", repaymentRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/labor-workers", laborWorkerRoutes);
app.use("/api/businesses", businessRoutes);
app.use("/api/harvests", harvestRoutes);
app.use("/api/validate", validationRoutes);

// WebSocket Connection Handler with Redis Presence
// Supports both anonymous visitors (visitor_id) and authenticated users (user_id)
io.on('connection', async (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // Extract session info from handshake (cookies or query params)
  const cookies = socket.handshake.headers.cookie || '';
  const sessionIdMatch = cookies.match(/ag_session_id=([^;]+)/);
  const sessionId = sessionIdMatch ? sessionIdMatch[1] : null;

  let identityId: string | null = null;
  let isAuthenticated = false;

  // Get session data from Redis
  if (sessionId && redisInitialized) {
    try {
      const session = await getSession(sessionId);
      if (session) {
        identityId = session.is_authenticated && session.user_id
          ? session.user_id
          : session.visitor_id;
        isAuthenticated = session.is_authenticated;
      }
    } catch (err) {
      console.error('Failed to get session for WebSocket:', err);
    }
  }

  // If no session found, generate a temporary visitor_id for this connection
  if (!identityId) {
    const { generateVisitorId } = await import('./services/session.service');
    identityId = generateVisitorId();
  }

  // Register presence in Redis
  if (redisInitialized && identityId) {
    try {
      await registerPresence(identityId, socket.id, isAuthenticated);
      console.log(`Presence registered: ${isAuthenticated ? 'user' : 'visitor'} ${identityId.substring(0, 8)}...`);
    } catch (err) {
      console.error('Failed to register presence:', err);
    }
  }

  // User joins their personal room for notifications (if authenticated)
  socket.on('join', async (userId: string) => {
    // Verify the userId matches the session (security)
    if (isAuthenticated && identityId === userId) {
      socket.join(`user:${userId}`);
      console.log(`User ${userId} joined room and is now online`);

      // Broadcast user online status
      io.emit('user:online', { userId, timestamp: new Date() });
    } else {
      console.warn(`Join rejected: userId mismatch or not authenticated`);
    }
  });

  // Handle ping/pong for keeping connection alive and updating presence
  socket.on('ping', async () => {
    socket.emit('pong');

    // Update presence heartbeat in Redis
    if (redisInitialized && identityId) {
      try {
        await updatePresencePing(identityId);
      } catch (err) {
        console.error('Failed to update presence ping:', err);
      }
    }
  });

  // Handle user going offline
  socket.on('disconnect', async () => {
    // Remove presence from Redis
    if (redisInitialized && identityId) {
      try {
        await removePresence(identityId);
        console.log(`Presence removed: ${isAuthenticated ? 'user' : 'visitor'} ${identityId.substring(0, 8)}...`);
      } catch (err) {
        console.error('Failed to remove presence:', err);
      }
    }

    // Broadcast user offline status (if authenticated)
    if (isAuthenticated && identityId) {
      io.emit('user:offline', { userId: identityId, timestamp: new Date() });
    }
  });
});

// Helper function to emit notification to a specific user
export const emitNotificationToUser = (userId: string, notification: any) => {
  io.to(`user:${userId}`).emit('notification:new', notification);
};

// Helper function to check if user is online (uses Redis presence)
export const isUserOnline = async (userId: string): Promise<boolean> => {
  if (!redisInitialized) return false;
  try {
    const { isOnline } = await import('./services/presence.service');
    return await isOnline(userId);
  } catch (err) {
    console.error('Failed to check user online status:', err);
    return false;
  }
};

// Helper function to get online users (uses Redis presence)
export const getOnlineUsers = async (): Promise<string[]> => {
  if (!redisInitialized) return [];
  try {
    const { getOnlineUsers: getOnlineUsersFromRedis } = await import('./services/presence.service');
    return await getOnlineUsersFromRedis();
  } catch (err) {
    console.error('Failed to get online users:', err);
    return [];
  }
};

// ✅ Session Cleanup Job (runs every hour)
// Redis TTL handles expiration automatically, but this job can be used for logging/analytics
if (redisInitialized) {
  setInterval(async () => {
    try {
      const { cleanupExpiredSessions } = await import('./services/session.service');
      await cleanupExpiredSessions();
      console.log('✅ Session cleanup job completed');
    } catch (err) {
      console.error('Session cleanup job failed:', err);
    }
  }, 60 * 60 * 1000); // Every hour
}

// ✅ Start server
server.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
  console.log(`📡 Socket.io is ready for real-time connections`);
  if (redisInitialized) {
    console.log(`🔐 Session management enabled`);
  }
});
