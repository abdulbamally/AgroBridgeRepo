import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../ui/table';
import { Button } from '../../../ui/button';
import { Input } from '../../../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../ui/select';
import { Badge } from '../../../ui/badge';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '../../../ui/sheet';
import { Separator } from '../../../ui/separator';
import { Progress } from '../../../ui/progress';
import { Search, Eye, Check, X, Clock, DollarSign, Tractor, Package, Loader2 } from 'lucide-react';
import { AdminLevel } from '../../adminLevel';
import { apiService, useApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';

// Update interface to match backend response
interface LoanApplication {
  id: string;
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  category: 'livestock' | 'crop' | 'equipment';
  amount: number;
  status: 'pending' | 'approved' | 'rejected' | 'disbursed';
  applicationDate: string;
  approvalDate?: string;
  disbursementDate?: string;
  repaymentSchedule: {
    totalAmount: number;
    paidAmount: number;
    remainingAmount: number;
    installments: {
      dueDate: string;
      amount: number;
      status: 'paid' | 'pending' | 'overdue';
    }[];
  };
  farmDetails: {
    farmSize: number;
    location: string;
    cropType?: string;
    livestockType?: string;
  };
  documents: {
    name: string;
    type: string;
    status: 'verified' | 'pending' | 'rejected';
  }[];
}

// Interface for loan statistics from backend (matches getLoanStats summary)
interface LoanStatsSummary {
  totalLoans: number;
  loansUnderReview: number;
  approvedLoans: number;
  totalAmountRequested: number;
}

interface LoanStats {
  summary: LoanStatsSummary;
  // loans array is returned by backend but not strictly needed here
}

interface LoanManagementProps {
  adminLevel: AdminLevel;
}

interface LoanSearch {
  query: string;
  category: string;
  status: string;
}

// Map backend loan status (Prisma LoanStatus) to UI status values
const mapBackendStatusToUiStatus = (statusRaw: string): LoanApplication['status'] => {
  const status = statusRaw?.toUpperCase?.() || '';
  switch (status) {
    case 'PENDING':
    case 'UNDER_REVIEW':
      return 'pending';
    case 'APPROVED':
    case 'APPROVED_PENDING_DISBURSEMENT':
      return 'approved';
    case 'REJECTED':
      return 'rejected';
    case 'DISBURSED':
      return 'disbursed';
    default:
      return 'pending';
  }
};

// Map backend LoanPurpose to UI category
const mapLoanPurposeToCategory = (purposeRaw: string): LoanApplication['category'] => {
  const purpose = purposeRaw?.toUpperCase?.() || '';
  switch (purpose) {
    case 'LIVESTOCK':
      return 'livestock';
    case 'CROP_FARMING':
      return 'crop';
    case 'EQUIPMENT':
      return 'equipment';
    default:
      return 'equipment';
  }
};

// Normalize backend loanRequest object into LoanApplication used by UI
const mapBackendLoanToLoanApplication = (loan: any): LoanApplication => {
  const farmer = loan?.farmer || {};
  const requestedAmount = Number(loan?.requestedAmount ?? loan?.approvedAmount ?? loan?.amount ?? 0);

  const totalApproved = Number(loan?.approvedAmount ?? requestedAmount);
  const totalRepaid = Number(loan?.repaidAmount ?? 0);

  const repaymentSchedules = Array.isArray(loan?.repaymentSchedules)
    ? loan.repaymentSchedules
    : [];

  return {
    id: loan?.id ?? loan?.loanId ?? loan?.serialNo ?? '',
    firstName: farmer.firstName ?? '',
    middleName: farmer.middleName ?? '',
    lastName: farmer.surName ?? farmer.lastName ?? '',
    email: farmer.email ?? '',
    category: mapLoanPurposeToCategory(String(loan?.loanPurpose ?? '')),
    amount: requestedAmount,
    status: mapBackendStatusToUiStatus(String(loan?.status ?? '')),
    applicationDate: loan?.createdAt ?? loan?.submissionDate ?? new Date().toISOString(),
    approvalDate: loan?.approvedDate ?? undefined,
    disbursementDate: loan?.disbursedDate ?? undefined,
    repaymentSchedule: {
      totalAmount: totalApproved,
      paidAmount: totalRepaid,
      remainingAmount: Math.max(0, totalApproved - totalRepaid),
      installments: repaymentSchedules.map((schedule: any) => ({
        dueDate: schedule?.dueDate ?? schedule?.scheduledDate ?? new Date().toISOString(),
        amount: Number(schedule?.amount ?? schedule?.installmentAmount ?? 0),
        status: (String(schedule?.status ?? 'PENDING').toLowerCase() as 'paid' | 'pending' | 'overdue'),
      })),
    },
    farmDetails: {
      farmSize: Number(loan?.farmSize ?? 0),
      location:
        loan?.locationVillage ||
        loan?.locationState ||
        loan?.locationLGA ||
        '',
      cropType: loan?.cropType ?? undefined,
      livestockType: loan?.livestockDetails?.livestockCategory ?? undefined,
    },
    documents: Array.isArray(loan?.documentUrls)
      ? loan.documentUrls.map((url: string) => ({
        name: url.split('/').pop() || 'Document',
        type: 'file',
        status: 'verified' as const,
      }))
      : [],
  };
};

function Loans({ adminLevel }: LoanManagementProps) {
  const [searchParams, setParams] = useState<LoanSearch>({ query: '', category: '', status: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedLoan, setSelectedLoan] = useState<LoanApplication | null>(null);
  const [loadingActions, setLoadingActions] = useState<{ [key: string]: boolean }>({});

  // Get auth context - you might need to update this based on your auth context structure
  const { token, userProfile } = useAuth(); // Assuming user info is available in auth context

  // Set user context for API service
  useEffect(() => {
    if (userProfile && token) {
      apiService.setUserContext({
        userId: userProfile.id,
        role: userProfile.role, // Make sure role is provided
        firstName: userProfile.firstName,
        surname: userProfile.lastName,
        email: userProfile.email
      });
    }
  }, [userProfile, token]);

  // Fetch loan statistics from backend
  const {
    data: loanStats,
    loading: statsLoading,
    error: statsError
  } = useApi<LoanStats>(
    () => apiService.getLoanstats(token),
    [token],
    { skip: !token || !userProfile }
  );

  // Fetch all loans from backend
  const {
    data: loansData,
    loading: loansLoading,
    error: loansError,
    refetch: refetchLoans
  } = useApi<any[]>(
    () => apiService.getAllLoan(token),
    [token],
    { skip: !token || !userProfile }
  );

  // Normalize backend data into UI-friendly LoanApplication objects
  const loans: LoanApplication[] = Array.isArray(loansData)
    ? loansData.map(mapBackendLoanToLoanApplication)
    : [];

  // Filter out approved and rejected loans from pending view (they should only show pending loans)
  const filteredLoans = loans.filter(loan => {
    const matchesSearch =
      loan.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      loan.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      `${loan.firstName} ${loan.middleName} ${loan.lastName}`.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = categoryFilter === 'all' || loan.category === categoryFilter;
    const matchesStatus = statusFilter === 'all' || loan.status === statusFilter;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'approved': return 'default';
      case 'pending': return 'secondary';
      case 'rejected': return 'destructive';
      case 'disbursed': return 'outline';
      default: return 'default';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'livestock': return <Package className="h-4 w-4" />;
      case 'crop': return <Tractor className="h-4 w-4" />;
      case 'equipment': return <DollarSign className="h-4 w-4" />;
      default: return <DollarSign className="h-4 w-4" />;
    }
  };

  const handleLoanAction = async (loanId: string, action: 'approve' | 'reject') => {
    if (adminLevel === 'level3') {
      toast.error('Level 3 admins cannot approve or reject loans');
      return;
    }

    if (!token) {
      toast.error('Authentication token not found');
      return;
    }

    setLoadingActions(prev => ({ ...prev, [loanId]: true }));

    try {
      let response;
      if (action === 'approve') {
        response = await apiService.approveLoan(loanId, token);
        if (response?.success) {
          toast.success('Loan approved successfully');
        } else {
          throw new Error(response?.message || 'Failed to approve loan');
        }
      } else {
        response = await apiService.rejectLoan(loanId, 'Loan request rejected by admin', token);
        if (response?.success) {
          toast.success('Loan rejected successfully');
        } else {
          throw new Error(response?.message || 'Failed to reject loan');
        }
      }

      // Refetch loans after action to update the table
      await refetchLoans();

      // Close the sheet if it's open
      if (selectedLoan?.id === loanId) {
        setSelectedLoan(null);
      }
    } catch (error: any) {
      console.error(`Error ${action}ing loan:`, error);
      toast.error(error?.message || `Failed to ${action} loan. Please try again.`);
    } finally {
      setLoadingActions(prev => ({ ...prev, [loanId]: false }));
    }
  };

  // Calculate statistics from backend data or use backend stats
  const totalLoans = loanStats?.summary.totalLoans ?? loans.length;
  const pendingLoans = loanStats?.summary.loansUnderReview ?? loans.filter(l => l.status === 'pending').length;
  const approvedLoans = loanStats?.summary.approvedLoans ?? loans.filter(l => l.status === 'approved').length;
  const totalAmount = loanStats?.summary.totalAmountRequested ?? loans
    .filter(l => l.status === 'approved')
    .reduce((sum, l) => sum + (l.amount || 0), 0);

  // Show loading state
  if (statsLoading || loansLoading) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1>Loan Management</h1>
          <p className="text-muted-foreground">Loading loan data...</p>
        </div>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  // Show error state
  if (statsError || loansError) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1>Loan Management</h1>
          <p className="text-muted-foreground">Error loading loan data</p>
        </div>
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <p className="text-red-600 mb-4">
              {statsError || loansError || 'Failed to load loan data'}
            </p>
            <Button onClick={() => {
              refetchLoans();
            }}>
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
        <h1>Loan Management</h1>
        <p className="text-muted-foreground">Manage loan applications and track repayments</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className='cursor-pointer hover:shadow-md transition-shadow'>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 ">
            <CardTitle className="text-2xl">Total Applications</CardTitle>
            <Clock className="h-10 w-10 text-muted-foreground" />
          </CardHeader>
          <CardContent className='flex flex-col items-center'>
            <div className="text-3xl">{totalLoans}</div>
            <p className="text-xs text-muted-foreground">All time applications</p>
          </CardContent>
        </Card>

        <Card className='cursor-pointer hover:shadow-md transition-shadow'>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-3xl">Pending Review</CardTitle>
            <Clock className="h-10 w-10 text-muted-foreground" />
          </CardHeader>
          <CardContent className='flex flex-col items-center'>
            <div className="text-3xl">{pendingLoans}</div>
            <p className="text-xs text-muted-foreground">Awaiting approval</p>
          </CardContent>
        </Card>

        <Card className='cursor-pointer hover:shadow-md transition-shadow'>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-3xl">Approved Loans</CardTitle>
            <Check className="h-10 w-10 text-muted-foreground" />
          </CardHeader>
          <CardContent className='flex flex-col items-center'>
            <div className="text-3xl">{approvedLoans}</div>
            <p className="text-xs text-muted-foreground">Active loans</p>
          </CardContent>
        </Card>

        <Card className='cursor-pointer hover:shadow-md transition-shadow'>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-3xl">Total Amount</CardTitle>
            <DollarSign className="h-10 w-10 text-muted-foreground" />
          </CardHeader>
          <CardContent className='flex flex-col items-center'>
            <div className="text-3xl">₦{totalAmount.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Approved loans value</p>
          </CardContent>
        </Card>
      </div>

      {/* Loan Applications Table */}
      <Card className='shadow-md'>
        <CardHeader>
          <CardTitle>Loan Applications</CardTitle>
          <CardDescription>Review and manage farmer loan applications</CardDescription>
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
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="crop">Crop</SelectItem>
                <SelectItem value="livestock">Livestock</SelectItem>
                <SelectItem value="equipment">Equipment</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="disbursed">Disbursed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Application Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLoans.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <p className="text-muted-foreground">No loan applications found</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLoans.map((loan) => (
                    <TableRow key={loan.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{loan.firstName} {loan.middleName} {loan.lastName}</p>
                          <p className="text-sm text-muted-foreground">{loan.email}</p>
                          <p className="text-xs text-muted-foreground">{loan.id}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          {getCategoryIcon(loan.category)}
                          <span className="capitalize">{loan.category}</span>
                        </div>
                      </TableCell>
                      <TableCell>₦{loan.amount.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(loan.status)} className="capitalize">
                          {loan.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(loan.applicationDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Sheet>
                            <SheetTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedLoan(loan)}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                View
                              </Button>
                            </SheetTrigger>
                          </Sheet>

                          {loan.status === 'pending' && adminLevel !== 'level3' && (
                            <>
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => handleLoanAction(loan.id, 'approve')}
                                disabled={loadingActions[loan.id]}
                              >
                                {loadingActions[loan.id] ? (
                                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                ) : (
                                  <Check className="h-4 w-4 mr-1" />
                                )}
                                Approve
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleLoanAction(loan.id, 'reject')}
                                disabled={loadingActions[loan.id]}
                              >
                                {loadingActions[loan.id] ? (
                                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                ) : (
                                  <X className="h-4 w-4 mr-1" />
                                )}
                                Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Loan Details Sheet */}
      {selectedLoan && (
        <Sheet open={!!selectedLoan} onOpenChange={() => setSelectedLoan(null)}>
          <SheetContent className="w-full sm:max-w-2xl overflow-y-auto p-5">
            <div className='border border-neutral-300 rounded-2xl p-4'>
              <SheetHeader>
                <SheetTitle>Loan Application Details</SheetTitle>
                <SheetDescription>
                  Complete information for loan {selectedLoan.id}
                </SheetDescription>
              </SheetHeader>

              <div className="mt-6 space-y-6">
                {/* Applicant Information */}
                <div>
                  <h3 className="text-lg mb-3">Applicant Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-muted-foreground">Full Name</label>
                      <p>{selectedLoan.firstName} {selectedLoan.middleName} {selectedLoan.lastName}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Email</label>
                      <p>{selectedLoan.email}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Application ID</label>
                      <p>{selectedLoan.id}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Status</label>
                      <div className="mt-1">
                        <Badge variant={getStatusBadgeVariant(selectedLoan.status)} className="capitalize">
                          {selectedLoan.status}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Loan Details */}
                <div>
                  <h3 className="text-lg mb-3">Loan Details</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-muted-foreground">Category</label>
                      <p className="capitalize">{selectedLoan.category}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Amount Requested</label>
                      <p>₦{selectedLoan.amount.toLocaleString()}</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Application Date</label>
                      <p>{new Date(selectedLoan.applicationDate).toLocaleDateString()}</p>
                    </div>
                    {selectedLoan.approvalDate && (
                      <div>
                        <label className="text-sm text-muted-foreground">Approval Date</label>
                        <p>{new Date(selectedLoan.approvalDate).toLocaleDateString()}</p>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Farm Details */}
                <div>
                  <h3 className="text-lg mb-3">Farm Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-muted-foreground">Farm Size</label>
                      <p>{selectedLoan.farmDetails.farmSize} acres</p>
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground">Location</label>
                      <p>{selectedLoan.farmDetails.location}</p>
                    </div>
                    {selectedLoan.farmDetails.cropType && (
                      <div>
                        <label className="text-sm text-muted-foreground">Crop Type</label>
                        <p>{selectedLoan.farmDetails.cropType}</p>
                      </div>
                    )}
                    {selectedLoan.farmDetails.livestockType && (
                      <div>
                        <label className="text-sm text-muted-foreground">Livestock Type</label>
                        <p>{selectedLoan.farmDetails.livestockType}</p>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Documents */}
                <div>
                  <h3 className="text-lg mb-3">Documents</h3>
                  <div className="space-y-2">
                    {selectedLoan.documents.map((doc, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                        <div>
                          <p className="font-medium">{doc.name}</p>
                          <p className="text-sm text-muted-foreground">{doc.type}</p>
                        </div>
                        <Badge variant={doc.status === 'verified' ? 'default' : doc.status === 'pending' ? 'secondary' : 'destructive'}>
                          {doc.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Repayment Schedule */}
                {selectedLoan.status === 'approved' && (
                  <>
                    <Separator />
                    <div>
                      <h3 className="text-lg mb-3">Repayment Schedule</h3>
                      <div className="mb-4">
                        <div className="flex justify-between text-sm mb-2">
                          <span>Progress</span>
                          <span>₦{selectedLoan.repaymentSchedule.paidAmount.toLocaleString()} / ₦{selectedLoan.repaymentSchedule.totalAmount.toLocaleString()}</span>
                        </div>
                        <Progress
                          value={(selectedLoan.repaymentSchedule.paidAmount / selectedLoan.repaymentSchedule.totalAmount) * 100}
                          className="h-2"
                        />
                      </div>

                      <div className="space-y-2">
                        {selectedLoan.repaymentSchedule.installments.map((installment, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                            <div>
                              <p className="font-medium">Installment {index + 1}</p>
                              <p className="text-sm text-muted-foreground">Due: {new Date(installment.dueDate).toLocaleDateString()}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-medium">₦{installment.amount.toLocaleString()}</p>
                              <Badge variant={installment.status === 'paid' ? 'default' : installment.status === 'overdue' ? 'destructive' : 'secondary'}>
                                {installment.status}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Actions */}
                {selectedLoan.status === 'pending' && adminLevel !== 'level3' && (
                  <>
                    <Separator />
                    <div className="flex space-x-3">
                      <Button
                        className="flex-1"
                        onClick={() => handleLoanAction(selectedLoan.id, 'approve')}
                        disabled={loadingActions[selectedLoan.id]}
                      >
                        {loadingActions[selectedLoan.id] ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Check className="mr-2 h-4 w-4" />
                        )}
                        Approve Loan
                      </Button>
                      <Button
                        variant="destructive"
                        className="flex-1"
                        onClick={() => handleLoanAction(selectedLoan.id, 'reject')}
                        disabled={loadingActions[selectedLoan.id]}
                      >
                        {loadingActions[selectedLoan.id] ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <X className="mr-2 h-4 w-4" />
                        )}
                        Reject Loan
                      </Button>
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

export default Loans;