import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { Progress } from "../../ui/progress";
import { Skeleton } from "../../ui/skeleton";
import { Alert, AlertDescription } from "../../ui/alert";
import {
  CreditCard,
  Plus,
  Calculator,
  Clock,
  CheckCircle,
  AlertCircle,
  DollarSign,
  RefreshCw,
  Loader2,
  XCircle,
  Calendar,
  MapPin,
  TrendingUp,
  Building2
} from "lucide-react";
import { LoanApplicationForm } from "../forms/LoanApplicationForm";
import { useAuth } from "../../../context/AuthContext";
import { apiService, useApi } from "../../../lib/api";

interface Loan {
  id: string;
  serialNo?: string;
  requestedAmount: number;
  approvedAmount?: number;
  loanPurpose: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "ACTIVE" | "COMPLETED" | "OVERDUE" | "DISBURSED" | "IN_PROGRESS" | "APPROVED_PENDING_DISBURSEMENT";
  disbursedDate?: string;
  dueDate?: string;
  rejectionReason?: string;
  approvedDate?: string;
  rejectedDate?: string;
  repaidAmount?: number;
  monthlyPayment?: number;
  progressPercentage?: number;
  createdAt: string;
  durationMonths?: number;
  locationState?: string;
  locationLGA?: string;
  locationVillage?: string;
  farmName?: string;
  farmSize?: number;
  estimatedCost?: number;
  reason?: string;
  documentUrls?: string[];
  cropType?: string;
  estimatedYield?: number;
  livestockDetails?: any;
  repaymentSchedules?: any[];
  farmer?: {
    id: string;
    firstName: string;
    surName: string;
    email: string;
    phoneNumber?: string;
  };
}

// const mockLoans: Loan[] = [
//   {
//     id: "LOAN-001",
//     amount: "₦100,000",
//     purpose: "Seeds and Fertilizer",
//     status: "active",
//     disbursedDate: "2024-01-01",
//     dueDate: "2024-12-31",
//     repaidAmount: "₦35,000",
//     approvedAmount: "₦105,000",
//     monthlyPayment: "₦8,750",
//     progressPercentage: 33
//   },
//   {
//     id: "LOAN-002",
//     amount: "₦50,000",
//     purpose: "Farm Equipment",
//     status: "completed",
//     disbursedDate: "2023-06-01",
//     dueDate: "2023-12-31",
//     repaidAmount: "₦52,500",
//     approvedAmount: "₦52,500",
//     monthlyPayment: "₦8,750",
//     progressPercentage: 100
//   },
//   {
//     id: "LOAN-003",
//     amount: "₦75,000",
//     purpose: "Livestock Purchase",
//     status: "pending",
//     dueDate: "2024-12-31",
//     repaidAmount: "₦0",
//     approvedAmount: "₦78,750",
//     monthlyPayment: "₦6,563",
//     progressPercentage: 0
//   }
// ];

