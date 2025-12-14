import { useEffect, useState } from "react";
import NavBar from "../UI_codes/NavBar";
import {
  BarChart3,
  ShoppingCart,
  Package,
  Wallet,
  CreditCard,
  Settings,
  Menu,
  X,
  Bell,
  User,
  LogOut,
  Truck,
  Users
} from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { cn } from "../ui/utils";
import { FixedNavigation } from "../navigation/FixedNavigation";
import { Link, Outlet, useNavigate } from "react-router-dom";


import { useAuth } from "../../context/AuthContext";

interface UserProfile {
  firstName: string;
  surname: string;
  email: string;
  accountType: string;
  role: string;
}



type Page = "overview" | "market" | "orders" | "my-products" | "wallet" | "loans" | "profile" | "delivery-requests" | "labour-requests";

interface NavItem {
  id: Page;
  label: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  accountTypes: string[];
}

const navigationItems: NavItem[] = [
  {
    id: "overview",
    url: "/dashboard",
    label: "Overview",
    icon: BarChart3,
    accountTypes: ["farmer", "customer", "business_entity", "supplier", "labor_worker", "delivery_person"]
  },
  {
    id: "market",
    label: "Market",
    url: "/dashboard/market",
    icon: ShoppingCart,
    accountTypes: ["farmer", "customer", "business_entity", "supplier", "labor_worker", "delivery_person"]
  },
  {
    id: "my-products",
    label: "My Products",
    icon: Package,
    url: "/dashboard/products",
    accountTypes: ["farmer"]
  },
  {
    id: "orders",
    url: "/dashboard/orders",
    label: "Orders",
    icon: Package,
    accountTypes: ["farmer", "customer", "business_entity", "supplier", "labor_worker", "delivery_person"]
  },
  {
    id: "wallet",
    url: "/dashboard/wallet",
    label: "Wallet",
    icon: Wallet,
    accountTypes: ["farmer", "customer", "business_entity", "supplier", "labor_worker", "delivery_person"]
  },
  {
    id: "loans",
    url: "/dashboard/loans",
    label: "Loans",
    icon: CreditCard,
    accountTypes: ["farmer"]
  },
  {
    id: "delivery-requests",
    url: "/dashboard/delivery-requests",
    label: "Delivery Requests",
    icon: Truck,
    accountTypes: ["delivery_person"]
  },
  {
    id: "labour-requests",
    url: "/dashboard/labour-requests",
    label: "Labour Requests",
    icon: Users,
    accountTypes: ["labor_worker"]
  },
  {
    id: "profile",
    url: "/dashboard/profile",
    label: "Settings",
    icon: Settings,
    accountTypes: ["farmer", "customer", "business_entity", "supplier", "labor_worker", "delivery_person"]
  }
];

export function UserDashboard() {
  console.log('dashboard')
  const [currentPage, setCurrentPage] = useState<Page>("overview");
  const { userProfile, loading, signOutUser } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate()

  const signOut = () => {
    signOutUser()
    navigate('/signin')
  }

  useEffect(() => {
    // Only run this check after the authentication state has finished loading
    if (!loading && !userProfile) {
      navigate('/signin');
    }
  }, [loading, userProfile, navigate]);

  // Handle loading state
  if (loading) {
    return (
      <div className="flex h-screen bg-background items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Handle missing user data
  if (!userProfile) {

    return (
      <div className="flex h-screen bg-background items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Unable to load user data</p>
        </div>
      </div>
    );
  }

  // Filter navigation items based on user account type
  const availableNavItems = navigationItems.filter(item =>
    userProfile && item.accountTypes.includes(userProfile.role.toLowerCase())
  );

  const handleNavigate = (page: string) => {
    setCurrentPage(page as Page);
  };



  const SidebarContent = () => (
    <div className="flex flex-col h-full z-0">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">AB</span>
          </div>
          <div>
            <h2 className="font-bold">Agro-Bridge</h2>
            <p className="text-xs text-muted-foreground capitalize">
              {userProfile.role?.replace('_', ' ') || 'User'}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <div className="space-y-2 flex flex-col gap-4">
          {availableNavItems.map((item) => {
            const IconComponent = item.icon;
            return (
              <Link to={item.url}>

                <Button
                  key={item.id}
                  variant={currentPage === item.id ? "secondary" : "ghost"}
                  className={cn(
                    "w-full justify-start",
                    currentPage === item.id && "bg-secondary text-secondary-foreground"
                  )}
                  onClick={() => {
                    setCurrentPage(item.id);
                    setSidebarOpen(false);
                  }}
                >
                  <IconComponent className="w-4 h-4 mr-3" />
                  {item.label}
                </Button>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center space-x-3 mb-3">
          <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
            <User className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {userProfile.firstName} {userProfile.lastName}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {userProfile.email}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={signOut}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Fixed Navigation */}
      <FixedNavigation
        onMenuClick={() => setSidebarOpen(true)}
        currentPage={currentPage}
        onNavigate={handleNavigate}
        userProfile={{
          firstName: userProfile.firstName,
          lastName: userProfile.lastName,
        }}
      />

      {/* Main Layout - Add top padding to account for fixed nav */}
      <div className="flex mt- pt-16 min-h-screen bg-background">
        {/* Desktop Sidebar */}
        <div className="hidden lg:flex lg:w-64 lg:flex-col bg-card border-r border-border">
          <SidebarContent />
        </div>

        {/* Mobile Sidebar Overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="fixed inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
            <div className="fixed left-0 top-16 h-[calc(100vh-4rem)] w-64 bg-card border-r border-border">
              <div className="flex items-center justify-between p-4 border-b border-border">
                <span className="font-semibold">Menu</span>
                <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <SidebarContent />
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Page Content */}
          <main className="flex-1 overflow-auto p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}