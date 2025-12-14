import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../ui/tabs";
import { Skeleton } from "../../ui/skeleton";
import { Alert, AlertDescription } from "../../ui/alert";
import {
  Package,
  Truck,
  CheckCircle,
  Clock,
  XCircle,
  Eye,
  MessageSquare,
  AlertCircle,
  RefreshCw
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { apiService, useApi } from "../../../lib/api";

interface Order {
  id: string;
  product?: {
    id: string;
    name: string;
    price: number;
  };
  productId?: string;
  productName?: string;
  customer?: {
    firstName: string;
    surname: string;
  };
  supplier?: {
    firstName: string;
    surname: string;
  };
  totalAmount?: number;
  goodsAmount?: number;
  quantity?: number;
  status?: "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED" | string;
  createdAt?: string;
  date?: string;
  deliveryDate?: string;
  paymentMethod?: string;
  notes?: string;
}

// Mock orders based on user type


const getStatusIcon = (status: string) => {
  const normalizedStatus = status.toLowerCase();
  switch (normalizedStatus) {
    case "pending":
      return <Clock className="w-4 h-4 text-yellow-600" />;
    case "confirmed":
    case "processing":
      return <Package className="w-4 h-4 text-blue-600" />;
    case "shipped":
      return <Truck className="w-4 h-4 text-purple-600" />;
    case "delivered":
      return <CheckCircle className="w-4 h-4 text-green-600" />;
    case "cancelled":
      return <XCircle className="w-4 h-4 text-red-600" />;
    default:
      return <Clock className="w-4 h-4 text-gray-600" />;
  }
};

const getStatusColor = (status: string) => {
  const normalizedStatus = status.toLowerCase();
  switch (normalizedStatus) {
    case "pending":
      return "secondary";
    case "confirmed":
    case "processing":
      return "default";
    case "shipped":
      return "secondary";
    case "delivered":
      return "default";
    case "cancelled":
      return "destructive";
    default:
      return "outline";
  }
};

export function Orders() {
  const { userProfile, loading: authLoading, token } = useAuth();

  // Fetch user orders from the backend
  const {
    data: ordersResponse,
    loading: ordersLoading,
    error: ordersError,
    refetch: refetchOrders
  } = useApi(
    () => apiService.getUserOrders(token!),
    [token] // Re-fetch when token changes
  );

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Extract orders from response, fallback to empty array if API fails
  // Handle different possible response structures
  const orders: Order[] = (() => {
    if (!ordersResponse) {
      console.log('No ordersResponse received');
      return [];
    }

    console.log('ordersResponse structure:', ordersResponse);

    // Check if response has orders directly
    if (Array.isArray(ordersResponse)) {
      console.log('Response is array, returning directly');
      return ordersResponse;
    }
    if (ordersResponse.orders && Array.isArray(ordersResponse.orders)) {
      console.log('Found orders in ordersResponse.orders:', ordersResponse.orders.length);
      return ordersResponse.orders;
    }
    if (ordersResponse.data?.orders && Array.isArray(ordersResponse.data.orders)) {
      console.log('Found orders in ordersResponse.data.orders:', ordersResponse.data.orders.length);
      return ordersResponse.data.orders;
    }

    // Log for debugging
    console.warn('Unexpected orders response structure:', ordersResponse);
    return [];
  })();

  console.log('Final orders array:', orders.length, orders);

  // Calculate statistics from real orders
  const totalOrders = orders?.length || 0;
  const activeOrders = orders?.filter(order => {
    const status = order.status?.toUpperCase() || '';
    return ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "ACCEPTED"].includes(status);
  }) || [];

  const completedOrders = orders?.filter(order => {
    const status = order.status?.toUpperCase() || '';
    return ["DELIVERED", "COMPLETED"].includes(status);
  }) || [];

  const disputedOrders = orders?.filter(order => {
    const status = order.status?.toUpperCase() || '';
    return ["DISPUTED", "CANCELLED"].includes(status);
  }) || [];

  // Loading state
  if (authLoading || ordersLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-4" />
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-6 w-8" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="flex justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-6 w-20" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    {Array.from({ length: 4 }).map((_, j) => (
                      <div key={j} className="space-y-1">
                        <Skeleton className="h-4 w-16" />
                        <Skeleton className="h-4 w-20" />
                      </div>
                    ))}
                  </div>
                  <Skeleton className="h-10 w-full" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const OrderCard = ({ order }: { order: Order }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{order.id}</CardTitle>
            <CardDescription>
              {order.product?.name || order.productName || "Product"}
            </CardDescription>
          </div>
          <Badge variant={getStatusColor(order.status || '') as any}>
            <div className="flex items-center gap-1">
              {getStatusIcon(order.status || '')}
              <span className="capitalize">{order.status || 'Unknown'}</span>
            </div>
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">
              {userProfile?.role === "FARMER" ? "CUSTOMER" :
                userProfile?.role === "CUSTOMER" ? "SUPPLIER" : "CLIENT"}
            </p>
            <p className="font-medium">
              {order.customer ? `${order.customer.firstName} ${order.customer.surname}` :
                order.supplier ? `${order.supplier.firstName} ${order.supplier.surname}` : "N/A"}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Amount</p>
            <p className="font-bold text-primary">
              ₦{(order.totalAmount || order.goodsAmount || 0).toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Quantity</p>
            <p className="font-medium">{order.quantity || 0} unit(s)</p>
          </div>
          <div>
            <p className="text-muted-foreground">Payment</p>
            <p className="font-medium">{order.paymentMethod || "Not specified"}</p>
          </div>
        </div>

        <div className="text-sm text-muted-foreground">
          {order.createdAt && (
            <p>Order Date: {new Date(order.createdAt).toLocaleDateString()}</p>
          )}
          {order.deliveryDate && (
            <p>Delivery Date: {new Date(order.deliveryDate).toLocaleDateString()}</p>
          )}
        </div>

        {order.notes && (
          <div className="text-sm">
            <p className="text-muted-foreground">Notes:</p>
            <p className="italic">{order.notes}</p>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedOrder(order)}
          >
            <Eye className="w-4 h-4 mr-2" />
            View Details
          </Button>
          <Button variant="outline" size="sm">
            <MessageSquare className="w-4 h-4 mr-2" />
            Contact
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">
          {userProfile?.role === "FARMER" ? "Sales Orders" :
            userProfile?.role === "CUSTOMER" ? "Purchase Orders" : "Orders"}
        </h2>
        <p className="text-muted-foreground">
          Manage and track your {userProfile?.role === "FARMER" ? "sales" : "orders"}
        </p>
      </div>

      {/* Error Alert */}
      {ordersError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>Failed to load orders: {ordersError}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetchOrders()}
              className="ml-4"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Total Orders</p>
                <p className="text-lg font-bold">{totalOrders}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-yellow-600" />
              <div>
                <p className="text-sm text-muted-foreground">Active Orders</p>
                <p className="text-lg font-bold">{activeOrders.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-lg font-bold">{completedOrders.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <div>
                <p className="text-sm text-muted-foreground">Disputed</p>
                <p className="text-lg font-bold">{disputedOrders.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Orders Tabs */}
      <Tabs defaultValue="active" className="space-y-4">
        <TabsList>
          <TabsTrigger value="active">Active Orders ({activeOrders.length})</TabsTrigger>
          <TabsTrigger value="completed">Order History ({completedOrders.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          {activeOrders.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {activeOrders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No active orders found.</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          {completedOrders.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {completedOrders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <CheckCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No completed orders found.</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl max-h-[80vh] overflow-y-auto">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Order Details - {selectedOrder.id}</CardTitle>
                  <CardDescription>
                    {selectedOrder.product?.name || selectedOrder.productName || "Product"}
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setSelectedOrder(null)}>
                  Close
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge variant={getStatusColor(selectedOrder.status || '') as any}>
                    <div className="flex items-center gap-1">
                      {getStatusIcon(selectedOrder.status || '')}
                      <span className="capitalize">{selectedOrder.status || 'Unknown'}</span>
                    </div>
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Amount</p>
                  <p className="font-bold text-lg text-primary">
                    ₦{(selectedOrder.totalAmount || selectedOrder.goodsAmount || 0).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Quantity</p>
                  <p className="font-medium">{selectedOrder.quantity || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Payment Method</p>
                  <p className="font-medium">{selectedOrder.paymentMethod || "Not specified"}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Order Date</p>
                  <p className="font-medium">
                    {(selectedOrder.createdAt || selectedOrder.date)
                      ? new Date(selectedOrder.createdAt || selectedOrder.date!).toLocaleDateString()
                      : "N/A"}
                  </p>
                </div>
                {selectedOrder.deliveryDate && (
                  <div>
                    <p className="text-sm text-muted-foreground">Delivery Date</p>
                    <p className="font-medium">{new Date(selectedOrder.deliveryDate).toLocaleDateString()}</p>
                  </div>
                )}
              </div>

              {selectedOrder.notes && (
                <div>
                  <p className="text-sm text-muted-foreground">Notes</p>
                  <p className="font-medium">{selectedOrder.notes}</p>
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <Button>Track Order</Button>
                <Button variant="outline">Download Invoice</Button>
                <Button variant="outline">Contact {userProfile?.role === "FARMER" ? "Customer" : "Supplier"}</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}