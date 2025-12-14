import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../ui/table';
import { Button } from '../../../ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../ui/select';
import { Badge } from '../../../ui/badge';
import { Input } from '../../../ui/input';
import { Label } from '../../../ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../ui/tabs';
import { AlertTriangle, Package, TrendingUp, Calendar, Check, Eye, Loader2, Search, CheckCircle2, XCircle } from 'lucide-react';
import { AdminLevel } from '../../adminLevel';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useAuth } from '@/context/AuthContext';
import { apiService } from '@/lib/api';
import { toast } from 'sonner';

interface ProcurementItem {
  id: string;
  farmerId: string;
  farmerName: string;
  productName: string;
  category: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalCost: number;
  purchaseDate: string;
  status: 'pending' | 'approved' | 'invoiced' | 'paid' | 'delivered' | 'cancelled';
  location?: string;
}

interface ProcurementStats {
  totalProcurements: number;
  pendingApproval: number;
  totalValue: number;
  approvedValue: number;
}

interface MonthlyProcurementData {
  month: string;
  amount: number;
  orders: number;
}

interface CategoryDistribution {
  name: string;
  value: number;
  color: string;
}

interface ProcurementSummary {
  byStatus: Array<{ status: string; count: number; value: number }>;
  byCategory: Array<{ category: string; count: number; value: number }>;
  byRegion: Array<{ region: string; count: number; value: number }>;
}

interface ProcurementManagementProps {
  adminLevel: AdminLevel;
}

