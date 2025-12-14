import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { Badge } from "../../ui/badge";
import { Skeleton } from "../../ui/skeleton";
import { Alert, AlertDescription } from "../../ui/alert";
import {
  TrendingUp,
  TrendingDown,
  Package,
  ShoppingCart,
  DollarSign,
  Users,
  BarChart3,
  Activity,
  AlertCircle,
  RefreshCw
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { apiService, useApi } from "../../../lib/api";
import { Button } from "../../ui/button";





// Mock data - replace with real API calls
const mockData = {
  farmer: {
    stats: [
      { title: "Active Products", value: "12", change: "+2", trend: "up", icon: Package },
      { title: "Orders This Month", value: "28", change: "+15%", trend: "up", icon: ShoppingCart },
      { title: "Revenue", value: "₦245,000", change: "+8.2%", trend: "up", icon: DollarSign },
      { title: "Pending Loans", value: "₦50,000", change: "-5%", trend: "down", icon: TrendingDown }
    ],
    marketTrends: [
      { crop: "Tomatoes", price: "₦800/kg", change: "+12%", trend: "up" },
      { crop: "Maize", price: "₦450/kg", change: "-3%", trend: "down" },
      { crop: "Rice", price: "₦1,200/kg", change: "+5%", trend: "up" }
    ],
    recentOrders: [
      { id: "ORD-001", customer: "Lagos Market", product: "Fresh Tomatoes", amount: "₦15,000", status: "completed" },
      { id: "ORD-002", customer: "Abuja Stores", product: "Maize", amount: "₦8,500", status: "pending" },
      { id: "ORD-003", customer: "Port Harcourt Depot", product: "Rice", amount: "₦25,000", status: "processing" }
    ]
  },
  customer: {
    stats: [
      { title: "Orders This Month", value: "8", change: "+3", trend: "up", icon: ShoppingCart },
      { title: "Total Spent", value: "₦45,000", change: "+12%", trend: "up", icon: DollarSign },
      { title: "Saved Products", value: "15", change: "+5", trend: "up", icon: Package },
      { title: "Active Suppliers", value: "6", change: "+2", trend: "up", icon: Users }
    ],
    marketTrends: [
      { crop: "Tomatoes", price: "₦800/kg", change: "+12%", trend: "up" },
      { crop: "Onions", price: "₦600/kg", change: "-5%", trend: "down" },
      { crop: "Pepper", price: "₦1,500/kg", change: "+8%", trend: "up" }
    ],
    recentOrders: [
      { id: "ORD-101", supplier: "Green Farms Ltd", product: "Fresh Vegetables", amount: "₦12,000", status: "delivered" },
      { id: "ORD-102", supplier: "Harvest Co.", product: "Rice Bundle", amount: "₦8,000", status: "in-transit" },
      { id: "ORD-103", supplier: "Farm Direct", product: "Fruits Mix", amount: "₦5,500", status: "pending" }
    ]
  },
  default: {
    stats: [
      { title: "Total Transactions", value: "45", change: "+12%", trend: "up", icon: Activity },
      { title: "Revenue", value: "₦180,000", change: "+8%", trend: "up", icon: DollarSign },
      { title: "Active Orders", value: "18", change: "+5", trend: "up", icon: ShoppingCart },
      { title: "Network Size", value: "156", change: "+23", trend: "up", icon: Users }
    ],
    marketTrends: [
      { crop: "Agricultural Index", price: "₦1,250", change: "+7%", trend: "up" },
      { crop: "Export Volume", price: "2,500 tons", change: "+15%", trend: "up" },
      { crop: "Import Volume", price: "1,800 tons", change: "-8%", trend: "down" }
    ],
    recentOrders: [
      { id: "TXN-001", party: "AgriTech Solutions", product: "Equipment Rental", amount: "₦25,000", status: "completed" },
      { id: "TXN-002", party: "FarmSupply Co.", product: "Fertilizer Bulk", amount: "₦18,000", status: "processing" },
      { id: "TXN-003", party: "Harvest Network", product: "Transport Service", amount: "₦12,500", status: "pending" }
    ]
  }
};

const forexRates = [
  { currency: "USD/NGN", rate: "₦1,485.50", change: "+0.8%", trend: "up" },
  { currency: "EUR/NGN", rate: "₦1,623.25", change: "-0.3%", trend: "down" },
  { currency: "GBP/NGN", rate: "₦1,856.75", change: "+1.2%", trend: "up" }
];

export function Overview() {
  const { userProfile, token } = useAuth();

  // Fetch dashboard statistics from the backend
  const {
    data: dashboardStats,
    loading: statsLoading,
    error: statsError,
    refetch: refetchStats
  } = useApi(
    () => (token && userProfile?.id) ? apiService.getDashboardStats(token, userProfile.id) : Promise.resolve(null),
    [token, userProfile?.id] // Re-fetch when token or user id changes
  );

  // Fetch user's products for farmers
  const {
    data: userProducts,
    loading: productsLoading,
    error: productsError
  } = useApi(
    () => userProfile?.role === 'FARMER' && token ? apiService.getMyProducts(token) : Promise.resolve({ products: [] }),
    [token, userProfile?.role]
  );

  // Fetch user's orders
  const {
    data: userOrders,
    loading: ordersLoading,
    error: ordersError
  } = useApi(
    () => token ? apiService.getUserOrders(token) : Promise.resolve({ orders: [] }),
    [token]
  );

  // Extract real data from API responses
  const roleKey = userProfile?.role?.toLowerCase() as keyof typeof mockData;
  const fallbackData = mockData[roleKey] || mockData.default;

  // Generate real stats from API data when available
  const generateRealStats = () => {
    // Use dashboard stats if available, otherwise fallback
    if (dashboardStats && dashboardStats[roleKey]?.stats) {
      return dashboardStats[roleKey].stats;
    }

    const baseStats = [...fallbackData.stats];

    // Update stats with real data if available
    if (userProducts?.products && userProfile?.role === 'FARMER') {
      baseStats[0] = {
        ...baseStats[0],
        value: userProducts.products.length.toString()
      };
    }

    if (userOrders?.orders) {
      const thisMonthOrders = userOrders.orders.filter((order: any) => {
        const orderDate = new Date(order.createdAt);
        const now = new Date();
        return orderDate.getMonth() === now.getMonth() && orderDate.getFullYear() === now.getFullYear();
      });

      if (userProfile?.role === 'FARMER') {
        baseStats[1] = {
          ...baseStats[1],
          value: thisMonthOrders.length.toString()
        };
      } else if (userProfile?.role === 'CUSTOMER') {
        baseStats[0] = {
          ...baseStats[0],
          value: thisMonthOrders.length.toString()
        };
      }
    }

    return baseStats;
  };

  // Get market trends from dashboard stats or fallback
  const marketTrends = dashboardStats?.[roleKey]?.marketTrends || fallbackData.marketTrends;

  // Get recent orders from dashboard stats or API response
  const recentOrders = dashboardStats?.[roleKey]?.recentOrders ||
    (userOrders?.orders?.slice(0, 3).map((order: any) => ({
      id: order.id,
      customer: order.customer || order.buyerId,
      supplier: order.supplier || order.sellerId,
      product: order.product?.name || order.productName || 'Product',
      amount: `₦${order.totalAmount?.toLocaleString() || order.goodsAmount?.toLocaleString() || '0'}`,
      status: order.status?.toLowerCase() || 'pending'
    })) || fallbackData.recentOrders);

  const realStats = generateRealStats();

  // Show loading state
  if (statsLoading || productsLoading || ordersLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-20 mb-2" />
                <Skeleton className="h-4 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-48" />
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, j) => (
                    <div key={j} className="flex justify-between">
                      <div className="space-y-1">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                      <Skeleton className="h-4 w-12" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="p-6 space-y-6">
      {/* Welcome Section */}
      <div>
        <h2 className="text-2xl font-bold">
          Welcome back, {userProfile?.firstName}!
        </h2>
        <p className="text-muted-foreground">
          Here's what's happening with your {userProfile?.role.toLowerCase()}'s account today.
        </p>
      </div>

      {/* Error Alert */}
      {(statsError || productsError || ordersError) && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Some data could not be loaded. Using cached information where available.
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                refetchStats();
              }}
              className="ml-4"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {realStats.map((stat: any, index: any) => {
          const IconComponent = stat.icon;
          return (
            <Card key={index} className=" bg-gray-800 text-neutral-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <IconComponent className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <div className="flex items-center text-xs text-muted-foreground">
                  {stat.trend === "up" ? (
                    <TrendingUp className="w-3 h-3 mr-1 text-green-600" />
                  ) : (
                    <TrendingDown className="w-3 h-3 mr-1 text-red-600" />
                  )}
                  <span className={stat.trend === "up" ? "text-green-600" : "text-red-600"}>
                    {stat.change}
                  </span>
                  <span className="ml-1">from last month</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Market Trends */}
        <Card className="space-y-4 bg-gray-950 text-neutral-200">
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart3 className="w-5 h-5 mr-2" />
              Market Trends
            </CardTitle>
            <CardDescription>Current market prices and trends</CardDescription>
          </CardHeader>
          <CardContent >
            {marketTrends.map((trend: any, index: number) => (
              <div key={index} className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{trend.crop}</p>
                  <p className="text-sm text-muted-foreground">{trend.price}</p>
                </div>
                <div className="flex items-center">
                  {trend.trend === "up" ? (
                    <TrendingUp className="w-4 h-4 mr-1 text-green-600" />
                  ) : (
                    <TrendingDown className="w-4 h-4 mr-1 text-red-600" />
                  )}
                  <span className={`text-sm ${trend.trend === "up" ? "text-green-600" : "text-red-600"}`}>
                    {trend.change}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Forex Rates */}
        <Card className="bg-gray-950 text-neutral-200">
          <CardHeader>
            <CardTitle className="flex items-center">
              <DollarSign className="w-5 h-5 mr-2" />
              Forex Rates
            </CardTitle>
            <CardDescription>Current exchange rates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {forexRates.map((rate, index) => (
              <div key={index} className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{rate.currency}</p>
                  <p className="text-sm text-muted-foreground">{rate.rate}</p>
                </div>
                <div className="flex items-center">
                  {rate.trend === "up" ? (
                    <TrendingUp className="w-4 h-4 mr-1 text-green-600" />
                  ) : (
                    <TrendingDown className="w-4 h-4 mr-1 text-red-600" />
                  )}
                  <span className={`text-sm ${rate.trend === "up" ? "text-green-600" : "text-red-600"}`}>
                    {rate.change}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="bg-gray-950 text-neutral-200">
        <CardHeader>
          <CardTitle>Recent {userProfile?.role.toLowerCase() === "farmer" ? "Orders" : userProfile?.role.toLowerCase() === "customer" ? "Purchases" : "Transactions"}</CardTitle>
          <CardDescription>Your latest activity</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentOrders.length > 0 ? recentOrders.map((order: any, index: number) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-lg border">
                <div>
                  <p className="font-medium">{order.id}</p>
                  <p className="text-sm text-muted-foreground">
                    {userProfile?.role.toLowerCase() === "farmer" ? order.product :
                      userProfile?.role.toLowerCase() === "customer" ? (order as any).supplier :
                        (order as any).party} • {order.product}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium">{order.amount}</p>
                  <Badge
                    variant={
                      order.status === "completed" || order.status === "delivered" ? "default" :
                        order.status === "processing" || order.status === "in-transit" ? "secondary" :
                          "outline"
                    }
                    className="text-xs"
                  >
                    {order.status}
                  </Badge>
                </div>
              </div>
            )) : (
              <div className="text-center py-8 text-muted-foreground">
                No recent activity found.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}