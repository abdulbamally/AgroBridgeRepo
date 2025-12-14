import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../ui/table';
import { Button } from '../../../ui/button';
import { Input } from '../../../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../ui/select';
import { Badge } from '../../../ui/badge';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../../../ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '../../../ui/avatar';
import { Separator } from '../../../ui/separator';
import { Progress } from '../../../ui/progress';
import { Search, Eye, MapPin, Tractor, Star, CreditCard, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiService } from '@/lib/api';
import { toast } from 'sonner';

interface Loan {
  id: string;
  amount: number;
  category: 'crop' | 'livestock' | 'equipment';
  status: 'active' | 'completed' | 'defaulted';
  disbursementDate: string;
  dueDate: string;
  paidAmount: number;
  remainingAmount: number;
}

interface Farmer {
  id: string;
  farmerId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  joinDate: string;
  farmName: string;
  farmSize: number;
  location: string;
  cropTypes: string[];
  livestockTypes: string[];
  reputation: number; // 0-5 scale
  totalLoans: number;
  activeLoans: number;
  repaymentRate: number; // percentage
  totalEarnings: number;
  status: 'active' | 'suspended' | 'under_review';
  loans: Loan[];
  avatar?: string;
}

interface FarmerStats {
  totalFarmers: number;
  activeFarmers: number;
  avgRepaymentRate: number;
  totalLoansValue: number;
}

