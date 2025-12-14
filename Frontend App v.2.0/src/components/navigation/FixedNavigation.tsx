import { Bell, User, Menu, LogOut, X, CheckCheck, ShoppingCart } from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { cn } from "../ui/utils";
import { NavigationMenuDemo } from "../UI_codes/NavMenu";
import { IoNotifications } from "react-icons/io5";
import { useState, useEffect } from "react";
import { useNotifications, Notification } from "@/hooks/useNotifications";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useCart } from "@/context/CartContext";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../ui/popover";

// Simple time formatter
const formatTimeAgo = (date: string) => {
  const now = new Date();
  const then = new Date(date);
  const diffInSeconds = Math.floor((now.getTime() - then.getTime()) / 1000);

  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  return then.toLocaleDateString();
};

interface FixedNavigationProps {
  onMenuClick?: () => void;
  showMobileMenu?: boolean;
  currentPage?: string;
  onNavigate?: (page: string) => void;
  userProfile?: {
    firstName: string;
    lastName?: string;
  } | null;
}

export function FixedNavigation({
  onMenuClick,
  showMobileMenu = true,
  userProfile,
}: FixedNavigationProps) {
  const navigate = useNavigate();
  const { signOutUser } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification, loading: notificationsLoading, error: notificationsError } = useNotifications();
  const { getItemCount } = useCart();
  const [notificationOpen, setNotificationOpen] = useState(false);

  // Debug: Log when notification state changes
  useEffect(() => {
    console.log('Notification dropdown state:', notificationOpen);
  }, [notificationOpen]);

  const handleLogout = async () => {
    try {
      await signOutUser();
      navigate("/");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.isRead) {
      await markAsRead(notification.id);
    }
    setNotificationOpen(false);
    // Navigate based on notification type and referenceId if needed
    if (notification.referenceId) {
      switch (notification.type) {
        case 'ORDER_UPDATE':
          navigate('/dashboard/orders');
          break;
        case 'TRANSACTION':
        case 'INCOMING_TRANSFER':
          navigate('/dashboard/wallet');
          break;
        case 'LOAN_STATUS':
          navigate('/dashboard/loans');
          break;
        default:
          break;
      }
    }
  };

  const getNotificationTypeColor = (type: string) => {
    switch (type) {
      case 'ORDER_UPDATE':
        return 'bg-blue-500';
      case 'TRANSACTION':
      case 'INCOMING_TRANSFER':
        return 'bg-green-500';
      case 'LOAN_STATUS':
        return 'bg-purple-500';
      case 'ESCROW_RELEASE':
        return 'bg-orange-500';
      case 'REFUND':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-muted/95 backdrop-blur-sm border-b border-border shadow-sm overflow-visible">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left side - Logo and Title */}
          <div className="flex items-center space-x-3">
            {showMobileMenu && (
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={onMenuClick}
              >
                <Menu className="w-5 h-5" />
              </Button>
            )}
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">AB</span>
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold text-foreground">Agro-Bridge</h1>
              </div>
            </div>
          </div>

          {/* Center - Navigation Links */}
          <div className="hidden md:flex items-center space-x-1">
            <NavigationMenuDemo />
          </div>

          {/* Right side - User and Notification Icons */}
          <div className="flex items-center space-x-3">
            {/* Notifications Dropdown */}
            <Popover open={notificationOpen} onOpenChange={setNotificationOpen}>
              <PopoverTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10">
                  <IoNotifications className="w-[28px] h-[28px]" />
                  {unreadCount > 0 && (
                    <Badge
                      variant="destructive"
                      className="absolute -top-1 -right-1 w-5 h-5 p-0 flex items-center justify-center text-xs"
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Badge>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-80 p-0 bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 shadow-xl"
                sideOffset={8}
                side="bottom"
                onOpenAutoFocus={(e) => e.preventDefault()}
                style={{
                  zIndex: 99999
                }}
              >
                <div className="flex items-center justify-between p-4 border-b bg-white dark:bg-gray-800">
                  <h3 className="font-semibold">Notifications</h3>
                  {unreadCount > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={markAllAsRead}
                      className="h-8 text-xs"
                    >
                      <CheckCheck className="w-3 h-3 mr-1" />
                      Mark all read
                    </Button>
                  )}
                </div>
                <div className="max-h-[400px] overflow-y-auto bg-white dark:bg-gray-800">
                  {notificationsLoading ? (
                    <div className="p-8 text-center text-muted-foreground">
                      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      <p>Loading notifications...</p>
                    </div>
                  ) : notificationsError ? (
                    <div className="p-8 text-center text-muted-foreground">
                      <Bell className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p className="text-destructive">{notificationsError}</p>
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="p-8 text-center text-muted-foreground">
                      <Bell className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>No new notifications</p>
                    </div>
                  ) : (
                    <div className="divide-y">
                      {notifications.map((notification) => (
                        <div
                          key={notification.id}
                          className={cn(
                            "p-4 cursor-pointer hover:bg-accent transition-colors group",
                            !notification.isRead && "bg-accent/50"
                          )}
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <div className="flex items-start space-x-3">
                            <div className={cn("w-2 h-2 rounded-full mt-2 flex-shrink-0", getNotificationTypeColor(notification.type))} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <p className={cn("text-sm font-medium flex-1", !notification.isRead && "font-semibold")}>
                                  {notification.title}
                                </p>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 opacity-0 group-hover:opacity-100 flex-shrink-0"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteNotification(notification.id);
                                  }}
                                >
                                  <X className="w-3 h-3" />
                                </Button>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                {notification.message}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {formatTimeAgo(notification.createdAt)}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {notifications.length > 0 && (
                  <div className="p-2 border-t">
                    <Button
                      variant="ghost"
                      className="w-full text-xs"
                      onClick={() => navigate('/dashboard/notifications')}
                    >
                      View all notifications
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>

            {/* User Profile */}
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-accent-foreground" />
              </div>
              {userProfile && (
                <div className="hidden sm:block">
                  <p className="text-sm font-medium text-foreground">
                    {userProfile.firstName} {userProfile.lastName}
                  </p>
                </div>
              )}
            </div>

            {/* Cart Button */}
            <Button
              variant="ghost"
              onClick={() => navigate('/dashboard/checkout')}
              className="relative flex items-center space-x-2"
              title="Shopping Cart"
            >
              <ShoppingCart className="w-4 h-4" />
              {getItemCount() > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-1 -right-1 w-5 h-5 p-0 flex items-center justify-center text-xs"
                >
                  {getItemCount() > 99 ? '99+' : getItemCount()}
                </Badge>
              )}
              <span className="hidden sm:inline">Cart</span>
            </Button>

            {/* Logout Button */}
            <Button
              variant="ghost"
              onClick={handleLogout}
              className="flex items-center space-x-2"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}
