import { useState } from "react";
import { 
  Bell, 
  User, 
  Menu, 
  X,
  BarChart3,
  Users,
  Package,
  Settings,
  Shield,
  FileText,
  TrendingUp,
  AlertTriangle,
  Leaf
} from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarTrigger,
} from "../ui/menubar";
import { cn } from "../ui/utils";

interface AdminDashboardProps {
  children?: React.ReactNode;
  currentPage?: string;
  onNavigate?: (page: string) => void;
  onLogout?: () => void;
}

type AdminPage = "overview" | "users" | "products" | "analytics" | "reports" | "settings" | "security";

interface NavItem {
  id: AdminPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

const navigationItems: NavItem[] = [
  {
    id: "overview",
    label: "Overview",
    icon: BarChart3
  },
  {
    id: "users",
    label: "User Management",
    icon: Users,
    badge: 5
  },
  {
    id: "products",
    label: "Product Management",
    icon: Package
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: TrendingUp
  },
  {
    id: "reports",
    label: "Reports",
    icon: FileText,
    badge: 2
  },
  {
    id: "security",
    label: "Security",
    icon: Shield
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings
  }
];

export function AdminDashboard({ 
  children, 
  currentPage = "overview", 
  onNavigate,
  onLoout 
}: AdminDashboardProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications] = useState(8);

  const handleNavigation = (page: AdminPage) => {
    onNavigate?.(page);
    setSidebarOpen(false);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Navigation Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
            <Leaf className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h2 className="font-bold">Admin Panel</h2>
            <p className="text-xs text-muted-foreground">Agro-Bridge</p>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4">
        <div className="space-y-2">
          {navigationItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = currentPage === item.id;
            
            return (
              <Button
                key={item.id}
                variant={isActive ? "secondary" : "ghost"}
                className={cn(
                  "w-full justify-start relative",
                  isActive && "bg-secondary text-secondary-foreground"
                )}
                onClick={() => handleNavigation(item.id)}
              >
                <IconComponent className="w-4 h-4 mr-3" />
                {item.label}
                {item.badge && (
                  <Badge 
                    variant="destructive" 
                    className="ml-auto w-5 h-5 p-0 flex items-center justify-center text-xs"
                  >
                    {item.badge}
                  </Badge>
                )}
              </Button>
            );
          })}
        </div>
      </nav>

      {/* Admin Info */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center space-x-3 mb-3">
          <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
            <User className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">Admin User</p>
            <p className="text-xs text-muted-foreground truncate">admin@agro-bridge.com</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:w-64 lg:flex-col bg-card border-r border-border">
        <SidebarContent />
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div 
            className="fixed inset-0 bg-background/80 backdrop-blur-sm" 
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <div 
            className="fixed left-0 top-0 h-full w-64 bg-card border-r border-border"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div className="flex items-center justify-between p-4 border-b border-border">
              <span className="font-semibold">Admin Menu</span>
              <Button 
                variant="ghost" 
                size="icon"  
                onClick={() => setSidebarOpen(false)}
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Menubar */}
        <header className="bg-background border-b border-border">
          <Menubar className="border-0 shadow-none bg-transparent h-auto p-0">
            <div className="flex items-center justify-between w-full px-6 py-4">
              {/* Left Side */}
              <div className="flex items-center space-x-4">
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Open menu"
                >
                  <Menu className="w-5 h-5" />
                </Button>
                
                <div className="flex items-center space-x-2">
                  <Leaf className="w-6 h-6 text-primary" />
                  <h1 className="text-xl font-bold">Agro-Bridge Admin</h1>
                </div>
              </div>

              {/* Right Side */}
              <div className="flex items-center space-x-4">
                {/* System Status */}
                <div className="hidden md:flex items-center space-x-2 bg-green-50 dark:bg-green-900/20 px-3 py-1 rounded-full">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-xs font-medium text-green-700 dark:text-green-300">System Online</span>
                </div>

                {/* Notifications */}
                <MenubarMenu>
                  <MenubarTrigger asChild>
                    <Button variant="ghost" size="icon" className="relative">
                      <Bell className="w-5 h-5" />
                      {notifications > 0 && (
                        <Badge 
                          variant="destructive" 
                          className="absolute -top-1 -right-1 w-5 h-5 p-0 flex items-center justify-center text-xs"
                        >
                          {notifications}
                        </Badge>
                      )}
                    </Button>
                  </MenubarTrigger>
                  <MenubarContent align="end" className="w-80">
                    <div className="p-2">
                      <h3 className="font-semibold mb-2">Notifications</h3>
                      <MenubarItem className="flex items-start space-x-2 p-2">
                        <AlertTriangle className="w-4 h-4 text-orange-500 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">System Alert</p>
                          <p className="text-xs text-muted-foreground">High server load detected</p>
                        </div>
                      </MenubarItem>
                      <MenubarSeparator />
                      <MenubarItem className="flex items-start space-x-2 p-2">
                        <Users className="w-4 h-4 text-blue-500 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">New User Registrations</p>
                          <p className="text-xs text-muted-foreground">25 new farmers joined today</p>
                        </div>
                      </MenubarItem>
                    </div>
                  </MenubarContent>
                </MenubarMenu>

                {/* Profile Menu */}
                <MenubarMenu>
                  <MenubarTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <User className="w-5 h-5" />
                    </Button>
                  </MenubarTrigger>
                  <MenubarContent align="end">
                    <MenubarItem>
                      <User className="w-4 h-4 mr-2" />
                      Profile Settings
                    </MenubarItem>
                    <MenubarItem>
                      <Settings className="w-4 h-4 mr-2" />
                      Admin Settings
                    </MenubarItem>
                    <MenubarSeparator />
                    <MenubarItem onClick={onLogout} variant="destructive">
                      Sign Out
                    </MenubarItem>
                  </MenubarContent>
                </MenubarMenu>
              </div>
            </div>
          </Menubar>
        </header>

        {/* Page Content - Router Outlet */} 
        <main className="flex-1 overflow-auto bg-muted/30">
          {children || (
            <div className="p-6">
              <div className="max-w-7xl mx-auto">
                <div className="bg-card rounded-lg border border-border p-8 text-center">
                  <BarChart3 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h2 className="text-2xl font-bold mb-2">Welcome to Admin Dashboard</h2>
                  <p className="text-muted-foreground">
                    Select a page from the navigation menu to get started.
                  </p>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