export function Procurements({ adminLevel }: ProcurementManagementProps) {
  const { token } = useAuth();
  const [procurements, setProcurements] = useState<ProcurementItem[]>([]);
  const [stats, setStats] = useState<ProcurementStats | null>(null);
  const [monthlyData, setMonthlyData] = useState<MonthlyProcurementData[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryDistribution[]>([]);
  const [summary, setSummary] = useState<ProcurementSummary | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const [loading, setLoading] = useState({
    procurements: true,
    stats: true,
    trends: true,
    categories: true,
    summary: true,
  });

  // Fetch procurement statistics
  useEffect(() => {
    if (!token) return;

    const fetchStats = async () => {
      try {
        setLoading(prev => ({ ...prev, stats: true }));
        const response = await apiService.getProcurementStats(token);
        const statsData = response?.data || response;
        setStats(statsData);
      } catch (error: any) {
        console.error('Error fetching procurement stats:', error);
        toast.error('Failed to load procurement statistics');
        setStats(null);
      } finally {
        setLoading(prev => ({ ...prev, stats: false }));
      }
    };

    fetchStats();
  }, [token]);

  // Fetch all procurements
  useEffect(() => {
    if (!token) return;

    const fetchProcurements = async () => {
      try {
        setLoading(prev => ({ ...prev, procurements: true }));
        const response = await apiService.getAllProcurements(token);
        const procurementsData = response?.data || response;
        setProcurements(Array.isArray(procurementsData) ? procurementsData : []);
      } catch (error: any) {
        console.error('Error fetching procurements:', error);
        toast.error('Failed to load procurements');
        setProcurements([]);
      } finally {
        setLoading(prev => ({ ...prev, procurements: false }));
      }
    };

    fetchProcurements();
  }, [token]);

  // Fetch monthly trends
  useEffect(() => {
    if (!token) return;

    const fetchTrends = async () => {
      try {
        setLoading(prev => ({ ...prev, trends: true }));
        const response = await apiService.getMonthlyProcurementTrends(6, token);
        const trendsData = response?.data || response;
        setMonthlyData(Array.isArray(trendsData) ? trendsData : []);
      } catch (error: any) {
        console.error('Error fetching monthly trends:', error);
        toast.error('Failed to load monthly procurement trends');
        setMonthlyData([]);
      } finally {
        setLoading(prev => ({ ...prev, trends: false }));
      }
    };

    fetchTrends();
  }, [token]);

  // Fetch category distribution
  useEffect(() => {
    if (!token) return;

    const fetchCategories = async () => {
      try {
        setLoading(prev => ({ ...prev, categories: true }));
        const response = await apiService.getProcurementCategoryDistribution(token);
        const categoriesData = response?.data || response;
        setCategoryData(Array.isArray(categoriesData) ? categoriesData : []);
      } catch (error: any) {
        console.error('Error fetching category distribution:', error);
        toast.error('Failed to load category distribution');
        setCategoryData([]);
      } finally {
        setLoading(prev => ({ ...prev, categories: false }));
      }
    };

    fetchCategories();
  }, [token]);

  // Fetch summary
  useEffect(() => {
    if (!token) return;

    const fetchSummary = async () => {
      try {
        setLoading(prev => ({ ...prev, summary: true }));
        const response = await apiService.getProcurementSummary(token);
        const summaryData = response?.data || response;
        setSummary(summaryData);
      } catch (error: any) {
        console.error('Error fetching procurement summary:', error);
        toast.error('Failed to load procurement summary');
        setSummary(null);
      } finally {
        setLoading(prev => ({ ...prev, summary: false }));
      }
    };

    fetchSummary();
  }, [token]);

  if (adminLevel === 'level3') {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl mb-2">Access Restricted</h2>
            <p className="text-muted-foreground">
              Procurement management is only available to Super Admin and Level 2 Admin users.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const filteredProcurements = procurements.filter(item => {
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
    return matchesStatus && matchesCategory;
  });

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'pending': return 'secondary';
      case 'approved': return 'default';
      case 'invoiced':
      case 'procurement_in_progress': return 'outline';
      case 'paid':
      case 'completed': return 'default';
      case 'delivered': return 'default';
      case 'cancelled': return 'destructive';
      default: return 'default';
    }
  };

  const handleApproveSelected = () => {
    // TODO: Implement approve functionality
    toast.info('Approve functionality will be implemented');
    setSelectedItems([]);
  };

  const handleSendInvoice = () => {
    // TODO: Implement send invoice functionality
    toast.info('Send invoice functionality will be implemented');
    setSelectedItems([]);
  };

  const totalProcurements = stats?.totalProcurements || procurements.length;
  const pendingApproval = stats?.pendingApproval || procurements.filter(p => p.status === 'pending').length;
  const totalValue = stats?.totalValue || procurements.reduce((sum, p) => sum + p.totalCost, 0);
  const approvedValue = stats?.approvedValue || procurements.filter(p => p.status === 'approved').reduce((sum, p) => sum + p.totalCost, 0);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1>Procurement Management</h1>
        <p className="text-muted-foreground">Manage farmer purchases and supplier procurement (Level 2+ Admin)</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Procurements</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading.stats ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl">{totalProcurements}</div>
                <p className="text-xs text-muted-foreground">All time purchases</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Pending Approval</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading.stats ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl">{pendingApproval}</div>
                <p className="text-xs text-muted-foreground">Awaiting review</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Value</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading.stats ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl">N{totalValue.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">All procurements</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Approved Value</CardTitle>
            <Check className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading.stats ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl">N{approvedValue.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">Ready for invoice</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Monthly Procurement Trends</CardTitle>
            <CardDescription>Value and volume over time</CardDescription>
          </CardHeader>
          <CardContent>
            {loading.trends ? (
              <div className="flex items-center justify-center h-[300px]">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="amount" fill="#8884d8" name="Amount (N)" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                <p>No procurement trend data available</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Category Distribution</CardTitle>
            <CardDescription>Procurement by category</CardDescription>
          </CardHeader>
          <CardContent>
            {loading.categories ? (
              <div className="flex items-center justify-center h-[300px]">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                <p>No category data available</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Procurement Management */}
      <Card>
        <CardHeader>
          <CardTitle>Procurement Orders</CardTitle>
          <CardDescription>Review and manage farmer procurement requests</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="orders" className="w-full">
            <TabsList>
              <TabsTrigger value="orders">Procurement Orders</TabsTrigger>
              <TabsTrigger value="process">Process Procurement</TabsTrigger>
            </TabsList>

            <TabsContent value="orders" className="space-y-4 mt-4">
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full md:w-48">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="invoiced">Invoiced</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-full md:w-48">
                    <SelectValue placeholder="Filter by category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="Fertilizer">Fertilizer</SelectItem>
                    <SelectItem value="Seeds">Seeds</SelectItem>
                    <SelectItem value="Equipment">Equipment</SelectItem>
                    <SelectItem value="Pesticide">Pesticide</SelectItem>
                    <SelectItem value="Feed">Feed</SelectItem>
                  </SelectContent>
                </Select>

                {selectedItems.length > 0 && (
                  <div className="flex gap-2">
                    <Button onClick={handleApproveSelected}>
                      <Check className="h-4 w-4 mr-2" />
                      Approve Selected ({selectedItems.length})
                    </Button>
                    <Button variant="outline" onClick={handleSendInvoice}>
                      Send Invoice
                    </Button>
                  </div>
                )}
              </div>

              {loading.procurements ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : filteredProcurements.length > 0 ? (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <input
                            type="checkbox"
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedItems(filteredProcurements.map(p => p.id));
                              } else {
                                setSelectedItems([]);
                              }
                            }}
                          />
                        </TableHead>
                        <TableHead>Order ID</TableHead>
                        <TableHead>Farmer</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead>Unit Cost</TableHead>
                        <TableHead>Total</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredProcurements.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <input
                              type="checkbox"
                              checked={selectedItems.includes(item.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedItems([...selectedItems, item.id]);
                                } else {
                                  setSelectedItems(selectedItems.filter(id => id !== item.id));
                                }
                              }}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{item.id.substring(0, 8)}...</TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{item.farmerName}</p>
                              <p className="text-sm text-muted-foreground">{item.farmerId.substring(0, 8)}...</p>
                              {item.location && (
                                <p className="text-xs text-muted-foreground">{item.location}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{item.productName}</p>
                              <p className="text-sm text-muted-foreground">{item.category}</p>
                            </div>
                          </TableCell>
                          <TableCell>{item.quantity} {item.unit}</TableCell>
                          <TableCell>N{item.unitPrice.toFixed(2)}</TableCell>
                          <TableCell>N{item.totalCost.toFixed(2)}</TableCell>
                          <TableCell>
                            <Badge variant={getStatusBadgeVariant(item.status)} className="capitalize">
                              {item.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{new Date(item.purchaseDate).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <Button variant="outline" size="sm">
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
                  <p>No procurements found</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="process" className="space-y-4 mt-4">
              <ProcessProcurementTab token={token} onSuccess={() => {
                // Refresh procurements after processing
                window.location.reload();
              }} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Summary Report */}
      {summary && (
        <Card>
          <CardHeader>
            <CardTitle>Procurement Summary</CardTitle>
          </CardHeader>
          <CardContent>
            {loading.summary ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <h4 className="font-medium mb-3">By Status</h4>
                  <div className="space-y-2">
                    {summary.byStatus.map((item) => (
                      <div key={item.status} className="flex justify-between items-center p-2 bg-muted/50 rounded">
                        <span className="capitalize">{item.status}</span>
                        <div className="text-right">
                          <div className="font-medium">{item.count} orders</div>
                          <div className="text-sm text-muted-foreground">N{item.value.toFixed(2)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-3">By Category</h4>
                  <div className="space-y-2">
                    {summary.byCategory.map((item) => (
                      <div key={item.category} className="flex justify-between items-center p-2 bg-muted/50 rounded">
                        <span>{item.category}</span>
                        <div className="text-right">
                          <div className="font-medium">{item.count} orders</div>
                          <div className="text-sm text-muted-foreground">N{item.value.toFixed(2)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-3">By Region</h4>
                  <div className="space-y-2">
                    {summary.byRegion.map((item) => (
                      <div key={item.region} className="flex justify-between items-center p-2 bg-muted/50 rounded">
                        <span>{item.region}</span>
                        <div className="text-right">
                          <div className="font-medium">{item.count} orders</div>
                          <div className="text-sm text-muted-foreground">N{item.value.toFixed(2)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Process Procurement Tab Component
interface ProcessProcurementTabProps {
  token: string | null;
  onSuccess?: () => void;
}

interface SearchedProcurement {
  id: string;
  farmerId: string;
  farmerName: string;
  farmerEmail: string;
  farmerPhone: string | null;
  totalAmount: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    id: string;
    productName: string;
    quantity: number;
    estimatedPrice: number;
    supplier: { name: string; email: string } | null;
  }>;
  loanRequest: { id: string; requestedAmount: number; approvedAmount: number; status: string } | null;
  location: string;
}

function ProcessProcurementTab({ token, onSuccess }: ProcessProcurementTabProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchedProcurement, setSearchedProcurement] = useState<SearchedProcurement | null>(null);
  const [searching, setSearching] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [batchProcessing, setBatchProcessing] = useState(false);
  const [batchResult, setBatchResult] = useState<any>(null);

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'pending': return 'secondary';
      case 'approved': return 'default';
      case 'invoiced':
      case 'procurement_in_progress': return 'outline';
      case 'paid':
      case 'completed': return 'default';
      case 'delivered': return 'default';
      case 'cancelled': return 'destructive';
      default: return 'default';
    }
  };

  const handleSearch = async () => {
    if (!token || !searchTerm.trim()) {
      toast.error('Please enter a procurement ID or farmer email');
      return;
    }

    try {
      setSearching(true);
      const response = await apiService.searchProcurement(searchTerm.trim(), token);
      const procurementData = response?.data || response;
      setSearchedProcurement(procurementData);
    } catch (error: any) {
      console.error('Error searching procurement:', error);
      toast.error(`Failed to search procurement: ${error.message || 'Procurement not found'}`);
      setSearchedProcurement(null);
    } finally {
      setSearching(false);
    }
  };

  const handleDisburse = async () => {
    if (!token || !searchedProcurement) return;

    try {
      setProcessing(true);
      await apiService.disburseProcurement(searchedProcurement.id, token);
      toast.success('Procurement disbursed successfully!');
      setSearchedProcurement(null);
      setSearchTerm('');
      onSuccess?.();
    } catch (error: any) {
      console.error('Error disbursing procurement:', error);
      toast.error(`Failed to disburse procurement: ${error.message || 'An unexpected error occurred'}`);
    } finally {
      setProcessing(false);
    }
  };

  const handleDecline = async () => {
    if (!token || !searchedProcurement) return;

    const reason = prompt('Please provide a reason for declining this procurement:');
    if (!reason) return;

    try {
      setProcessing(true);
      await apiService.declineProcurement(searchedProcurement.id, reason, token);
      toast.success('Procurement declined successfully!');
      setSearchedProcurement(null);
      setSearchTerm('');
      onSuccess?.();
    } catch (error: any) {
      console.error('Error declining procurement:', error);
      toast.error(`Failed to decline procurement: ${error.message || 'An unexpected error occurred'}`);
    } finally {
      setProcessing(false);
    }
  };

  const handleBatchProcess = async () => {
    if (!token) return;

    if (!confirm('Are you sure you want to process all approved procurements? This action cannot be undone.')) {
      return;
    }

    try {
      setBatchProcessing(true);
      const response = await apiService.batchProcessApprovedProcurements(token);
      const result = response?.data || response;
      setBatchResult(result);
      toast.success(`Batch processing completed! ${result.processed} procurements processed.`);
      onSuccess?.();
    } catch (error: any) {
      console.error('Error batch processing procurements:', error);
      toast.error(`Failed to batch process procurements: ${error.message || 'An unexpected error occurred'}`);
    } finally {
      setBatchProcessing(false);
    }
  };

  const canDisburse = searchedProcurement && (searchedProcurement.status === 'APPROVED' || searchedProcurement.status === 'PENDING');
  const canDecline = searchedProcurement && searchedProcurement.status !== 'CANCELLED' && searchedProcurement.status !== 'COMPLETED';

  return (
    <div className="space-y-6">
      {/* Search Section */}
      <div className="space-y-4">
        <div>
          <Label htmlFor="procurement-search">Search Procurement</Label>
          <div className="flex gap-2 mt-1">
            <Input
              id="procurement-search"
              placeholder="Enter Procurement ID or Farmer Email"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSearch();
                }
              }}
            />
            <Button onClick={handleSearch} disabled={searching || !searchTerm.trim()}>
              {searching ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Searching...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4 mr-2" />
                  Search
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Searched Procurement Details */}
        {searchedProcurement && (
          <Card>
            <CardHeader>
              <CardTitle>Procurement Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Procurement ID</Label>
                  <p className="font-medium">{searchedProcurement.id}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Status</Label>
                  <Badge variant={getStatusBadgeVariant(searchedProcurement.status.toLowerCase())} className="capitalize">
                    {searchedProcurement.status.toLowerCase()}
                  </Badge>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Farmer Name</Label>
                  <p className="font-medium">{searchedProcurement.farmerName}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Farmer Email</Label>
                  <p className="font-medium">{searchedProcurement.farmerEmail}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Total Amount</Label>
                  <p className="font-medium text-lg">N{searchedProcurement.totalAmount.toLocaleString()}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Location</Label>
                  <p className="font-medium">{searchedProcurement.location}</p>
                </div>
              </div>

              {searchedProcurement.loanRequest && (
                <div className="border-t pt-4">
                  <Label className="text-xs text-muted-foreground">Linked Loan</Label>
                  <div className="mt-2 p-3 bg-muted rounded-md">
                    <p className="text-sm">
                      <span className="font-medium">Loan ID:</span> {searchedProcurement.loanRequest.id.substring(0, 8)}...
                    </p>
                    <p className="text-sm">
                      <span className="font-medium">Approved Amount:</span> N{searchedProcurement.loanRequest.approvedAmount.toLocaleString()}
                    </p>
                  </div>
                </div>
              )}

              <div className="border-t pt-4">
                <Label className="text-xs text-muted-foreground mb-2 block">Items</Label>
                <div className="space-y-2">
                  {searchedProcurement.items.map((item) => (
                    <div key={item.id} className="p-3 bg-muted rounded-md">
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-sm text-muted-foreground">
                        Quantity: {item.quantity} | Price: N{item.estimatedPrice.toLocaleString()} | Total: N{(item.quantity * item.estimatedPrice).toLocaleString()}
                      </p>
                      {item.supplier && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Supplier: {item.supplier.name} ({item.supplier.email})
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t">
                {canDisburse && (
                  <Button onClick={handleDisburse} disabled={processing} className="flex-1">
                    {processing ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Disburse Procurement
                      </>
                    )}
                  </Button>
                )}
                {canDecline && (
                  <Button onClick={handleDecline} disabled={processing} variant="destructive" className="flex-1">
                    {processing ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 mr-2" />
                        Decline Procurement
                      </>
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Batch Process Section */}
      <Card>
        <CardHeader>
          <CardTitle>Batch Process Approved Procurements</CardTitle>
          <CardDescription>Process all approved procurements at once</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            This will process all approved procurements by deducting funds from farmers' unwithdrawable wallets.
            Funds will be deducted from the farmer's wallet linked to their loan.
          </p>
          <Button
            onClick={handleBatchProcess}
            disabled={batchProcessing}
            className="w-full"
            variant="default"
          >
            {batchProcessing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing All Approved Procurements...
              </>
            ) : (
              <>
                <Package className="h-4 w-4 mr-2" />
                Process All Approved Procurements
              </>
            )}
          </Button>

          {batchResult && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="text-base">Batch Processing Results</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Processed</Label>
                    <p className="text-2xl font-bold text-green-600">{batchResult.processed}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Failed</Label>
                    <p className="text-2xl font-bold text-red-600">{batchResult.failed}</p>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs text-muted-foreground">Total Amount Disbursed</Label>
                    <p className="text-xl font-bold">N{batchResult.totalAmount?.toLocaleString() || '0'}</p>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs text-muted-foreground">Source Account</Label>
                    <p className="font-medium">{batchResult.sourceAccount || 'Farmer Unwithdrawable Wallets'}</p>
                  </div>
                </div>
                {batchResult.errors && batchResult.errors.length > 0 && (
                  <div className="mt-4 border-t pt-4">
                    <Label className="text-xs text-muted-foreground mb-2 block">Errors</Label>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {batchResult.errors.map((error: any, index: number) => (
                        <p key={index} className="text-xs text-red-600">
                          {error.procurementId?.substring(0, 8)}...: {error.error}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default Procurements;
