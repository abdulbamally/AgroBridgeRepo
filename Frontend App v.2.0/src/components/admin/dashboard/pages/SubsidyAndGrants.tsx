import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../ui/table';
import { Button } from '../../../ui/button';
import { Input } from '../../../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../ui/select';
import { Badge } from '../../../ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../../../ui/dialog';
import { Label } from '../../../ui/label';
import { Textarea } from '../../../ui/textarea';
import { AlertTriangle, DollarSign, TrendingUp, Calendar, Plus, Eye } from 'lucide-react';
import { AdminLevel } from '../../adminLevel';

interface SubsidyGrant {
  id: string;
  name: string;
  type: 'subsidy' | 'grant';
  source: 'government' | 'ngo' | 'international' | 'corporate';
  amount: number;
  receivedDate: string;
  expiryDate: string;
  status: 'active' | 'expired' | 'utilized' | 'pending';
  description: string;
  conditions: string[];
  utilizedAmount: number;
  remainingAmount: number;
  beneficiaries: number;
  contactPerson: string;
  contactEmail: string;
}

const mockSubsidiesGrants: SubsidyGrant[] = [
  {
    id: 'SG001',
    name: 'Agricultural Development Fund 2024',
    type: 'grant',
    source: 'government',
    amount: 500000,
    receivedDate: '2024-01-15',
    expiryDate: '2024-12-31',
    status: 'active',
    description: 'Government grant to support smallholder farmers with improved seeds and fertilizers',
    conditions: [
      'Must support farmers with less than 5 acres',
      'Priority to organic farming practices',
      'Quarterly reporting required'
    ],
    utilizedAmount: 150000,
    remainingAmount: 350000,
    beneficiaries: 120,
    contactPerson: 'Dr. James Wilson',
    contactEmail: 'j.wilson@agriculture.gov'
  },
  {
    id: 'SG002',
    name: 'Climate Smart Agriculture Initiative',
    type: 'grant',
    source: 'international',
    amount: 750000,
    receivedDate: '2024-02-01',
    expiryDate: '2025-01-31',
    status: 'active',
    description: 'International funding for climate-resilient farming techniques and equipment',
    conditions: [
      'Focus on climate adaptation',
      'Environmental impact assessment required',
      'Must include training programs'
    ],
    utilizedAmount: 200000,
    remainingAmount: 550000,
    beneficiaries: 85,
    contactPerson: 'Maria Rodriguez',
    contactEmail: 'rodriguez@climateagri.org'
  },
  {
    id: 'SG003',
    name: 'Women in Agriculture Empowerment',
    type: 'subsidy',
    source: 'ngo',
    amount: 200000,
    receivedDate: '2024-01-10',
    expiryDate: '2024-06-30',
    status: 'utilized',
    description: 'NGO subsidy specifically for supporting women farmers and agricultural entrepreneurs',
    conditions: [
      'Only for female farmers',
      'Must provide business training',
      'Micro-credit component required'
    ],
    utilizedAmount: 200000,
    remainingAmount: 0,
    beneficiaries: 250,
    contactPerson: 'Sarah Chen',
    contactEmail: 's.chen@womenagriculture.org'
  },
  {
    id: 'SG004',
    name: 'Corporate Social Responsibility Fund',
    type: 'grant',
    source: 'corporate',
    amount: 300000,
    receivedDate: '2024-03-01',
    expiryDate: '2024-08-31',
    status: 'active',
    description: 'Corporate funding for sustainable farming practices and technology adoption',
    conditions: [
      'Technology adoption focus',
      'Sustainability metrics tracking',
      'Brand visibility requirements'
    ],
    utilizedAmount: 50000,
    remainingAmount: 250000,
    beneficiaries: 45,
    contactPerson: 'Robert Kim',
    contactEmail: 'r.kim@agricorp.com'
  },
  {
    id: 'SG005',
    name: 'Emergency Agricultural Relief',
    type: 'subsidy',
    source: 'government',
    amount: 150000,
    receivedDate: '2023-11-01',
    expiryDate: '2024-02-28',
    status: 'expired',
    description: 'Emergency relief fund for farmers affected by drought conditions',
    conditions: [
      'Drought-affected areas only',
      'Proof of crop loss required',
      'Direct cash assistance'
    ],
    utilizedAmount: 120000,
    remainingAmount: 30000,
    beneficiaries: 180,
    contactPerson: 'David Thompson',
    contactEmail: 'd.thompson@relief.gov'
  }
];

interface SubsidiesGrantsProps {
  adminLevel: AdminLevel;
}