function Farmers() {
  const { token } = useAuth();
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [stats, setStats] = useState<FarmerStats | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [selectedFarmer, setSelectedFarmer] = useState<Farmer | null>(null);
  const [loading, setLoading] = useState({
    stats: true,
    farmers: true,
  });

  // Fetch farmer statistics
  useEffect(() => {
    if (!token) return;

    const fetchStats = async () => {
      try {
        setLoading(prev => ({ ...prev, stats: true }));
        const response = await apiService.getFarmerStats(token);
        const statsData = response?.data || response;
        setStats(statsData);
      } catch (error: any) {
        console.error('Error fetching farmer stats:', error);
        toast.error('Failed to load farmer statistics');
        setStats(null);
      } finally {
        setLoading(prev => ({ ...prev, stats: false }));
      }
    };

    fetchStats();
  }, [token]);

  // Fetch farmers list
  useEffect(() => {
    if (!token) return;

    const fetchFarmers = async () => {
      try {
        setLoading(prev => ({ ...prev, farmers: true }));
        const response = await apiService.getAllFarmers(
          searchTerm || undefined,
          statusFilter !== 'all' ? statusFilter : undefined,
          locationFilter !== 'all' ? locationFilter : undefined,
          token
        );
        const farmersData = response?.data || response;
        setFarmers(Array.isArray(farmersData) ? farmersData : []);
      } catch (error: any) {
        console.error('Error fetching farmers:', error);
        toast.error('Failed to load farmers');
        setFarmers([]);
      } finally {
        setLoading(prev => ({ ...prev, farmers: false }));
      }
    };

    // Debounce search
    const timeoutId = setTimeout(() => {
      fetchFarmers();
    }, searchTerm ? 500 : 0);

    return () => clearTimeout(timeoutId);
  }, [token, searchTerm, statusFilter, locationFilter]);

  // Filtering is now handled by the backend API

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active': return 'default';
      case 'suspended': return 'destructive';
      case 'under_review': return 'secondary';
      default: return 'default';
    }
  };

  const getReputationColor = (reputation: number) => {
    if (reputation >= 4.5) return 'text-green-600';
    if (reputation >= 3.5) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getRepaymentRateColor = (rate: number) => {
    if (rate >= 90) return 'text-green-600';
    if (rate >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const totalFarmers = stats?.totalFarmers || farmers.length;
  const activeFarmers = stats?.activeFarmers || farmers.filter(f => f.status === 'active').length;
  const avgRepaymentRate = stats?.avgRepaymentRate || (farmers.length > 0 ? farmers.reduce((sum, f) => sum + f.repaymentRate, 0) / farmers.length : 0);
  const totalLoansValue = stats?.totalLoansValue || farmers.reduce((sum, f) => sum + f.loans.reduce((loanSum, loan) => loanSum + loan.amount, 0), 0);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1>Farmer Management</h1>
        <p className="text-muted-foreground">Manage farmers, their loans, and track performance</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Farmers</CardTitle>
            <Tractor className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading.stats ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl">{totalFarmers}</div>
                <p className="text-xs text-muted-foreground">Registered farmers</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Active Farmers</CardTitle>
            <Tractor className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading.stats ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl">{activeFarmers}</div>
                <p className="text-xs text-muted-foreground">Currently active</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Avg Repayment Rate</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading.stats ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl">{avgRepaymentRate.toFixed(1)}%</div>
                <p className="text-xs text-muted-foreground">Loan repayment rate</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Loans Value</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading.stats ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl">N{totalLoansValue.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">All time loans</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Farmers Table */}
      <Card>
        <CardHeader>
          <CardTitle>Farmers</CardTitle>
          <CardDescription>View and manage all farmers on the platform</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6  w-1/3">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by ID, email, name, or farm name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="under_review">Under Review</SelectItem>
              </SelectContent>
            </Select>
            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {farmers.length > 0 && Array.from(new Set(farmers.map(f => {
                  const state = f.location.split(',')[0].trim();
                  return state;
                }).filter(Boolean))).map((location) => (
                  <SelectItem key={location} value={location}>
                    {location}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {loading.farmers ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : farmers.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Farmer</TableHead>
                    <TableHead>Farm Details</TableHead>
                    <TableHead>Reputation</TableHead>
                    <TableHead>Loans</TableHead>
                    <TableHead>Repayment Rate</TableHead>
                    <TableHead>Earnings</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {farmers.map((farmer) => (
                    <TableRow key={farmer.id}>
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={farmer.avatar} />
                            <AvatarFallback>
                              {farmer.firstName[0]}{farmer.lastName[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{farmer.firstName} {farmer.lastName}</p>
                            <p className="text-sm text-muted-foreground">{farmer.email}</p>
                            <p className="text-xs text-muted-foreground">{farmer.farmerId || farmer.id}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{farmer.farmName}</p>
                          <p className="text-sm text-muted-foreground">
                            <MapPin className="h-3 w-3 inline mr-1" />
                            {farmer.location}
                          </p>
                          <p className="text-xs text-muted-foreground">{farmer.farmSize} acres</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-1">
                          <Star className={`h-4 w-4 ${getReputationColor(farmer.reputation)}`} />
                          <span className={`font-medium ${getReputationColor(farmer.reputation)}`}>
                            {farmer.reputation.toFixed(1)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{farmer.totalLoans} total</p>
                          <p className="text-sm text-muted-foreground">{farmer.activeLoans} active</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`font-medium ${getRepaymentRateColor(farmer.repaymentRate)}`}>
                          {farmer.repaymentRate}%
                        </span>
                      </TableCell>
                      <TableCell>N{farmer.totalEarnings.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(farmer.status)} className="capitalize">
                          {farmer.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedFarmer(farmer)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>No farmers found</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Farmer Details Sheet */}
      {selectedFarmer && (
        <Sheet open={!!selectedFarmer} onOpenChange={() => setSelectedFarmer(null)}>
          <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
            <div className='m-4 p-4 border border-neutral-300 shadow-md rounded-2xl'>
              <SheetHeader>
                <SheetTitle>Farmer Profile</SheetTitle>
                <SheetDescription>
                  Complete information for {selectedFarmer.firstName} {selectedFarmer.lastName}
                </SheetDescription>
              </SheetHeader>

              <div className="mt-6 space-y-6">
                {/* Personal Information */}
                <div>
                  <h3 className="text-lg mb-3">Personal Information</h3>
                  <div className="flex items-center space-x-4 mb-4">
                    <Avatar className="h-16 w-16">
                      <AvatarImage src={selectedFarmer.avatar} />
                      <AvatarFallback className="text-lg">
                        {selectedFarmer.firstName[0]}{selectedFarmer.lastName[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="text-lg">{selectedFarmer.firstName} {selectedFarmer.lastName}</h3>
                      <p className="text-muted-foreground">{selectedFarmer.email}</p>
                      <Badge variant={getStatusBadgeVariant(selectedFarmer.status)} className="mt-1 capitalize">
                        {selectedFarmer.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-muted-foreground">Farmer ID</label>
                      <p>{selectedFarmer.id}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Phone</label>
                      <p>{selectedFarmer.phone}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Join Date</label>
                      <p>{new Date(selectedFarmer.joinDate).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Reputation</label>
                      <div className="flex items-center space-x-1">
                        <Star className={`h-4 w-4 ${getReputationColor(selectedFarmer.reputation)}`} />
                        <span className={`font-medium ${getReputationColor(selectedFarmer.reputation)}`}>
                          {selectedFarmer.reputation.toFixed(1)} / 5.0
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Farm Information */}
                <div>
                  <h3 className="text-lg mb-3">Farm Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-muted-foreground">Farm Name</label>
                      <p>{selectedFarmer.farmName}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Location</label>
                      <p>{selectedFarmer.location}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Farm Size</label>
                      <p>{selectedFarmer.farmSize} acres</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Total Earnings</label>
                      <p>N{selectedFarmer.totalEarnings.toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="text-sm text-muted-foreground">Crop Types</label>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {selectedFarmer.cropTypes.map((crop, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {crop}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Livestock Types</label>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {selectedFarmer.livestockTypes.length > 0 ? (
                          selectedFarmer.livestockTypes.map((livestock, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {livestock}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-sm text-muted-foreground">None</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Loan Information */}
                <div>
                  <h3 className="text-lg mb-3">Loan Information</h3>
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">Total Loans</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl">{selectedFarmer.totalLoans}</div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">Active Loans</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl">{selectedFarmer.activeLoans}</div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">Repayment Rate</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className={`text-2xl ${getRepaymentRateColor(selectedFarmer.repaymentRate)}`}>
                          {selectedFarmer.repaymentRate}%
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Loan Details */}
                  <div className="space-y-3">
                    <h4 className="font-medium">Loan History</h4>
                    {selectedFarmer.loans.map((loan) => (
                      <div key={loan.id} className="p-4 bg-muted/50 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            <span className="font-medium">{loan.id}</span>
                            <Badge variant="outline" className="text-xs capitalize">
                              {loan.category}
                            </Badge>
                            <Badge
                              variant={loan.status === 'active' ? 'default' : loan.status === 'completed' ? 'secondary' : 'destructive'}
                              className="text-xs capitalize"
                            >
                              {loan.status}
                            </Badge>
                          </div>
                          <span className="font-medium">N{loan.amount.toLocaleString()}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-2">
                          <div>
                            <label className="text-xs text-muted-foreground">Disbursed</label>
                            <p className="text-sm">{new Date(loan.disbursementDate).toLocaleDateString()}</p>
                          </div>
                          <div>
                            <label className="text-xs text-muted-foreground">Due Date</label>
                            <p className="text-sm">{new Date(loan.dueDate).toLocaleDateString()}</p>
                          </div>
                        </div>

                        {loan.status === 'active' && (
                          <div className="mb-2">
                            <div className="flex justify-between text-xs mb-1">
                              <span>Repayment Progress</span>
                              <span>N{loan.paidAmount} / N{loan.amount}</span>
                            </div>
                            <Progress
                              value={(loan.paidAmount / loan.amount) * 100}
                              className="h-2"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                              Remaining: N{loan.remainingAmount.toLocaleString()}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}

export default Farmers