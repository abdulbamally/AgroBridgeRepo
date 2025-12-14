import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { apiService } from '@/lib/api';
import { toast } from 'sonner';

// Dynamic import for socket.io-client to handle cases where it's not installed
let io: any = null;

try {
    const socketModule = require('socket.io-client');
    io = socketModule.io || socketModule.default;
} catch (e) {
    console.warn('socket.io-client not installed. Real-time notifications will be disabled.');
}

export interface Notification {
    id: string;
    notificationId: string;
    title: string;
    message: string;
    type: string;
    referenceId?: string;
    isRead: boolean;
    createdAt: string;
}

interface UseNotificationsReturn {
    notifications: Notification[];
    unreadCount: number;
    loading: boolean;
    error: string | null;
    markAsRead: (id: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
    deleteNotification: (id: string) => Promise<void>;
    refreshNotifications: () => Promise<void>;
}

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function useNotifications(): UseNotificationsReturn {
    const { userProfile, token } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [socket, setSocket] = useState<any>(null);

    // Fetch notifications from API
    const fetchNotifications = useCallback(async () => {
        if (!token) return;

        try {
            setLoading(true);
            setError(null);
            const response = await apiService.getNotifications(1, 50, false, token);
            const data = response?.data || response;
            setNotifications(Array.isArray(data) ? data : data?.data || []);

            // Update unread count
            const unreadResponse = await apiService.getUnreadNotificationCount(token);
            const unreadData = unreadResponse?.data || unreadResponse;
            setUnreadCount(unreadData?.unreadCount || 0);
        } catch (err: any) {
            console.error('Error fetching notifications:', err);
            setError(err.message || 'Failed to fetch notifications');
        } finally {
            setLoading(false);
        }
    }, [token]);

    // Fetch unread count only
    const fetchUnreadCount = useCallback(async () => {
        if (!token) return;

        try {
            const response = await apiService.getUnreadNotificationCount(token);
            const data = response?.data || response;
            setUnreadCount(data?.unreadCount || 0);
        } catch (err) {
            console.error('Error fetching unread count:', err);
        }
    }, [token]);

    // Mark notification as read
    const markAsRead = useCallback(async (id: string) => {
        if (!token) return;

        try {
            await apiService.markNotificationAsRead(id, token);
            setNotifications((prev) =>
                prev.map((notif) =>
                    notif.id === id ? { ...notif, isRead: true } : notif
                )
            );
            setUnreadCount((prev) => Math.max(0, prev - 1));
        } catch (err: any) {
            console.error('Error marking notification as read:', err);
            toast.error('Failed to mark notification as read');
        }
    }, [token]);

    // Mark all notifications as read
    const markAllAsRead = useCallback(async () => {
        if (!token) return;

        try {
            await apiService.markAllNotificationsAsRead(token);
            setNotifications((prev) => prev.map((notif) => ({ ...notif, isRead: true })));
            setUnreadCount(0);
            toast.success('All notifications marked as read');
        } catch (err: any) {
            console.error('Error marking all notifications as read:', err);
            toast.error('Failed to mark all notifications as read');
        }
    }, [token]);

    // Delete notification
    const deleteNotification = useCallback(async (id: string) => {
        if (!token) return;

        try {
            await apiService.deleteNotification(id, token);
            const deletedNotif = notifications.find((n) => n.id === id);
            setNotifications((prev) => prev.filter((notif) => notif.id !== id));
            if (deletedNotif && !deletedNotif.isRead) {
                setUnreadCount((prev) => Math.max(0, prev - 1));
            }
        } catch (err: any) {
            console.error('Error deleting notification:', err);
            toast.error('Failed to delete notification');
        }
    }, [token, notifications]);

    // Set up Socket.io connection for real-time notifications
    useEffect(() => {
        if (!userProfile || !token || !io) {
            if (socket) {
                socket.disconnect();
                setSocket(null);
            }
            return;
        }

        // Initialize socket connection
        const newSocket = io(SOCKET_URL, {
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionAttempts: 5,
        });

        newSocket.on('connect', () => {
            console.log('Socket connected');
            // Join user's personal room
            newSocket.emit('join', userProfile.id);
        });

        newSocket.on('disconnect', () => {
            console.log('Socket disconnected');
        });

        // Listen for new notifications
        newSocket.on('notification:new', (notification: Notification) => {
            console.log('New notification received:', notification);
            setNotifications((prev) => [notification, ...prev]);
            setUnreadCount((prev) => prev + 1);
            toast.info(notification.title, {
                description: notification.message,
                duration: 5000,
            });
        });

        // Handle ping/pong for keeping connection alive
        const pingInterval = setInterval(() => {
            if (newSocket.connected) {
                newSocket.emit('ping');
            }
        }, 30000); // Ping every 30 seconds

        setSocket(newSocket);

        return () => {
            clearInterval(pingInterval);
            newSocket.disconnect();
        };
    }, [userProfile, token]);

    // Initial fetch
    useEffect(() => {
        if (token) {
            fetchNotifications();
        }
    }, [token, fetchNotifications]);

    // Refresh notifications periodically (every 5 minutes)
    useEffect(() => {
        if (!token) return;

        const interval = setInterval(() => {
            fetchUnreadCount();
        }, 5 * 60 * 1000); // 5 minutes

        return () => clearInterval(interval);
    }, [token, fetchUnreadCount]);

    return {
        notifications,
        unreadCount,
        loading,
        error,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        refreshNotifications: fetchNotifications,
    };
}

