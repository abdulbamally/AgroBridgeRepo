import { Response } from "express";
import { CustomRequest } from "../middlewares/authenticateToken";
import prisma from "../utils/prisma";

/**
 * Get all notifications for the authenticated user
 */
export const getUserNotifications = async (req: CustomRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { page = 1, limit = 50, unreadOnly = false } = req.query;
        const skip = (Number(page) - 1) * Number(limit);

        const where: any = {
            userId: req.user.id,
        };

        if (unreadOnly === 'true') {
            where.isRead = false;
        }

        const [notifications, totalCount, unreadCount] = await Promise.all([
            prisma.userNotification.findMany({
                where,
                include: {
                    notification: {
                        select: {
                            id: true,
                            title: true,
                            message: true,
                            type: true,
                            referenceId: true,
                            createdAt: true,
                        },
                    },
                },
                orderBy: {
                    createdAt: 'desc',
                },
                skip,
                take: Number(limit),
            }),
            prisma.userNotification.count({ where }),
            prisma.userNotification.count({
                where: {
                    userId: req.user.id,
                    isRead: false,
                },
            }),
        ]);

        return res.status(200).json({
            success: true,
            data: notifications.map((un) => ({
                id: un.id,
                notificationId: un.notificationId,
                title: un.notification.title,
                message: un.notification.message,
                type: un.notification.type,
                referenceId: un.notification.referenceId,
                isRead: un.isRead,
                createdAt: un.createdAt,
            })),
            pagination: {
                page: Number(page),
                limit: Number(limit),
                total: totalCount,
                totalPages: Math.ceil(totalCount / Number(limit)),
            },
            unreadCount,
        });
    } catch (error: any) {
        console.error("Error fetching notifications:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch notifications",
            error: error.message,
        });
    }
};

/**
 * Mark notification as read
 */
export const markNotificationAsRead = async (req: CustomRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { id } = req.params;

        const userNotification = await prisma.userNotification.findFirst({
            where: {
                id,
                userId: req.user.id,
            },
        });

        if (!userNotification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found",
            });
        }

        await prisma.userNotification.update({
            where: { id },
            data: { isRead: true },
        });

        // Also update the main notification if needed
        await prisma.notification.updateMany({
            where: {
                id: userNotification.notificationId,
                userId: req.user.id,
            },
            data: { isRead: true },
        });

        return res.status(200).json({
            success: true,
            message: "Notification marked as read",
        });
    } catch (error: any) {
        console.error("Error marking notification as read:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to mark notification as read",
            error: error.message,
        });
    }
};

/**
 * Mark all notifications as read
 */
export const markAllNotificationsAsRead = async (req: CustomRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        await prisma.userNotification.updateMany({
            where: {
                userId: req.user.id,
                isRead: false,
            },
            data: { isRead: true },
        });

        await prisma.notification.updateMany({
            where: {
                userId: req.user.id,
                isRead: false,
            },
            data: { isRead: true },
        });

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read",
        });
    } catch (error: any) {
        console.error("Error marking all notifications as read:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to mark all notifications as read",
            error: error.message,
        });
    }
};

/**
 * Get unread notification count
 */
export const getUnreadNotificationCount = async (req: CustomRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const unreadCount = await prisma.userNotification.count({
            where: {
                userId: req.user.id,
                isRead: false,
            },
        });

        return res.status(200).json({
            success: true,
            data: {
                unreadCount,
            },
        });
    } catch (error: any) {
        console.error("Error fetching unread count:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch unread count",
            error: error.message,
        });
    }
};

/**
 * Delete a notification
 */
export const deleteNotification = async (req: CustomRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { id } = req.params;

        const userNotification = await prisma.userNotification.findFirst({
            where: {
                id,
                userId: req.user.id,
            },
        });

        if (!userNotification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found",
            });
        }

        await prisma.userNotification.delete({
            where: { id },
        });

        return res.status(200).json({
            success: true,
            message: "Notification deleted",
        });
    } catch (error: any) {
        console.error("Error deleting notification:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete notification",
            error: error.message,
        });
    }
};

