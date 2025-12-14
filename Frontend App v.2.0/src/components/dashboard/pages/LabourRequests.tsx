import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../ui/tabs";
import { 
  Users, 
  MapPin, 
  Clock, 
  Calendar, 
  DollarSign,
  CheckCircle,
  XCircle,
  Eye,
  Wrench
} from "lucide-react";

interface User {
  id: string;
  accountType: string;
  firstName: string;
  surname: string;
  email: string;
}

interface LabourRequestsProps {
  user: User;
}

interface LabourRequest {
  id: string;
  farmerId: string;
  farmerName: string;
  serviceType: string;
  location: string;
  duration: string;
  startDate: string;
  endDate?: string;
  rate: string;
  status: "pending" | "accepted" | "completed" | "cancelled";
  requestDate: string;
  description: string;
  farmSize?: string;
}

const mockRequests: LabourRequest[] = [
  {
    id: "LAB-001",
    farmerId: "FARM-001",
    farmerName: "Green Valley Farms",
    serviceType: "Planting",
    location: "Lagos State, Ikorodu LGA",
    duration: "3 days",
    startDate: "2024-01-28",
    rate: "₦12,000",
    status: "pending",
    requestDate: "2024-01-23",
    description: "Need help with corn planting on 5-hectare farm. Experience with modern planting techniques preferred.",
    farmSize: "5 hectares"
  },
  {
    id: "LAB-002",
    farmerId: "FARM-002",
    farmerName: "Harvest Gold Co.",
    serviceType: "Harvesting",
    location: "Kebbi State, Birnin Kebbi",
    duration: "5 days",
    startDate: "2024-01-25",
    endDate: "2024-01-30",
    rate: "₦25,000",
    status: "accepted",
    requestDate: "2024-01-22",
    description: "Rice harvesting season. Need experienced workers for manual and machine-assisted harvesting.",
    farmSize: "15 hectares"
  },
  {
    id: "LAB-003",
    farmerId: "FARM-003",
    farmerName: "Orchard Farms Ltd",
    serviceType: "Weeding",
    location: "Ogun State, Abeokuta",
    duration: "2 days",
    startDate: "2024-01-20",
    endDate: "2024-01-22",
    rate: "₦8,000",
    status: "completed",
    requestDate: "2024-01-18",
    description: "Vegetable farm weeding. Manual weeding required to avoid damaging young plants.",
    farmSize: "3 hectares"
  },
  {
    id: "LAB-004",
    farmerId: "FARM-004",
    farmerName: "Livestock Farm Co.",
    serviceType: "Feeding Livestock",
    location: "Kaduna State, Zaria",
    duration: "Ongoing",
    startDate: "2024-02-01",
    rate: "₦15,000/month",
    status: "pending",
    requestDate: "2024-01-23",
    description: "Need reliable worker for daily cattle feeding and basic care. Long-term position available.",
    farmSize: "50 cattle"
  }
];

const serviceIcons: { [key: string]: React.ComponentType<{ className?: string }> } = {
  "Planting": Calendar,
  "Harvesting": CheckCircle,
  "Weeding": Wrench,
  "Feeding Livestock": Users,
  "Fertilising": DollarSign,
  "Irrigating": MapPin,
  "Tilling": Wrench,
  "Pruning": Wrench
};

export function LabourRequests() {
  const [requests] = useState<LabourRequest[]>(mockRequests);
  const [selectedRequest, setSelectedRequest] = useState<LabourRequest | null>(null);

  const pendingRequests = requests.filter(req => req.status === "pending");
  const activeRequests = requests.filter(req => req.status === "accepted");
  const completedRequests = requests.filter(req => req.status === "completed" || req.status === "cancelled");

  const handleAcceptRequest = (requestId: string) => {
    alert(`Labour request ${requestId} accepted! You can now contact the farmer for details.`);
  };

  const handleDeclineRequest = (requestId: string) => {
    alert(`Labour request ${requestId} declined.`);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="w-4 h-4 text-yellow-600" />;
      case "accepted":
        return <Users className="w-4 h-4 text-blue-600" />;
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

  const getServiceIcon = (serviceType: string) => {
    const IconComponent = serviceIcons[serviceType] || Wrench;
    return <IconComponent className="w-4 h-4 text-muted-foreground" />;
  };

  const RequestCard = ({ request }: { request: LabourRequest }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg flex items-center">
              {getServiceIcon(request.serviceType)}
              <span className="ml-2">{request.id}</span>
            </CardTitle>
            <CardDescription>{request.serviceType}</CardDescription>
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
            <span>{request.location}</span>
          </div>
          
          <div className="flex items-center text-sm">
            <Calendar className="w-4 h-4 mr-2 text-muted-foreground" />
            <div>
              <span>Start: {new Date(request.startDate).toLocaleDateString()}</span>
              {request.endDate && (
                <span className="ml-2">• End: {new Date(request.endDate).toLocaleDateString()}</span>
              )}
            </div>
          </div>
          
          <div className="flex items-center text-sm">
            <Clock className="w-4 h-4 mr-2 text-muted-foreground" />
            <span>Duration: {request.duration}</span>
          </div>
          
          <div className="flex items-center text-sm">
            <DollarSign className="w-4 h-4 mr-2 text-muted-foreground" />
            <span className="font-bold text-primary">{request.rate}</span>
          </div>
        </div>
        
        <div className="text-sm">
          <p className="text-muted-foreground">Farmer: {request.farmerName}</p>
          <p className="text-muted-foreground">
            Farm Size: {request.farmSize}
          </p>
          <p className="text-muted-foreground">
            Requested: {new Date(request.requestDate).toLocaleDateString()}
          </p>
        </div>
        
        <div className="text-sm">
          <p className="text-muted-foreground">Description:</p>
          <p className="line-clamp-2">{request.description}</p>
        </div>
        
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
        <h2 className="text-2xl font-bold">Labour Requests</h2>
        <p className="text-muted-foreground">
          Browse and respond to farm labour opportunities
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
              <Users className="w-4 h-4 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">Active Jobs</p>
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
                <p className="text-lg font-bold">₦58,000</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Requests Tabs */}
      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending">
            Available Jobs ({pendingRequests.length})
          </TabsTrigger>
          <TabsTrigger value="active">
            My Jobs ({activeRequests.length})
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
              <p className="text-muted-foreground">No available labour jobs at the moment.</p>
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
              <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No active jobs.</p>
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
              <p className="text-muted-foreground">No job history found.</p>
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
                  <CardTitle className="flex items-center">
                    {getServiceIcon(selectedRequest.serviceType)}
                    <span className="ml-2">Labour Request - {selectedRequest.id}</span>
                  </CardTitle>
                  <CardDescription>{selectedRequest.serviceType}</CardDescription>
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
                <p className="text-sm text-muted-foreground">Location</p>
                <p className="font-medium">{selectedRequest.location}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Start Date</p>
                  <p className="font-medium">{new Date(selectedRequest.startDate).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Duration</p>
                  <p className="font-medium">{selectedRequest.duration}</p>
                </div>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground">Farm Size</p>
                <p className="font-medium">{selectedRequest.farmSize}</p>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground">Farmer</p>
                <p className="font-medium">{selectedRequest.farmerName}</p>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground">Job Description</p>
                <p className="font-medium">{selectedRequest.description}</p>
              </div>
              
              <div className="flex gap-2 pt-4">
                {selectedRequest.status === "pending" && (
                  <>
                    <Button onClick={() => handleAcceptRequest(selectedRequest.id)}>
                      Accept Job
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