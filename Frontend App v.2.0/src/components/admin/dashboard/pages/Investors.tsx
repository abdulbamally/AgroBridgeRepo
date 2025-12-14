import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../ui/table';
import { Button } from '../../../ui/button';
import { Input } from '../../../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../ui/select';
import { Badge } from '../../../ui/badge';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '../../../ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '../../../ui/avatar';
import { Separator } from '../../../ui/separator';
import { Progress } from '../../../ui/progress';
import { Search, Eye, DollarSign, TrendingUp, Users, Calendar } from 'lucide-react';

interface Investment {
  id: string;
  amount: number;
  date: string;
  type: 'loan_pool' | 'direct_farmer' | 'platform_development';
  status: 'active' | 'completed' | 'pending';
  expectedReturn: number;
  actualReturn: number;
  duration: number; // in months
}

interface Investor {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  joinDate: string;
  totalInvested: number;
  currentInvestments: number;
  totalReturns: number;
  riskProfile: 'conservative' | 'moderate' | 'aggressive';
  status: 'active' | 'inactive' | 'suspended';
  investments: Investment[];
  avatar?: string;
}

const mockInvestors: Investor[] = [
  {
    id: 'INV001',
    firstName: 'Sarah',
    lastName: 'Johnson',
    email: 'sarah.johnson@email.com',
    phone: '+1234567890',
    joinDate: '2024-01-15',
    totalInvested: 50000,
    currentInvestments: 35000,
    totalReturns: 8500,
    riskProfile: 'moderate',
    status: 'active',
    avatar: '',
    investments: [
      {
        id: 'INV001-1',
        amount: 20000,
        date: '2024-01-20',
        type: 'loan_pool',
        status: 'active',
        expectedReturn: 12,
        actualReturn: 8.5,
        duration: 12
      },
      {
        id: 'INV001-2',
        amount: 15000,
        date: '2024-02-10',
        type: 'direct_farmer',
        status: 'active',
        expectedReturn: 15,
        actualReturn: 10.2,
        duration: 6
      },
      {
        id: 'INV001-3',
        amount: 15000,
        date: '2023-12-01',
        type: 'loan_pool',
        status: 'completed',
        expectedReturn: 10,
        actualReturn: 11.5,
        duration: 3
      }
    ]
  },
  {
    id: 'INV002',
    firstName: 'Michael',
    lastName: 'Chen',
    email: 'michael.chen@email.com',
    phone: '+1234567891',
    joinDate: '2024-02-01',
    totalInvested: 75000,
    currentInvestments: 60000,
    totalReturns: 12000,
    riskProfile: 'aggressive',
    status: 'active',
    investments: [
      {
        id: 'INV002-1',
        amount: 30000,
        date: '2024-02-05',
        type: 'platform_development',
        status: 'active',
        expectedReturn: 20,
        actualReturn: 18.5,
        duration: 18
      },
      {
        id: 'INV002-2',
        amount: 30000,
        date: '2024-02-15',
        type: 'direct_farmer',
        status: 'active',
        expectedReturn: 18,
        actualReturn: 15.2,
        duration: 12
      },
      {
        id: 'INV002-3',
        amount: 15000,
        date: '2023-11-01',
        type: 'loan_pool',
        status: 'completed',
        expectedReturn: 12,
        actualReturn: 14.8,
        duration: 4
      }
    ]
  },
  {
    id: 'INV003',
    firstName: 'Elizabeth',
    lastName: 'Davis',
    email: 'elizabeth.davis@email.com',
    phone: '+1234567892',
    joinDate: '2024-03-01',
    totalInvested: 25000,
    currentInvestments: 25000,
    totalReturns: 1200,
    riskProfile: 'conservative',
    status: 'active',
    investments: [
      {
        id: 'INV003-1',
        amount: 25000,
        date: '2024-03-05',
        type: 'loan_pool',
        status: 'active',
        expectedReturn: 8,
        actualReturn: 4.8,
        duration: 24
      }
    ]
  },
  {
    id: 'INV004',
    firstName: 'Robert',
    lastName: 'Wilson',
    email: 'robert.wilson@email.com',
    phone: '+1234567893',
    joinDate: '2023-12-15',
    totalInvested: 100000,
    currentInvestments: 80000,
    totalReturns: 22000,
    riskProfile: 'moderate',
    status: 'active',
    investments: [
      {
        id: 'INV004-1',
        amount: 40000,
        date: '2024-01-01',
        type: 'direct_farmer',
        status: 'active',
        expectedReturn: 16,
        actualReturn: 12.5,
        duration: 8
      },
      {
        id: 'INV004-2',
        amount: 40000,
        date: '2024-01-15',
        type: 'loan_pool',
        status: 'active',
        expectedReturn: 12,
        actualReturn: 9.8,
        duration: 12
      },
      {
        id: 'INV004-3',
        amount: 20000,
        date: '2023-10-01',
        type: 'platform_development',
        status: 'completed',
        expectedReturn: 25,
        actualReturn: 28.5,
        duration: 6
      }
    ]
  }
];