export function SubsidyAndGrants({ adminLevel }: SubsidiesGrantsProps) {
  const [subsidiesGrants, setSubsidiesGrants] = useState<SubsidyGrant[]>(mockSubsidiesGrants);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  if (adminLevel !== 'super') {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl mb-2">Access Restricted</h2>
            <p className="text-muted-foreground">
              Subsidies and grants management is only available to Super Admin users.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const filteredItems = subsidiesGrants.filter(item => {
    const matchesType = typeFilter === 'all' || item.type === typeFilter;
    const matchesSource = sourceFilter === 'all' || item.source === sourceFilter;
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    return matchesType && matchesSource && matchesStatus;
  });

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active': return 'default';
      case 'utilized': return 'secondary';
      case 'expired': return 'destructive';
      case 'pending': return 'outline';
      default: return 'default';
    }
  };

  const getSourceColor = (source: string) => {
    switch (source) {
      case 'government': return 'bg-blue-100 text-blue-800';
      case 'ngo': return 'bg-green-100 text-green-800';
      case 'international': return 'bg-purple-100 text-purple-800';
      case 'corporate': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const totalAmount = subsidiesGrants.reduce((sum, item) => sum + item.amount, 0);
  const utilizedAmount = subsidiesGrants.reduce((sum, item) => sum + item.utilizedAmount, 0);
  const remainingAmount = subsidiesGrants.reduce((sum, item) => sum + item.remainingAmount, 0);
  const totalBeneficiaries = subsidiesGrants.reduce((sum, item) => sum + item.beneficiaries, 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1>Subsidies & Grants</h1>
          <p className="text-muted-foreground">Manage external funding, contracts, and strategic partnerships (Super Admin Only)</p>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Funding
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Subsidy/Grant</DialogTitle>
              <DialogDescription>
                Record new external funding or partnership
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Fund Name</Label>
                  <Input id="name" placeholder="Enter fund name" />
                </div>
                <div>
                  <Label htmlFor="type">Type</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="grant">Grant</SelectItem>
                      <SelectItem value="subsidy">Subsidy</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="source">Source</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select source" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="government">Government</SelectItem>
                      <SelectItem value="ngo">NGO</SelectItem>
                      <SelectItem value="international">International</SelectItem>
                      <SelectItem value="corporate">Corporate</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="amount">Amount ($)</Label>
                  <Input id="amount" type="number" placeholder="Enter amount" />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="receivedDate">Received Date</Label>
                  <Input id="receivedDate" type="date" />
                </div>
                <div>
                  <Label htmlFor="expiryDate">Expiry Date</Label>
                  <Input id="expiryDate" type="date" />
                </div>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" placeholder="Enter description" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="contactPerson">Contact Person</Label>
                  <Input id="contactPerson" placeholder="Enter contact name" />
                </div>
                <div>
                  <Label htmlFor="contactEmail">Contact Email</Label>
                  <Input id="contactEmail" type="email" placeholder="Enter contact email" />
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setIsCreateDialogOpen(false)}>
                Add Funding
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Funding</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">${totalAmount.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">All sources</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Utilized Amount</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">${utilizedAmount.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {((utilizedAmount / totalAmount) * 100).toFixed(1)}% utilized
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Remaining Funds</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">${remainingAmount.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Available to use</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Beneficiaries</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{totalBeneficiaries.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Farmers supported</p>
          </CardContent>
        </Card>
      </div>

      {/* Subsidies & Grants Table */}
      <Card>
        <CardHeader>
          <CardTitle>Funding Sources</CardTitle>
          <CardDescription>Track external contracts and strategic partnerships</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="grant">Grants</SelectItem>
                <SelectItem value="subsidy">Subsidies</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                <SelectItem value="government">Government</SelectItem>
                <SelectItem value="ngo">NGO</SelectItem>
                <SelectItem value="international">International</SelectItem>
                <SelectItem value="corporate">Corporate</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="utilized">Utilized</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fund Name</TableHead>
                  <TableHead>Type/Source</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Utilized</TableHead>
                  <TableHead>Remaining</TableHead>
                  <TableHead>Beneficiaries</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Expiry</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-sm text-muted-foreground">{item.id}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <Badge variant="outline" className="text-xs capitalize">
                          {item.type}
                        </Badge>
                        <br />
                        <span className={`px-2 py-1 text-xs rounded-full ${getSourceColor(item.source)}`}>
                          {item.source}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>${item.amount.toLocaleString()}</TableCell>
                    <TableCell>
                      <div>
                        <p>${item.utilizedAmount.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">
                          {((item.utilizedAmount / item.amount) * 100).toFixed(1)}%
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>${item.remainingAmount.toLocaleString()}</TableCell>
                    <TableCell>{item.beneficiaries}</TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(item.status)} className="capitalize">
                        {item.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(item.expiryDate).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-1" />
                        Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Summary by Source */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Funding by Source</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {['government', 'ngo', 'international', 'corporate'].map(source => {
                const items = subsidiesGrants.filter(item => item.source === source);
                const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
                const utilizedAmount = items.reduce((sum, item) => sum + item.utilizedAmount, 0);
                return (
                  <div key={source} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className={`px-2 py-1 text-xs rounded-full ${getSourceColor(source)}`}>
                        {source}
                      </span>
                      <span className="font-medium capitalize">{source}</span>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">${totalAmount.toLocaleString()}</p>
                      <p className="text-sm text-muted-foreground">
                        ${utilizedAmount.toLocaleString()} utilized
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Expirations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {subsidiesGrants
                .filter(item => item.status === 'active')
                .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime())
                .slice(0, 5)
                .map(item => (
                  <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted-foreground">
                        ${item.remainingAmount.toLocaleString()} remaining
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm">{new Date(item.expiryDate).toLocaleDateString()}</p>
                      <p className="text-xs text-muted-foreground">
                        {Math.ceil((new Date(item.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} days
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default SubsidyAndGrants