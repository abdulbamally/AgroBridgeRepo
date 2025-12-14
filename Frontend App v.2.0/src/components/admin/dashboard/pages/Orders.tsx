import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../ui/table';
import { Button } from '../../../ui/button';
import { Input } from '../../../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../ui/select';
import { Badge } from '../../../ui/badge';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '../../../ui/sheet';
import { Separator } from '../../../ui/separator';
import { Search, Eye, Truck, Package, AlertTriangle, Check } from 'lucide-react';
import { apiService, useApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface Order {
  orderId?: string | null;
  customerId?: string | null;
  customerName?: string | null;
  customerEmail?: string | null;
  sellerId?: string | null;
  sellerName?: string | null;
  products?: {
    name: string;
    quantity: number;
    price: number;
    unit: string;
  }[];
  totalAmount?: number;
  status?: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled' | 'disputed';
  orderDate?: string;
  deliveryDate?: string;
  deliveryAddress?: string;
  paymentStatus?: 'pending' | 'paid' | 'refunded';
  disputeReason?: string;
}

interface OrderResp {
  message: string;
  orders: Order[];
}

interface OrderStats {
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  disputedOrders: number;
}

export function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchTerm, setSearchTerm] = useState(''); // text in the input
  const [query, setQuery] = useState(''); // actual query sent to backend
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const { token, userProfile } = useAuth();

  // Set user context for API service (similar to LoanManagement)
  // useEffect(() => {
  //   if (userProfile && token) {
  //     apiService.setUserContext({
  //       userId: userProfile.id,
  //       role: userProfile.role,
  //       firstName: userProfile.firstName,
  //       surname: userProfile.lastName,
  //       email: userProfile.email,
  //     });
  //   }
  // }, [userProfile, token]);

  // Fetch order statistics from backend
  const {
    data: orderStats,
    loading: statsLoading,
    error: statsError,
  } = useApi<OrderStats>(
    () => apiService.getOderStats(token),
    [token],
    { skip: !token || !userProfile }
  );

  // Fetch recent orders (up to latest 100 from backend search API or by search query)
  const {
    data: ordersData,
    loading: ordersLoading,
    error: ordersError,
    refetch: refetchOrders,
  } = useApi<OrderResp>(
    () => apiService.searchOrders(token, query),
    [token, query],
    { skip: !token || !userProfile }
  );
  console.log('Fetched orders data:', ordersData);

  // Update local orders state when fetched data changes
  useEffect(() => {
    if (ordersData && Array.isArray(ordersData.orders)) {
      setOrders(ordersData.orders);
    }
  }, [ordersData]);

  const filteredOrders = orders.filter(order => {
    if (!order) return false;
    const matchesSearch = searchTerm === '' ||
      (order.orderId?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (order.customerName?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (order.sellerName?.toLowerCase() || '').includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || (order.status && order.status === statusFilter);
    const matchesPayment = paymentFilter === 'all' || (order.paymentStatus && order.paymentStatus === paymentFilter);

    return matchesSearch && matchesStatus && matchesPayment;
  });

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'delivered': return 'default';
      case 'shipped': return 'secondary';
      case 'confirmed': return 'outline';
      case 'pending': return 'secondary';
      case 'cancelled': return 'destructive';
      case 'disputed': return 'destructive';
      default: return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'delivered': return <Check className="h-4 w-4" />;
      case 'shipped': return <Truck className="h-4 w-4" />;
      case 'confirmed': return <Package className="h-4 w-4" />;
      case 'disputed': return <AlertTriangle className="h-4 w-4" />;
      default: return <Package className="h-4 w-4" />;
    }
  };

  const handleResolveDispute = (orderId: string) => {
    setOrders(prev => prev.map(order =>
      order && order.orderId === orderId
        ? { ...order, status: 'delivered' as const }
        : order
    ));
  };


  const totalOrders = orderStats?.totalOrders ?? 0;
  const activeOrders = orderStats?.activeOrders ?? 0;
  const completedOrders = orderStats?.completedOrders ?? 0;
  const disputedOrders = orderStats?.disputedOrders ?? 0;

  // Loading state (similar to LoanManagement)
  if (statsLoading || ordersLoading) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1>Order Management</h1>
          <p className="text-muted-foreground">Loading order data...</p>
        </div>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  // Error state
  if (statsError) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1>Order Management</h1>
          <p className="text-muted-foreground">Error loading order data</p>
        </div>
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <p className="text-red-600 mb-4">
              {statsError || ordersError || 'Failed to load order data'}
            </p>
            <Button onClick={() => { refetchOrders(); }}>
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1>Order Management</h1>
        <p className="text-muted-foreground">Track and manage all marketplace orders</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className='cursor-pointer hover:shadow-md transition-shadow'>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-2xl">Total Orders</CardTitle>
            <Package className="h-10 w-10 text-muted-foreground" />
          </CardHeader>
          <CardContent className='flex flex-col items-center'>
            <div className="text-2xl">{totalOrders}</div>
            <p className="text-xs text-muted-foreground">All time orders</p>
          </CardContent>
        </Card>

        <Card className='cursor-pointer hover:shadow-md transition-shadow'>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-2xl">Active Orders</CardTitle>
            <Truck className="h-10 w-10 text-muted-foreground" />
          </CardHeader>
          <CardContent className='flex flex-col items-center'>
            <div className="text-2xl">{activeOrders}</div>
            <p className="text-xs text-muted-foreground">In progress</p>
          </CardContent>
        </Card>

        <Card className='cursor-pointer hover:shadow-md transition-shadow'>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-2xl">Completed Orders</CardTitle>
            <Check className="h-10 w-10 text-muted-foreground" />
          </CardHeader>
          <CardContent className='flex flex-col items-center'>
            <div className="text-2xl">{completedOrders}</div>
            <p className="text-xs text-muted-foreground">Successfully delivered</p>
          </CardContent>
        </Card>

        <Card className='cursor-pointer hover:shadow-md transition-shadow'>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-2xl">Disputed Orders</CardTitle>
            <AlertTriangle className="h-10 w-10 text-muted-foreground" />
          </CardHeader>
          <CardContent className='flex flex-col items-center'>
            <div className="text-2xl">{disputedOrders}</div>
            <p className="text-xs text-muted-foreground">Require attention</p>
          </CardContent>
        </Card>
      </div>

      {/* Orders Table */}
      <Card className='shadow-md'>
        <CardHeader>
          <CardTitle>Orders</CardTitle>
          <CardDescription>View and manage marketplace orders</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by order ID"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button
              variant="default"
              className="md:w-auto"
              onClick={() => setQuery(searchTerm)}
            >
              Search
            </Button>
            <Button
              variant="outline"
              className="md:w-auto"
              onClick={() => {
                setSearchTerm('');
                setQuery(''); // reload recent 100 orders
                refetchOrders();
              }}
            >
              Reset
            </Button>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Order Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="shipped">Shipped</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="disputed">Disputed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={paymentFilter} onValueChange={setPaymentFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Payment Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Payments</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="refunded">Refunded</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Seller</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Order Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow key={order.orderId || Math.random()}>
                    <TableCell className="font-medium">{order.orderId || 'N/A'}</TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{order.customerName || 'N/A'}</p>
                        <p className="text-sm text-muted-foreground">{order.customerEmail || ''}</p>
                      </div>
                    </TableCell>
                    <TableCell>{order.sellerName || 'N/A'}</TableCell>
                    <TableCell>₦{(order.totalAmount || 0).toFixed(2)}</TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        {order.status && getStatusIcon(order.status)}
                        <Badge variant={order.status ? getStatusBadgeVariant(order.status) : 'secondary'} className="capitalize">
                          {order.status || 'N/A'}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={order.paymentStatus === 'paid' ? 'default' : 'secondary'} className="capitalize">
                        {order.paymentStatus || 'N/A'}
                      </Badge>
                    </TableCell>
                    <TableCell>{order.orderDate ? new Date(order.orderDate).toLocaleDateString() : 'N/A'}</TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Sheet>
                          <SheetTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedOrder(order)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                          </SheetTrigger>
                        </Sheet>

                        {order.status === 'disputed' && order.orderId && (
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleResolveDispute(order.orderId!)}
                          >
                            Resolve
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Order Details Sheet */}
      {selectedOrder && (
        <Sheet open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
          <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
            <div className='m-4 p-4 border border-neutral-300 rounded-2xl'>
              <SheetHeader>
                <SheetTitle>Order Details</SheetTitle>
                <SheetDescription>
                  Complete information for order {selectedOrder.orderId || 'N/A'}
                </SheetDescription>
              </SheetHeader>

              <div className="mt-6 space-y-6">
                {/* Order Information */}
                <div>
                  <h3 className="text-lg mb-3">Order Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-muted-foreground">Order ID</label>
                      <p>{selectedOrder.orderId || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Status</label>
                      <div className="mt-1">
                        <Badge variant={selectedOrder.status ? getStatusBadgeVariant(selectedOrder.status) : 'secondary'} className="capitalize">
                          {selectedOrder.status || 'N/A'}
                        </Badge>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Order Date</label>
                      <p>{selectedOrder.orderDate ? new Date(selectedOrder.orderDate).toLocaleDateString() : 'N/A'}</p>
                    </div>
                    {selectedOrder.deliveryDate && (
                      <div>
                        <label className="text-sm text-muted-foreground">Delivery Date</label>
                        <p>{new Date(selectedOrder.deliveryDate).toLocaleDateString()}</p>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Customer & Farmer Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg mb-3">Customer</h3>
                    <div className="space-y-2">
                      <div>
                        <label className="text-sm text-muted-foreground">Name</label>
                        <p>{selectedOrder.customerName || 'N/A'}</p>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">Email</label>
                        <p>{selectedOrder.customerEmail || 'N/A'}</p>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">Delivery Address</label>
                        <p>{selectedOrder.deliveryAddress || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg mb-3">Farmer</h3>
                    <div className="space-y-2">
                      <div>
                        <label className="text-sm text-muted-foreground">Farm Name</label>
                        <p>{selectedOrder.sellerName || 'N/A'}</p>
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground">Farmer ID</label>
                        <p>{selectedOrder.sellerId || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Products */}
                <div>
                  <h3 className="text-lg mb-3">Products</h3>
                  <div className="space-y-2">
                    {selectedOrder.products && selectedOrder.products.length > 0 ? selectedOrder.products.map((product, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                        <div>
                          <p className="font-medium">{product.name || 'N/A'}</p>
                          <p className="text-sm text-muted-foreground">{(product.quantity || 0)} {product.unit || ''}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">₦{((product.quantity || 0) * (product.price || 0)).toFixed(2)}</p>
                          <p className="text-sm text-muted-foreground">₦{(product.price || 0)}/{product.unit || ''}</p>
                        </div>
                      </div>
                    )) : <p className="text-muted-foreground">No products found</p>}
                  </div>
                  <div className="mt-4 pt-4 border-t">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">Total Amount:</span>
                      <span className="text-xl">₦{(selectedOrder.totalAmount || 0).toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Payment Information */}
                <div>
                  <h3 className="text-lg mb-3">Payment Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-muted-foreground">Payment Status</label>
                      <div className="mt-1">
                        <Badge variant={selectedOrder.paymentStatus === 'paid' ? 'default' : 'secondary'} className="capitalize">
                          {selectedOrder.paymentStatus}
                        </Badge>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Amount</label>
                      <p>₦{(selectedOrder.totalAmount || 0).toFixed(2)}</p>
                    </div>
                  </div>
                </div>

                {/* Dispute Information */}
                {selectedOrder.status === 'disputed' && selectedOrder.disputeReason && (
                  <>
                    <Separator />
                    <div>
                      <h3 className="text-lg mb-3">Dispute Information</h3>
                      <div>
                        <label className="text-sm text-muted-foreground">Reason</label>
                        <p>{selectedOrder.disputeReason}</p>
                      </div>
                      <div className="mt-4">
                        <Button
                          onClick={() => {
                            selectedOrder.orderId && handleResolveDispute(selectedOrder.orderId);
                            setSelectedOrder(null);
                          }}
                        >
                          Resolve Dispute
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}

export default Orders