export function Investors() {
  const [investors, setInvestors] = useState<Investor[]>(mockInvestors);
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedInvestor, setSelectedInvestor] = useState<Investor | null>(null);

  const filteredInvestors = investors.filter(investor => {
    const matchesSearch = 
      investor.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      investor.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      `${investor.firstName} ${investor.lastName}`.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRisk = riskFilter === 'all' || investor.riskProfile === riskFilter;
    const matchesStatus = statusFilter === 'all' || investor.status === statusFilter;
    
    return matchesSearch && matchesRisk && matchesStatus;
  });

  const getRiskProfileColor = (profile: string) => {
    switch (profile) {
      case 'conservative': return 'bg-blue-100 text-blue-800';
      case 'moderate': return 'bg-yellow-100 text-yellow-800';
      case 'aggressive': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active': return 'default';
      case 'inactive': return 'secondary';
      case 'suspended': return 'destructive';
      default: return 'default';
    }
  };

  const getInvestmentTypeColor = (type: string) => {
    switch (type) {
      case 'loan_pool': return 'bg-green-100 text-green-800';
      case 'direct_farmer': return 'bg-blue-100 text-blue-800';
      case 'platform_development': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const totalInvestors = investors.length;
  const totalInvested = investors.reduce((sum, inv) => sum + inv.totalInvested, 0);
  const activeInvestments = investors.reduce((sum, inv) => sum + inv.currentInvestments, 0);
  const totalReturns = investors.reduce((sum, inv) => sum + inv.totalReturns, 0);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1>Investor Management</h1>
        <p className="text-muted-foreground">Manage platform investors and track investment performance</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Investors</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{totalInvestors}</div>
            <p className="text-xs text-muted-foreground">Active participants</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Invested</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">N{totalInvested.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">All time investments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Active Investments</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">N{activeInvestments.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Currently deployed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Returns</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">${totalReturns.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Generated returns</p>
          </CardContent>
        </Card>
      </div>

      {/* Investors Table */}
      <Card>
        <CardHeader>
          <CardTitle>Investors</CardTitle>
          <CardDescription>View and manage platform investors</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by ID, email, or name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={riskFilter} onValueChange={setRiskFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Risk Profile" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Profiles</SelectItem>
                <SelectItem value="conservative">Conservative</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="aggressive">Aggressive</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Investor</TableHead>
                  <TableHead>Risk Profile</TableHead>
                  <TableHead>Total Invested</TableHead>
                  <TableHead>Current Investments</TableHead>
                  <TableHead>Total Returns</TableHead>
                  <TableHead>ROI</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredInvestors.map((investor) => {
                  const roi = investor.totalInvested > 0 ? (investor.totalReturns / investor.totalInvested * 100) : 0;
                  
                  return (
                    <TableRow key={investor.id}>
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={investor.avatar} />
                            <AvatarFallback>
                              {investor.firstName[0]}{investor.lastName[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{investor.firstName} {investor.lastName}</p>
                            <p className="text-sm text-muted-foreground">{investor.email}</p>
                            <p className="text-xs text-muted-foreground">{investor.id}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 text-xs rounded-full capitalize ${getRiskProfileColor(investor.riskProfile)}`}>
                          {investor.riskProfile}
                        </span>
                      </TableCell>
                      <TableCell>N{investor.totalInvested.toLocaleString()}</TableCell>
                      <TableCell>N{investor.currentInvestments.toLocaleString()}</TableCell>
                      <TableCell>N{investor.totalReturns.toLocaleString()}</TableCell>
                      <TableCell>
                        <span className={`font-medium ${roi >= 10 ? 'text-green-600' : roi >= 5 ? 'text-yellow-600' : 'text-red-600'}`}>
                          {roi.toFixed(1)}%
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(investor.status)} className="capitalize">
                          {investor.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Sheet>
                          <SheetTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => setSelectedInvestor(investor)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                          </SheetTrigger>
                        </Sheet>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Investor Details Sheet */}
      {selectedInvestor && (
        <Sheet open={!!selectedInvestor} onOpenChange={() => setSelectedInvestor(null)}>
          <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
           <div className='m-4 p-4 border border-neutral-300 rounded-2xl'>
             <SheetHeader>
              <SheetTitle>Investor Profile</SheetTitle>
              <SheetDescription>
                Detailed information for {selectedInvestor.firstName} {selectedInvestor.lastName}
              </SheetDescription>
            </SheetHeader>
            
            <div className="mt-6 space-y-6">
              {/* Personal Information */}
              <div>
                <h3 className="text-lg mb-3">Personal Information</h3>
                <div className="flex items-center space-x-4 mb-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={selectedInvestor.avatar} />
                    <AvatarFallback className="text-lg">
                      {selectedInvestor.firstName[0]}{selectedInvestor.lastName[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="text-lg">{selectedInvestor.firstName} {selectedInvestor.lastName}</h3>
                    <p className="text-muted-foreground">{selectedInvestor.email}</p>
                    <Badge variant={getStatusBadgeVariant(selectedInvestor.status)} className="mt-1 capitalize">
                      {selectedInvestor.status}
                    </Badge>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-muted-foreground">Investor ID</label>
                    <p>{selectedInvestor.id}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">Phone</label>
                    <p>{selectedInvestor.phone}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">Join Date</label>
                    <p>{new Date(selectedInvestor.joinDate).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">Risk Profile</label>
                    <span className={`px-2 py-1 text-xs rounded-full capitalize ${getRiskProfileColor(selectedInvestor.riskProfile)}`}>
                      {selectedInvestor.riskProfile}
                    </span>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Investment Summary */}
              <div>
                <h3 className="text-lg mb-3">Investment Summary</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Total Invested</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl">N{selectedInvestor.totalInvested.toLocaleString()}</div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Current Investments</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl">N{selectedInvestor.currentInvestments.toLocaleString()}</div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Total Returns</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl">N{selectedInvestor.totalReturns.toLocaleString()}</div>
                      <p className="text-xs text-muted-foreground">
                        {((selectedInvestor.totalReturns / selectedInvestor.totalInvested) * 100).toFixed(1)}% ROI
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>

              <Separator />

              {/* Investment Portfolio */}
              <div>
                <h3 className="text-lg mb-3">Investment Portfolio</h3>
                <div className="space-y-3">
                  {selectedInvestor.investments.map((investment) => (
                    <div key={investment.id} className="p-4 bg-muted/50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-1 text-xs rounded-full N{getInvestmentTypeColor(investment.type)}`}>
                            {investment.type.replace('_', ' ')}
                          </span>
                          <Badge variant={investment.status === 'active' ? 'default' : investment.status === 'completed' ? 'secondary' : 'outline'}>
                            {investment.status}
                          </Badge>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">N{investment.amount.toLocaleString()}</p>
                          <p className="text-xs text-muted-foreground">{investment.duration} months</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 mb-2">
                        <div>
                          <label className="text-xs text-muted-foreground">Expected Return</label>
                          <p className="text-sm">{investment.expectedReturn}%</p>
                        </div>
                        <div>
                          <label className="text-xs text-muted-foreground">Actual Return</label>
                          <p className="text-sm">{investment.actualReturn}%</p>
                        </div>
                      </div>
                      
                      <div className="mb-2">
                        <div className="flex justify-between text-xs mb-1">
                          <span>Performance</span>
                          <span>{investment.actualReturn.toFixed(1)}% of {investment.expectedReturn}%</span>
                        </div>
                        <Progress 
                          value={(investment.actualReturn / investment.expectedReturn) * 100}
                          className="h-2"
                        />
                      </div>
                      
                      <p className="text-xs text-muted-foreground">
                        Started: {new Date(investment.date).toLocaleDateString()}
                      </p>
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

export default Investors