export function Loans() {
  const { token, loading: authLoading } = useAuth();

  // Fetch user loans from the backend
  const {
    data: loansResponse,
    loading: loansLoading,
    error: loansError,
    refetch: refetchLoans
  } = useApi(
    () => apiService.getUserLoans(token!),
    [token] // Re-fetch when token changes
  );

  const [showLoanForm, setShowLoanForm] = useState(false);
  const [selectedLoanForPayment, setSelectedLoanForPayment] = useState<Loan | null>(null);
  const [repaymentSchedule, setRepaymentSchedule] = useState<any[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  // Extract loans from response. While the API is loading, treat loans as an empty array
  // to prevent other logic from accessing undefined values.
  const loans: Loan[] = loansLoading ? [] : (loansResponse?.loans ?? loansResponse?.loanRequests ?? []);

  const activeLoans = loans.filter(loan => {
    const status = loan.status?.toUpperCase() || '';
    return status === "ACTIVE" || status === "DISBURSED" || status === "IN_PROGRESS";
  });
  const pendingLoans = loans.filter(loan => {
    const status = loan.status?.toUpperCase() || '';
    return status === "PENDING" || status === "APPROVED" || status === "APPROVED_PENDING_DISBURSEMENT";
  });
  const rejectedLoans = loans.filter(loan => {
    const status = loan.status?.toUpperCase() || '';
    return status === "REJECTED";
  });
  const completedLoans = loans.filter(loan => {
    const status = loan.status?.toUpperCase() || '';
    return status === "COMPLETED";
  });

  // Check if user has an active loan
  const hasActiveLoan = activeLoans.length > 0;

  // Loading state
  if (authLoading || loansLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-4" />
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-6 w-16" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="flex justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-6 w-16" />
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
                  <Skeleton className="h-4 w-full" />
                </div>
              </CardContent>
            </Card>

          ))}
        </div>
      </div>
    );
  }

  const getStatusIcon = (status: string) => {
    const normalizedStatus = status.toLowerCase();
    switch (normalizedStatus) {
      case "active":
        return <Clock className="w-4 h-4 text-blue-600" />;
      case "pending":
        return <AlertCircle className="w-4 h-4 text-yellow-600" />;
      case "approved":
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case "completed":
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case "rejected":
        return <AlertCircle className="w-4 h-4 text-red-600" />;
      case "overdue":
        return <AlertCircle className="w-4 h-4 text-red-600" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    const normalizedStatus = status.toLowerCase();
    switch (normalizedStatus) {
      case "active":
        return "default";
      case "pending":
        return "secondary";
      case "approved":
        return "default";
      case "completed":
        return "default";
      case "rejected":
        return "destructive";
      case "overdue":
        return "destructive";
      default:
        return "outline";
    }
  };

  const totalBorrowed = loans
    .filter(loan => {
      const status = loan.status?.toUpperCase() || '';
      return !['PENDING', 'REJECTED'].includes(status);
    })
    .reduce((sum, loan) => {
      const amount = typeof loan.approvedAmount === 'string' ?
        parseFloat(loan.approvedAmount) :
        (loan.approvedAmount || loan.requestedAmount || 0);
      return sum + amount;
    }, 0);

  const totalOutstanding = activeLoans
    .reduce((sum, loan) => {
      const total = typeof loan.approvedAmount === 'string' ?
        parseFloat(loan.approvedAmount) :
        (loan.approvedAmount || loan.requestedAmount || 0);
      const repaid = typeof loan.repaidAmount === 'string' ?
        parseFloat(loan.repaidAmount) :
        (loan.repaidAmount || 0);
      return sum + Math.max(0, total - repaid);
    }, 0);

  const totalLoans = loans.length;

  return (
    <div className="p-6 space-y-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Loans</h2>
          <p className="text-muted-foreground text-base mt-2">Manage your agricultural loans and applications</p>
        </div>
        <Button
          onClick={() => setShowLoanForm(true)}
          disabled={hasActiveLoan}
          title={hasActiveLoan ? "You have an active loan. Please complete it before applying for a new one." : ""}
          className="h-11 px-6"
        >
          <Plus className="w-4 h-4 mr-2" />
          Apply for Loan
        </Button>
      </div>

      {/* Error Alert */}
      {loansError && (
        <Alert variant="destructive" className="border-2">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>Failed to load loans: {loansError}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetchLoans()}
              className="ml-4"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Loan Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-950/30 dark:to-blue-900/20 border-blue-200/50 dark:border-blue-800/50 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-blue-600/10 dark:bg-blue-400/10">
                <CreditCard className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <p className="text-sm font-medium text-blue-700 dark:text-blue-300 uppercase tracking-wide mb-1">Total Loans</p>
            <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">{totalLoans}</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100/50 dark:from-green-950/30 dark:to-green-900/20 border-green-200/50 dark:border-green-800/50 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-green-600/10 dark:bg-green-400/10">
                <DollarSign className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <p className="text-sm font-medium text-green-700 dark:text-green-300 uppercase tracking-wide mb-1">Total Borrowed</p>
            <p className="text-3xl font-bold text-green-900 dark:text-green-100">₦{totalBorrowed.toLocaleString()}</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-50 to-orange-100/50 dark:from-orange-950/30 dark:to-orange-900/20 border-orange-200/50 dark:border-orange-800/50 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-orange-600/10 dark:bg-orange-400/10">
                <AlertCircle className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
            <p className="text-sm font-medium text-orange-700 dark:text-orange-300 uppercase tracking-wide mb-1">Outstanding</p>
            <p className="text-3xl font-bold text-orange-900 dark:text-orange-100">₦{totalOutstanding.toLocaleString()}</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100/50 dark:from-purple-950/30 dark:to-purple-900/20 border-purple-200/50 dark:border-purple-800/50 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-purple-600/10 dark:bg-purple-400/10">
                <Clock className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
            <p className="text-sm font-medium text-purple-700 dark:text-purple-300 uppercase tracking-wide mb-1">Active Loans</p>
            <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">{activeLoans.length}</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-950/30 dark:to-emerald-900/20 border-emerald-200/50 dark:border-emerald-800/50 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-emerald-600/10 dark:bg-emerald-400/10">
                <CheckCircle className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300 uppercase tracking-wide mb-1">Completed</p>
            <p className="text-3xl font-bold text-emerald-900 dark:text-emerald-100">{completedLoans.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Active Loans */}
      {activeLoans.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30">
              <Clock className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <h3 className="text-2xl font-bold">Active Loans</h3>
          </div>
          <div className="grid grid-cols-1 gap-6">
            {activeLoans.map((loan) => {
              const approvedAmount = typeof loan.approvedAmount === 'number' ? loan.approvedAmount :
                typeof loan.approvedAmount === 'string' ? parseFloat(loan.approvedAmount) :
                  loan.requestedAmount || 0;
              const repaidAmount = typeof loan.repaidAmount === 'number' ? loan.repaidAmount :
                typeof loan.repaidAmount === 'string' ? parseFloat(loan.repaidAmount) : 0;
              const remainingAmount = Math.max(0, approvedAmount - repaidAmount);
              const monthlyPayment = typeof loan.monthlyPayment === 'number' ? loan.monthlyPayment :
                typeof loan.monthlyPayment === 'string' ? parseFloat(loan.monthlyPayment) : 0;
              const progress = loan.progressPercentage || (repaidAmount / approvedAmount) * 100;

              return (
                <Card key={loan.id} className="border-2 shadow-lg hover:shadow-xl transition-shadow">
                  <CardHeader className="bg-gradient-to-r from-purple-50 to-purple-100/50 dark:from-purple-950/30 dark:to-purple-900/20 border-b pb-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <CardTitle className="text-xl font-bold">{loan.serialNo || loan.id}</CardTitle>
                          <Badge variant={getStatusColor(loan.status) as any} className="text-sm px-3 py-1">
                            <div className="flex items-center gap-1.5">
                              {getStatusIcon(loan.status)}
                              <span className="capitalize">{loan.status.replace(/_/g, ' ')}</span>
                            </div>
                          </Badge>
                        </div>
                        <CardDescription className="text-base font-medium mt-1">{loan.loanPurpose}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-6 space-y-6">
                    {/* Main Loan Amount */}
                    <div className="bg-gradient-to-br from-primary/5 to-primary/10 dark:from-primary/10 dark:to-primary/5 rounded-xl p-6 border border-primary/20">
                      <p className="text-sm font-medium text-muted-foreground mb-2">Approved Loan Amount</p>
                      <p className="text-4xl font-bold text-primary">₦{approvedAmount.toLocaleString()}</p>
                    </div>

                    {/* Key Information Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="bg-muted/50 rounded-lg p-4 border border-border">
                        <div className="flex items-center gap-2 mb-2">
                          <DollarSign className="w-4 h-4 text-muted-foreground" />
                          <p className="text-sm font-medium text-muted-foreground">Monthly Payment</p>
                        </div>
                        <p className="text-xl font-bold text-foreground">
                          ₦{monthlyPayment > 0 ? monthlyPayment.toLocaleString() : 'N/A'}
                        </p>
                      </div>

                      <div className="bg-muted/50 rounded-lg p-4 border border-border">
                        <div className="flex items-center gap-2 mb-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <p className="text-sm font-medium text-muted-foreground">Due Date</p>
                        </div>
                        <p className="text-xl font-bold text-foreground">
                          {loan.dueDate ? new Date(loan.dueDate).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          }) : 'N/A'}
                        </p>
                      </div>

                      <div className="bg-muted/50 rounded-lg p-4 border border-border">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <p className="text-sm font-medium text-muted-foreground">Duration</p>
                        </div>
                        <p className="text-xl font-bold text-foreground">
                          {loan.durationMonths ? `${loan.durationMonths} months` : 'N/A'}
                        </p>
                      </div>

                      {loan.disbursedDate && (
                        <div className="bg-muted/50 rounded-lg p-4 border border-border">
                          <div className="flex items-center gap-2 mb-2">
                            <TrendingUp className="w-4 h-4 text-muted-foreground" />
                            <p className="text-sm font-medium text-muted-foreground">Disbursed Date</p>
                          </div>
                          <p className="text-xl font-bold text-foreground">
                            {new Date(loan.disbursedDate).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </p>
                        </div>
                      )}

                      {loan.approvedDate && (
                        <div className="bg-muted/50 rounded-lg p-4 border border-border">
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle className="w-4 h-4 text-muted-foreground" />
                            <p className="text-sm font-medium text-muted-foreground">Approved Date</p>
                          </div>
                          <p className="text-xl font-bold text-foreground">
                            {new Date(loan.approvedDate).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </p>
                        </div>
                      )}

                      {loan.farmName && (
                        <div className="bg-muted/50 rounded-lg p-4 border border-border">
                          <div className="flex items-center gap-2 mb-2">
                            <Building2 className="w-4 h-4 text-muted-foreground" />
                            <p className="text-sm font-medium text-muted-foreground">Farm Name</p>
                          </div>
                          <p className="text-lg font-semibold text-foreground">{loan.farmName}</p>
                        </div>
                      )}
                    </div>

                    {/* Location Information */}
                    {(loan.locationState || loan.locationLGA || loan.locationVillage) && (
                      <div className="bg-muted/30 rounded-lg p-4 border border-border">
                        <div className="flex items-center gap-2 mb-3">
                          <MapPin className="w-5 h-5 text-primary" />
                          <p className="font-semibold text-foreground">Location</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {loan.locationVillage && (
                            <Badge variant="outline" className="text-sm">{loan.locationVillage}</Badge>
                          )}
                          {loan.locationLGA && (
                            <Badge variant="outline" className="text-sm">{loan.locationLGA}</Badge>
                          )}
                          {loan.locationState && (
                            <Badge variant="outline" className="text-sm">{loan.locationState}</Badge>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Repayment Progress */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-semibold text-foreground">Repayment Progress</span>
                        <span className="text-lg font-bold text-primary">{progress.toFixed(1)}%</span>
                      </div>
                      <Progress value={progress} className="h-3" />
                      <div className="grid grid-cols-3 gap-4 pt-2">
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Paid</p>
                          <p className="text-lg font-bold text-green-600 dark:text-green-400">
                            ₦{repaidAmount.toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Remaining</p>
                          <p className="text-lg font-bold text-orange-600 dark:text-orange-400">
                            ₦{remainingAmount.toLocaleString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Total</p>
                          <p className="text-lg font-bold text-foreground">
                            ₦{approvedAmount.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Additional Information */}
                    {(loan.farmSize || loan.cropType || loan.reason) && (
                      <div className="bg-muted/30 rounded-lg p-4 border border-border space-y-3">
                        <p className="font-semibold text-foreground mb-3">Additional Details</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {loan.farmSize && (
                            <div>
                              <p className="text-sm text-muted-foreground mb-1">Farm Size</p>
                              <p className="font-medium text-foreground">{loan.farmSize} hectares</p>
                            </div>
                          )}
                          {loan.cropType && (
                            <div>
                              <p className="text-sm text-muted-foreground mb-1">Crop Type</p>
                              <Badge variant="outline">{loan.cropType}</Badge>
                            </div>
                          )}
                          {loan.reason && (
                            <div className="md:col-span-2">
                              <p className="text-sm text-muted-foreground mb-1">Purpose</p>
                              <p className="text-sm text-foreground">{loan.reason}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
                      <Button
                        className="flex-1 h-11"
                        onClick={async () => {
                          setSelectedLoanForPayment(loan);
                          setLoadingSchedule(true);
                          try {
                            const schedule = await apiService.getRepaymentSchedule(loan.id, token!);
                            setRepaymentSchedule(schedule.schedules || []);
                          } catch (err) {
                            console.error('Failed to load repayment schedule:', err);
                          } finally {
                            setLoadingSchedule(false);
                          }
                        }}
                      >
                        <DollarSign className="w-4 h-4 mr-2" />
                        Make Payment
                      </Button>
                      <Button variant="outline" className="flex-1 h-11">
                        <Calculator className="w-4 h-4 mr-2" />
                        Payment Calculator
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Rejected Loans */}
      {rejectedLoans.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-red-100 dark:bg-red-900/30">
              <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <h3 className="text-2xl font-bold">Rejected Loans</h3>
          </div>
          <div className="grid grid-cols-1 gap-6">
            {rejectedLoans.map((loan) => {
              const requestedAmount = typeof loan.requestedAmount === 'number' ? loan.requestedAmount :
                typeof loan.requestedAmount === 'string' ? parseFloat(loan.requestedAmount) : 0;

              return (
                <Card key={loan.id} className="border-2 border-red-200 dark:border-red-800 shadow-lg">
                  <CardHeader className="bg-gradient-to-r from-red-50 to-red-100/50 dark:from-red-950/30 dark:to-red-900/20 border-b border-red-200 dark:border-red-800 pb-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <CardTitle className="text-xl font-bold">{loan.serialNo || loan.id}</CardTitle>
                          <Badge variant="destructive" className="text-sm px-3 py-1">
                            <div className="flex items-center gap-1.5">
                              <XCircle className="w-4 h-4" />
                              <span>Rejected</span>
                            </div>
                          </Badge>
                        </div>
                        <CardDescription className="text-base font-medium mt-1">{loan.loanPurpose}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-6 space-y-6">
                    <div className="bg-gradient-to-br from-red-50 to-red-100/50 dark:from-red-950/20 dark:to-red-900/10 rounded-xl p-6 border border-red-200 dark:border-red-800">
                      <div className="flex items-start gap-4">
                        <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-red-500/20 flex-shrink-0">
                          <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-red-900 dark:text-red-100 mb-2 text-lg">
                            Rejection Reason
                          </h4>
                          <p className="text-sm text-red-700 dark:text-red-300 leading-relaxed">
                            {loan.rejectionReason || 'No reason provided'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="bg-muted/50 rounded-lg p-4 border border-border">
                        <div className="flex items-center gap-2 mb-2">
                          <DollarSign className="w-4 h-4 text-muted-foreground" />
                          <p className="text-sm font-medium text-muted-foreground">Requested Amount</p>
                        </div>
                        <p className="text-xl font-bold text-foreground">
                          ₦{requestedAmount.toLocaleString()}
                        </p>
                      </div>

                      <div className="bg-muted/50 rounded-lg p-4 border border-border">
                        <div className="flex items-center gap-2 mb-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <p className="text-sm font-medium text-muted-foreground">Application Date</p>
                        </div>
                        <p className="text-xl font-bold text-foreground">
                          {loan.createdAt ? new Date(loan.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          }) : 'N/A'}
                        </p>
                      </div>

                      {loan.rejectedDate && (
                        <div className="bg-muted/50 rounded-lg p-4 border border-border">
                          <div className="flex items-center gap-2 mb-2">
                            <XCircle className="w-4 h-4 text-muted-foreground" />
                            <p className="text-sm font-medium text-muted-foreground">Rejected Date</p>
                          </div>
                          <p className="text-xl font-bold text-foreground">
                            {new Date(loan.rejectedDate).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Additional Information */}
                    {(loan.farmName || loan.locationState || loan.reason) && (
                      <div className="bg-muted/30 rounded-lg p-4 border border-border space-y-3">
                        <p className="font-semibold text-foreground mb-3">Loan Details</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {loan.farmName && (
                            <div>
                              <p className="text-sm text-muted-foreground mb-1">Farm Name</p>
                              <p className="font-medium text-foreground">{loan.farmName}</p>
                            </div>
                          )}
                          {(loan.locationState || loan.locationLGA || loan.locationVillage) && (
                            <div>
                              <p className="text-sm text-muted-foreground mb-1">Location</p>
                              <p className="font-medium text-foreground">
                                {[loan.locationVillage, loan.locationLGA, loan.locationState].filter(Boolean).join(', ') || 'N/A'}
                              </p>
                            </div>
                          )}
                          {loan.reason && (
                            <div className="md:col-span-2">
                              <p className="text-sm text-muted-foreground mb-1">Purpose</p>
                              <p className="text-sm text-foreground">{loan.reason}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Pending Applications */}
      {pendingLoans.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-yellow-100 dark:bg-yellow-900/30">
              <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            </div>
            <h3 className="text-2xl font-bold">Pending Applications</h3>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {pendingLoans.map((loan) => {
              const requestedAmount = typeof loan.requestedAmount === 'number' ? loan.requestedAmount :
                typeof loan.requestedAmount === 'string' ? parseFloat(loan.requestedAmount) : 0;

              return (
                <Card key={loan.id} className="border-2 border-yellow-200 dark:border-yellow-800 shadow-lg hover:shadow-xl transition-shadow">
                  <CardHeader className="bg-gradient-to-r from-yellow-50 to-yellow-100/50 dark:from-yellow-950/30 dark:to-yellow-900/20 border-b border-yellow-200 dark:border-yellow-800 pb-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <CardTitle className="text-xl font-bold">{loan.serialNo || loan.id}</CardTitle>
                          <Badge variant="secondary" className="text-sm px-3 py-1">
                            <div className="flex items-center gap-1.5">
                              <AlertCircle className="w-4 h-4 text-yellow-600" />
                              <span>Pending Review</span>
                            </div>
                          </Badge>
                        </div>
                        <CardDescription className="text-base font-medium mt-1">{loan.loanPurpose}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-6 space-y-4">
                    <div className="bg-gradient-to-br from-yellow-50 to-yellow-100/50 dark:from-yellow-950/20 dark:to-yellow-900/10 rounded-xl p-6 border border-yellow-200 dark:border-yellow-800">
                      <p className="text-sm font-medium text-yellow-700 dark:text-yellow-300 mb-2">Requested Amount</p>
                      <p className="text-3xl font-bold text-yellow-900 dark:text-yellow-100">
                        ₦{requestedAmount.toLocaleString()}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-muted/50 rounded-lg p-4 border border-border">
                        <p className="text-sm text-muted-foreground mb-1">Application Date</p>
                        <p className="font-semibold text-foreground">
                          {loan.createdAt ? new Date(loan.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          }) : 'N/A'}
                        </p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-4 border border-border">
                        <p className="text-sm text-muted-foreground mb-1">Processing Time</p>
                        <p className="font-semibold text-foreground">3-5 business days</p>
                      </div>
                    </div>

                    {loan.approvedDate && (
                      <div className="bg-muted/50 rounded-lg p-4 border border-border">
                        <p className="text-sm text-muted-foreground mb-1">Approved Date</p>
                        <p className="font-semibold text-foreground">
                          {new Date(loan.approvedDate).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">Awaiting disbursement</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* No loans state — only show when loans have finished loading */}
      {!loansLoading && loans.length === 0 && (
        <div className="text-center py-16 px-4">
          <div className="flex items-center justify-center w-20 h-20 rounded-full bg-muted mx-auto mb-6">
            <CreditCard className="w-10 h-10 text-muted-foreground" />
          </div>
          <h3 className="text-2xl font-bold mb-3">No Loans Found</h3>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto text-base">
            Apply for your first agricultural loan to grow your farming business and expand your operations.
          </p>
          <Button onClick={() => setShowLoanForm(true)} size="lg" className="h-11 px-8">
            <Plus className="w-5 h-5 mr-2" />
            Apply for Loan
          </Button>
        </div>
      )}

      {/* Loan Application Form Modal */}
      {showLoanForm && (
        <LoanApplicationForm
          onClose={() => setShowLoanForm(false)}
        />
      )}

      {/* Loan Payment Modal */}
      {selectedLoanForPayment && (
        <LoanPaymentModal
          loan={selectedLoanForPayment}
          repaymentSchedule={repaymentSchedule}
          loadingSchedule={loadingSchedule}
          onClose={() => {
            setSelectedLoanForPayment(null);
            setRepaymentSchedule([]);
          }}
          onPaymentSuccess={() => {
            refetchLoans();
            setSelectedLoanForPayment(null);
            setRepaymentSchedule([]);
          }}
          token={token!}
        />
      )}
    </div>
  );
}

// Loan Payment Modal Component
interface LoanPaymentModalProps {
  loan: Loan;
  repaymentSchedule: any[];
  loadingSchedule: boolean;
  onClose: () => void;
  onPaymentSuccess: () => void;
  token: string;
}

function LoanPaymentModal({ loan, repaymentSchedule, loadingSchedule, onClose, onPaymentSuccess, token }: LoanPaymentModalProps) {
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nextPayment, setNextPayment] = useState<any | null>(null);

  useEffect(() => {
    // Find the next unpaid installment
    const unpaid = repaymentSchedule.find((schedule: any) => !schedule.paid && new Date(schedule.dueDate) >= new Date());
    setNextPayment(unpaid || repaymentSchedule.find((schedule: any) => !schedule.paid));
  }, [repaymentSchedule]);

  const handlePayInstallment = async () => {
    if (!nextPayment) return;

    setIsPaying(true);
    setError(null);

    try {
      await apiService.payLoanInstallment(nextPayment.id, token);
      onPaymentSuccess();
    } catch (err: any) {
      setError(err.message || 'Failed to process payment. Please try again.');
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Make Loan Payment</CardTitle>
              <CardDescription>Loan ID: {loan.id}</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {loadingSchedule ? (
            <div className="text-center py-8">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
              <p className="mt-2 text-muted-foreground">Loading repayment schedule...</p>
            </div>
          ) : nextPayment ? (
            <>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Next Payment Due</p>
                <div className="grid grid-cols-2 gap-4 p-4 border rounded-lg">
                  <div>
                    <p className="text-sm text-muted-foreground">Amount Due</p>
                    <p className="text-2xl font-bold text-primary">
                      ₦{nextPayment.amountDue?.toLocaleString() || nextPayment.amount?.toLocaleString() || '0'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Due Date</p>
                    <p className="text-lg font-medium">
                      {new Date(nextPayment.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={handlePayInstallment}
                  disabled={isPaying}
                  className="flex-1"
                >
                  {isPaying ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <DollarSign className="w-4 h-4 mr-2" />
                      Pay ₦{nextPayment.amountDue?.toLocaleString() || nextPayment.amount?.toLocaleString() || '0'}
                    </>
                  )}
                </Button>
                <Button variant="outline" onClick={onClose}>
                  Cancel
                </Button>
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <CheckCircle className="w-12 h-12 mx-auto text-green-600 mb-4" />
              <p className="text-lg font-semibold mb-2">All Payments Complete</p>
              <p className="text-muted-foreground">You have no pending payments for this loan.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}