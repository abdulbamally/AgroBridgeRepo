import { Router } from "express";
import { authenticateToken } from "../middlewares/authenticateToken";
import {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getUnreadNotificationCount,
  deleteNotification,
} from "../controllers/notification.controller";

const router = Router();

/**
 * @route GET /api/notifications
 * @description Get all notifications for the authenticated user
 * @access Protected
 */
router.get("/", authenticateToken, getUserNotifications);

/**
 * @route GET /api/notifications/unread-count
 * @description Get unread notification count
 * @access Protected
 */
router.get("/unread-count", authenticateToken, getUnreadNotificationCount);

/**
 * @route PATCH /api/notifications/:id/read
 * @description Mark a notification as read
 * @access Protected
 */
router.patch("/:id/read", authenticateToken, markNotificationAsRead);

/**
 * @route PATCH /api/notifications/read-all
 * @description Mark all notifications as read
 * @access Protected
 */
router.patch("/read-all", authenticateToken, markAllNotificationsAsRead);

/**
 * @route DELETE /api/notifications/:id
 * @description Delete a notification
 * @access Protected
 */
router.delete("/:id", authenticateToken, deleteNotification);

export default router;
