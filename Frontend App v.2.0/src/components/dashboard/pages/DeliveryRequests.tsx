import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../ui/tabs";
import { 
  Truck, 
  MapPin, 
  Clock, 
  Package, 
  DollarSign,
  CheckCircle,
  XCircle,
  Eye
} from "lucide-react";

interface User {
  id: string;
  accountType: string;
  firstName: string;
  surname: string;
  email: string;
}

interface DeliveryRequestsProps {
  user: User;
}

interface DeliveryRequest {
  id: string;
  farmerId: string;
  farmerName: string;
  productName: string;
  pickupLocation: string;
  deliveryLocation: string;
  distance: string;
  weight: string;
  rate: string;
  status: "pending" | "accepted" | "completed" | "cancelled";
  requestDate: string;
  deliveryDate?: string;
  specialInstructions?: string;
}

const mockRequests: DeliveryRequest[] = [
  {
    id: "DEL-001",
    farmerId: "FARM-001",
    farmerName: "Green Valley Farms",
    productName: "Fresh Tomatoes",
    pickupLocation: "Lagos State, Ikorodu LGA",
    deliveryLocation: "Lagos Island Market",
    distance: "45km",
    weight: "500kg",
    rate: "₦8,500",
    status: "pending",
    requestDate: "2024-01-23",
    specialInstructions: "Handle with care - fresh produce"
  },
  {
    id: "DEL-002",
    farmerId: "FARM-002",
    farmerName: "Harvest Gold Co.",
    productName: "Rice Bags",
    pickupLocation: "Kebbi State, Birnin Kebbi",
    deliveryLocation: "Abuja Central Market",
    distance: "320km",
    weight: "2000kg",
    rate: "₦25,000",
    status: "accepted",
    requestDate: "2024-01-22",
    deliveryDate: "2024-01-25",
    specialInstructions: "Long distance delivery, secure truck required"
  },
  {
    id: "DEL-003",
    farmerId: "FARM-003",
    farmerName: "Orchard Farms Ltd",
    productName: "Mixed Fruits",
    pickupLocation: "Ogun State, Abeokuta",
    deliveryLocation: "Ikeja Market, Lagos",
    distance: "85km",
    weight: "300kg",
    rate: "₦12,000",
    status: "completed",
    requestDate: "2024-01-20",
    deliveryDate: "2024-01-21"
  }
];

export function DeliveryRequests() {
  const [requests] = useState<DeliveryRequest[]>(mockRequests);
  const [selectedRequest, setSelectedRequest] = useState<DeliveryRequest | null>(null);

  const pendingRequests = requests.filter(req => req.status === "pending");
  const activeRequests = requests.filter(req => req.status === "accepted");
  const completedRequests = requests.filter(req => req.status === "completed" || req.status === "cancelled");

  const handleAcceptRequest = (requestId: string) => {
    alert(`Delivery request ${requestId} accepted! You can now view the pickup details.`);
  };

  const handleDeclineRequest = (requestId: string) => {
    alert(`Delivery request ${requestId} declined.`);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="w-4 h-4 text-yellow-600" />;
      case "accepted":
        return <Truck className="w-4 h-4 text-blue-600" />;
      case "completed":
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case "cancelled":
        return <XCircle className="w-4 h-4 text-red-600" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "secondary";
      case "accepted":
        return "default";
      case "completed":
        return "default";
      case "cancelled":
        return "destructive";
      default:
        return "outline";
    }
  };

  const RequestCard = ({ request }: { request: DeliveryRequest }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">{request.id}</CardTitle>
            <CardDescription>{request.productName}</CardDescription>
          </div>
          <Badge variant={getStatusColor(request.status) as any}>
            <div className="flex items-center gap-1">
              {getStatusIcon(request.status)}
              <span className="capitalize">{request.status}</span>
            </div>
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center text-sm">
            <MapPin className="w-4 h-4 mr-2 text-muted-foreground" />
            <div>
              <p className="font-medium">From: {request.pickupLocation}</p>
              <p className="text-muted-foreground">To: {request.deliveryLocation}</p>
            </div>
          </div>
          
          <div className="flex items-center text-sm">
            <Package className="w-4 h-4 mr-2 text-muted-foreground" />
            <span>Weight: {request.weight} • Distance: {request.distance}</span>
          </div>
          
          <div className="flex items-center text-sm">
            <DollarSign className="w-4 h-4 mr-2 text-muted-foreground" />
            <span className="font-bold text-primary">{request.rate}</span>
          </div>
        </div>
        
        <div className="text-sm">
          <p className="text-muted-foreground">Farmer: {request.farmerName}</p>
          <p className="text-muted-foreground">
            Requested: {new Date(request.requestDate).toLocaleDateString()}
          </p>
          {request.deliveryDate && (
            <p className="text-muted-foreground">
              Delivery: {new Date(request.deliveryDate).toLocaleDateString()}
            </p>
          )}
        </div>
        
        {request.specialInstructions && (
          <div className="text-sm">
            <p className="text-muted-foreground">Special Instructions:</p>
            <p className="italic">{request.specialInstructions}</p>
          </div>
        )}
        
        <div className="flex gap-2 pt-2">
          {request.status === "pending" && (
            <>
              <Button 
                size="sm"
                onClick={() => handleAcceptRequest(request.id)}
              >
                Accept
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => handleDeclineRequest(request.id)}
              >
                Decline
              </Button>
            </>
          )}
          
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setSelectedRequest(request)}
          >
            <Eye className="w-4 h-4 mr-2" />
            View Details
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Delivery Requests</h2>
        <p className="text-muted-foreground">
          Manage delivery requests from farmers in your area
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-yellow-600" />
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-lg font-bold">{pendingRequests.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Active</p>
                <p className="text-lg font-bold">{activeRequests.length}</p>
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
                <p className="text-lg font-bold">
                  {requests.filter(r => r.status === "completed").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Total Earned</p>
                <p className="text-lg font-bold">₦45,500</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Requests Tabs */}
      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">
            Pending ({pendingRequests.length})
          </TabsTrigger>
          <TabsTrigger value="active">
            Active ({activeRequests.length})
          </TabsTrigger>
          <TabsTrigger value="history">
            History ({completedRequests.length})
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="pending" className="space-y-4">
          {pendingRequests.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {pendingRequests.map((request) => (
                <RequestCard key={request.id} request={request} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Clock className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No pending delivery requests.</p>
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="active" className="space-y-4">
          {activeRequests.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {activeRequests.map((request) => (
                <RequestCard key={request.id} request={request} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Truck className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No active deliveries.</p>
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="history" className="space-y-4">
          {completedRequests.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {completedRequests.map((request) => (
                <RequestCard key={request.id} request={request} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <CheckCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No delivery history found.</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Request Details Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl max-h-[80vh] overflow-y-auto">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Delivery Request - {selectedRequest.id}</CardTitle>
                  <CardDescription>{selectedRequest.productName}</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => setSelectedRequest(null)}>
                  Close
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge variant={getStatusColor(selectedRequest.status) as any}>
                    <div className="flex items-center gap-1">
                      {getStatusIcon(selectedRequest.status)}
                      <span className="capitalize">{selectedRequest.status}</span>
                    </div>
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Payment</p>
                  <p className="font-bold text-lg text-primary">{selectedRequest.rate}</p>
                </div>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground">Route</p>
                <div className="space-y-1">
                  <p className="font-medium">From: {selectedRequest.pickupLocation}</p>
                  <p className="font-medium">To: {selectedRequest.deliveryLocation}</p>
                  <p className="text-sm text-muted-foreground">
                    Distance: {selectedRequest.distance} • Weight: {selectedRequest.weight}
                  </p>
                </div>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground">Farmer</p>
                <p className="font-medium">{selectedRequest.farmerName}</p>
              </div>
              
              {selectedRequest.specialInstructions && (
                <div>
                  <p className="text-sm text-muted-foreground">Special Instructions</p>
                  <p className="font-medium">{selectedRequest.specialInstructions}</p>
                </div>
              )}
              
              <div className="flex gap-2 pt-4">
                {selectedRequest.status === "pending" && (
                  <>
                    <Button onClick={() => handleAcceptRequest(selectedRequest.id)}>
                      Accept Request
                    </Button>
                    <Button variant="outline" onClick={() => handleDeclineRequest(selectedRequest.id)}>
                      Decline
                    </Button>
                  </>
                )}
                
                {selectedRequest.status === "accepted" && (
                  <Button>Mark as Completed</Button>
                )}
                
                <Button variant="outline">Contact Farmer</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}