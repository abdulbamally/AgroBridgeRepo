import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../ui/table';
import { Button } from '../../../ui/button';
import { Input } from '../../../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../ui/select';
import { Badge } from '../../../ui/badge';
import { Separator } from '../../../ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../ui/tabs';
import { AlertTriangle, DollarSign, TrendingUp, Calendar, Check, X, Loader2, Search, Clock } from 'lucide-react';
import { AdminLevel } from '../../adminLevel';
import { Transaction } from '@/lib/types';
import { Label } from '../../../ui/label';
import { Checkbox } from '../../../ui/checkbox';

// Local interface matching backend response
interface PendingActionItem {
  id: string;
  type: 'Loan' | 'Procurement' | string;
  amount: number;
  description: string;
  requestedBy: string;
  requestDate: string;
  priority: 'high' | 'medium' | 'low';
}
import { useAuth } from '@/context/AuthContext';
import { apiService } from '@/lib/api';
import { toast } from 'sonner';


interface Account {
  id: string;
  accountNumber: string;
  accountType: string;
  balance: number;
  updatedAt?: string;
  createdAt?: string;
  description?: string;
  status?: string;
}

interface FinanceStats {
  totalBalance: number;
  pendingActions: number;
  pendingTransactions: number;
  todaysTransactions: number;
}



interface FinanceManagementProps {
  adminLevel: AdminLevel;
}

interface ApprovedLoan {
  id: string;
  farmerId: string;
  farmerName: string;
  farmerEmail: string;
  requestedAmount: number;
  approvedAmount: number;
  loanPurpose: string;
  status: string;
  createdAt: string;
  approvedDate?: string;
}

interface IndividualDisbursementFormProps {
  accounts: Account[];
  token: string | null;
  onSuccess?: () => void;
}

interface BatchDisbursementFormProps {
  accounts: Account[];
  token: string | null;
  onSuccess?: () => void;
}

// Individual Disbursement Form Component
function IndividualDisbursementForm({ accounts, token, onSuccess }: IndividualDisbursementFormProps) {
  const [loanId, setLoanId] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [overrideAmount, setOverrideAmount] = useState('');
  const [selectedLoan, setSelectedLoan] = useState<ApprovedLoan | null>(null);
  const [approvedLoans, setApprovedLoans] = useState<ApprovedLoan[]>([]);
  const [processing, setProcessing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (token) {
      fetchApprovedLoans();
    }
  }, [token]);

  const fetchApprovedLoans = async () => {
    if (!token) return;
    try {
      const response = await apiService.getApprovedLoansPendingDisbursement(token);
      const loansData = response?.data || response;
      setApprovedLoans(Array.isArray(loansData) ? loansData : []);
    } catch (error: any) {
      console.error('Error fetching approved loans:', error);
      toast.error('Failed to load approved loans');
    }
  };

  const handleSearchLoan = () => {
    const foundLoan = approvedLoans.find(
      (loan) =>
        loan.id.toLowerCase() === loanId.toLowerCase() ||
        loan.farmerId.toLowerCase() === loanId.toLowerCase() ||
        loan.farmerEmail.toLowerCase() === loanId.toLowerCase()
    );
    if (foundLoan) {
      setSelectedLoan(foundLoan);
      setOverrideAmount('');
    } else {
      toast.error('Loan not found');
      setSelectedLoan(null);
    }
  };

  const handleDisburse = async () => {
    if (!token || !selectedLoan || !selectedAccountId) {
      toast.error('Please fill in all required fields');
      return;
    }

    const account = accounts.find((acc) => acc.id === selectedAccountId);
    if (!account) {
      toast.error('Selected account not found');
      return;
    }

    const disbursementAmount = overrideAmount ? parseFloat(overrideAmount) : selectedLoan.approvedAmount;
    if (isNaN(disbursementAmount) || disbursementAmount <= 0) {
      toast.error('Invalid disbursement amount');
      return;
    }

    if (account.balance < disbursementAmount) {
      toast.error(`Insufficient balance in ${account.accountType} account`);
      return;
    }

    try {
      setProcessing(true);
      await apiService.disburseLoan(selectedLoan.id, selectedAccountId, disbursementAmount, token);
      toast.success('Loan disbursed successfully!');
      setLoanId('');
      setSelectedLoan(null);
      setOverrideAmount('');
      setSelectedAccountId('');
      onSuccess?.();
    } catch (error: any) {
      console.error('Error disbursing loan:', error);
      toast.error(`Failed to disburse loan: ${error.message || 'An unexpected error occurred'}`);
    } finally {
      setProcessing(false);
    }
  };

  const filteredLoans = approvedLoans.filter(
    (loan) =>
      loan.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      loan.farmerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      loan.farmerEmail.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="loan-search">Search Loan ID, Farmer ID, or Email</Label>
        <div className="flex gap-2 mt-1">
          <Input
            id="loan-search"
            placeholder="Enter loan ID, farmer ID, or email"
            value={loanId}
            onChange={(e) => {
              setLoanId(e.target.value);
              setSearchTerm(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleSearchLoan();
              }
            }}
          />
          <Button onClick={handleSearchLoan} size="icon">
            <Search className="h-4 w-4" />
          </Button>
        </div>
        {searchTerm && filteredLoans.length > 0 && (
          <div className="mt-2 border rounded-md max-h-40 overflow-y-auto">
            {filteredLoans.slice(0, 5).map((loan) => (
              <div
                key={loan.id}
                className="p-2 hover:bg-muted cursor-pointer"
                onClick={() => {
                  setLoanId(loan.id);
                  setSelectedLoan(loan);
                  setSearchTerm('');
                }}
              >
                <div className="text-sm font-medium">{loan.farmerName}</div>
                <div className="text-xs text-muted-foreground">
                  Loan ID: {loan.id.substring(0, 8)}... | Amount: N{loan.approvedAmount.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedLoan && (
        <div className="p-3 bg-muted rounded-md space-y-2">
          <div className="text-sm">
            <span className="font-medium">Farmer:</span> {selectedLoan.farmerName}
          </div>
          <div className="text-sm">
            <span className="font-medium">Approved Amount:</span> N{selectedLoan.approvedAmount.toLocaleString()}
          </div>
          <div className="text-sm">
            <span className="font-medium">Purpose:</span> {selectedLoan.loanPurpose}
          </div>
        </div>
      )}

      <div>
        <Label htmlFor="account-select">Source Account *</Label>
        <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
          <SelectTrigger id="account-select">
            <SelectValue placeholder="Select system account" />
          </SelectTrigger>
          <SelectContent>
            {accounts
              .filter((acc) => acc.accountType !== 'USER')
              .map((account) => (
                <SelectItem key={account.id} value={account.id}>
                  {account.accountType} - Balance: N{account.balance.toLocaleString()}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="override-amount">Override Amount (Optional)</Label>
        <Input
          id="override-amount"
          type="number"
          placeholder={`Default: N${selectedLoan?.approvedAmount.toLocaleString() || '0'}`}
          value={overrideAmount}
          onChange={(e) => setOverrideAmount(e.target.value)}
        />
        <p className="text-xs text-muted-foreground mt-1">
          Leave empty to use approved amount: N{selectedLoan?.approvedAmount.toLocaleString() || '0'}
        </p>
      </div>

      <Button
        className="w-full"
        onClick={handleDisburse}
        disabled={!selectedLoan || !selectedAccountId || processing}
      >
        {processing ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Processing...
          </>
        ) : (
          'Process Disbursement'
        )}
      </Button>
    </div>
  );
}

// Batch Disbursement Form Component
function BatchDisbursementForm({ accounts, token, onSuccess }: BatchDisbursementFormProps) {
  const [batchName, setBatchName] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [selectedLoanIds, setSelectedLoanIds] = useState<string[]>([]);
  const [approvedLoans, setApprovedLoans] = useState<ApprovedLoan[]>([]);
  const [loadingLoans, setLoadingLoans] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [scheduleForLater, setScheduleForLater] = useState(false);
  const [scheduledDate, setScheduledDate] = useState('');

  useEffect(() => {
    if (token) {
      fetchApprovedLoans();
    }
  }, [token]);

  const fetchApprovedLoans = async () => {
    if (!token) return;
    try {
      setLoadingLoans(true);
      const response = await apiService.getApprovedLoansPendingDisbursement(token);
      const loansData = response?.data || response;
      setApprovedLoans(Array.isArray(loansData) ? loansData : []);
    } catch (error: any) {
      console.error('Error fetching approved loans:', error);
      toast.error('Failed to load approved loans');
    } finally {
      setLoadingLoans(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedLoanIds.length === approvedLoans.length) {
      setSelectedLoanIds([]);
    } else {
      setSelectedLoanIds(approvedLoans.map((loan) => loan.id));
    }
  };

  const handleToggleLoan = (loanId: string) => {
    setSelectedLoanIds((prev) =>
      prev.includes(loanId) ? prev.filter((id) => id !== loanId) : [...prev, loanId]
    );
  };

  const handleBatchDisburse = async () => {
    if (!token || !batchName || !selectedAccountId || selectedLoanIds.length === 0) {
      toast.error('Please fill in all required fields and select at least one loan');
      return;
    }

    const account = accounts.find((acc) => acc.id === selectedAccountId);
    if (!account) {
      toast.error('Selected account not found');
      return;
    }

    const totalAmount = selectedLoanIds.reduce((sum, loanId) => {
      const loan = approvedLoans.find((l) => l.id === loanId);
      return sum + (loan?.approvedAmount || 0);
    }, 0);

    if (account.balance < totalAmount) {
      toast.error(`Insufficient balance in ${account.accountType} account. Required: N${totalAmount.toLocaleString()}`);
      return;
    }

    try {
      setProcessing(true);
      await apiService.batchDisburseLoans(
        batchName,
        selectedAccountId,
        selectedLoanIds,
        scheduleForLater ? scheduledDate : undefined,
        token
      );

      if (scheduleForLater) {
        toast.success(`Batch "${batchName}" scheduled successfully!`);
      } else {
        toast.success(`Batch "${batchName}" processed successfully! ${selectedLoanIds.length} loans disbursed.`);
      }

      setBatchName('');
      setSelectedAccountId('');
      setSelectedLoanIds([]);
      setScheduleForLater(false);
      setScheduledDate('');
      onSuccess?.();
    } catch (error: any) {
      console.error('Error processing batch disbursement:', error);
      toast.error(`Failed to process batch: ${error.message || 'An unexpected error occurred'}`);
    } finally {
      setProcessing(false);
    }
  };

  const totalBatchAmount = selectedLoanIds.reduce((sum, loanId) => {
    const loan = approvedLoans.find((l) => l.id === loanId);
    return sum + (loan?.approvedAmount || 0);
  }, 0);

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="batch-name">Batch Name *</Label>
        <Input
          id="batch-name"
          placeholder="e.g., Weekly Disbursement - March 2024"
          value={batchName}
          onChange={(e) => setBatchName(e.target.value)}
        />
      </div>

      <div>
        <Label htmlFor="batch-account">Source Account *</Label>
        <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
          <SelectTrigger id="batch-account">
            <SelectValue placeholder="Select system account" />
          </SelectTrigger>
          <SelectContent>
            {accounts
              .filter((acc) => acc.accountType !== 'USER')
              .map((account) => (
                <SelectItem key={account.id} value={account.id}>
                  {account.accountType} - Balance: N{account.balance.toLocaleString()}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <Label>Select Loans ({selectedLoanIds.length} selected)</Label>
          <Button variant="outline" size="sm" onClick={handleSelectAll}>
            {selectedLoanIds.length === approvedLoans.length ? 'Deselect All' : 'Select All'}
          </Button>
        </div>
        {loadingLoans ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : approvedLoans.length > 0 ? (
          <div className="border rounded-md max-h-48 overflow-y-auto">
            {approvedLoans.map((loan) => (
              <div
                key={loan.id}
                className="flex items-center space-x-2 p-2 hover:bg-muted cursor-pointer"
                onClick={() => handleToggleLoan(loan.id)}
              >
                <Checkbox
                  checked={selectedLoanIds.includes(loan.id)}
                  onCheckedChange={() => handleToggleLoan(loan.id)}
                />
                <div className="flex-1">
                  <div className="text-sm font-medium">{loan.farmerName}</div>
                  <div className="text-xs text-muted-foreground">
                    {loan.id.substring(0, 8)}... | N{loan.approvedAmount.toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-4 text-muted-foreground text-sm">
            No approved loans pending disbursement
          </div>
        )}
        {selectedLoanIds.length > 0 && (
          <div className="mt-2 text-sm font-medium">
            Total Amount: N{totalBatchAmount.toLocaleString()}
          </div>
        )}
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox
          id="schedule-later"
          checked={scheduleForLater}
          onCheckedChange={(checked) => setScheduleForLater(checked === true)}
        />
        <Label htmlFor="schedule-later" className="cursor-pointer">
          Schedule for later
        </Label>
      </div>

      {scheduleForLater && (
        <div>
          <Label htmlFor="scheduled-date">Scheduled Date & Time *</Label>
          <Input
            id="scheduled-date"
            type="datetime-local"
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
            min={new Date().toISOString().slice(0, 16)}
          />
        </div>
      )}

      <Button
        className="w-full"
        onClick={handleBatchDisburse}
        disabled={!batchName || !selectedAccountId || selectedLoanIds.length === 0 || processing}
      >
        {processing ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Processing...
          </>
        ) : scheduleForLater ? (
          <>
            <Clock className="h-4 w-4 mr-2" />
            Schedule Batch Disbursement
          </>
        ) : (
          'Process Batch Disbursement'
        )}
      </Button>
    </div>
  );
}

export function Finance({ adminLevel }: FinanceManagementProps) {
  const { token } = useAuth();
  const [stats, setStats] = useState<FinanceStats | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [pendingActions, setPendingActions] = useState<PendingActionItem[]>([]);
  const [loading, setLoading] = useState({
    stats: true,
    accounts: true,
    transactions: true,
    pendingActions: true
  });
  const [selectedAccount, setSelectedAccount] = useState<string>('all');
  const [loadingActions, setLoadingActions] = useState<{ [key: string]: boolean }>({});
  const [showCreateAccountForm, setShowCreateAccountForm] = useState(false);
  const [createAccountLoading, setCreateAccountLoading] = useState(false);
  const [newAccount, setNewAccount] = useState({
    accountType: '',
    accountNumber: '',
    initialBalance: '',
    description: '',
  });

  if (adminLevel !== 'super') {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl mb-2">Access Restricted</h2>
            <p className="text-muted-foreground">
              Finance management is only available to Super Admin users.
            </p>
          </div>
        </div>
      </div>
    );
  }

  useEffect(() => {
    if (!token) {
      console.warn('No token available, skipping data fetch');
      // Set all loading states to false if no token
      setLoading({
        stats: false,
        accounts: false,
        transactions: false,
        pendingActions: false
      });
      return;
    }

    const fetchFinanceData = async () => {
      // Fetch Finance Stats
      try {
        setLoading(prev => ({ ...prev, stats: true }));
        const statsResponse: any = await apiService.getFinanceStats(token);
        console.log('Stats response:', statsResponse);
        // Backend returns { success: true, data: {...} }
        const statsData = statsResponse?.data || statsResponse;
        if (statsData && typeof statsData === 'object' && 'totalBalance' in statsData) {
          setStats(statsData);
        } else {
          console.warn('Invalid stats data format:', statsData);
          setStats(null);
        }
      } catch (error: any) {
        console.error('Error fetching stats:', error);
        toast.error(error?.message || 'Failed to load finance stats');
        setStats(null);
      } finally {
        setLoading(prev => ({ ...prev, stats: false }));
      }

      // Fetch System Accounts
      try {
        setLoading(prev => ({ ...prev, accounts: true }));
        const accountsResponse: any = await apiService.getSystemAccounts(token);
        console.log('Accounts response:', accountsResponse);
        // Backend returns array directly or { success: true, data: [...] }
        let accountsData = accountsResponse?.data;
        if (!accountsData && Array.isArray(accountsResponse)) {
          accountsData = accountsResponse;
        }
        if (Array.isArray(accountsData)) {
          setAccounts(accountsData);
        } else {
          console.warn('Invalid accounts data format:', accountsResponse);
          setAccounts([]);
        }
      } catch (error: any) {
        console.error('Error fetching accounts:', error);
        toast.error(error?.message || 'Failed to load accounts');
        setAccounts([]);
      } finally {
        setLoading(prev => ({ ...prev, accounts: false }));
      }

      // Fetch Transaction History
      try {
        setLoading(prev => ({ ...prev, transactions: true }));
        const transactionsResponse: any = await apiService.getTransactionHistory(token);
        console.log('Transactions response:', transactionsResponse);
        // Backend returns { success: true, data: [...], pagination: {...} }
        const transactionsData = transactionsResponse?.data;
        if (Array.isArray(transactionsData)) {
          setTransactions(transactionsData);
        } else if (Array.isArray(transactionsResponse)) {
          setTransactions(transactionsResponse);
        } else {
          console.warn('Invalid transactions data format:', transactionsResponse);
          setTransactions([]);
        }
      } catch (error: any) {
        console.error('Error fetching transactions:', error);
        toast.error(error?.message || 'Failed to load transaction history');
        setTransactions([]);
      } finally {
        setLoading(prev => ({ ...prev, transactions: false }));
      }

      // Fetch Pending Actions
      try {
        setLoading(prev => ({ ...prev, pendingActions: true }));
        const pendingActionsResponse: any = await apiService.getPendingActions(token);
        console.log('Pending actions response:', pendingActionsResponse);
        // Backend returns { success: true, data: [...], count: number }
        const pendingActionsData = pendingActionsResponse?.data;
        if (Array.isArray(pendingActionsData)) {
          setPendingActions(pendingActionsData);
        } else if (Array.isArray(pendingActionsResponse)) {
          setPendingActions(pendingActionsResponse);
        } else {
          console.warn('Invalid pending actions data format:', pendingActionsResponse);
          setPendingActions([]);
        }
      } catch (error: any) {
        console.error('Error fetching pending actions:', error);
        toast.error(error?.message || 'Failed to load pending actions');
        setPendingActions([]);
      } finally {
        setLoading(prev => ({ ...prev, pendingActions: false }));
      }
    };

    fetchFinanceData();
  }, [token]);

  const handleApproveAction = async (actionId: string, type: string) => {
    if (!token) {
      toast.error('Authentication token not found');
      return;
    }

    setLoadingActions(prev => ({ ...prev, [actionId]: true }));
    try {
      if (type === 'Loan') {
        const resp = await apiService.adminDisburseLoan(actionId, token);
        if (resp) {
          setPendingActions(prev => prev.filter(action => action.id !== actionId));
          toast.success('Loan approved and disbursed successfully');
        }
      } else if (type === 'Procurement') {
        const resp = await apiService.approveProcurement(actionId, token);
        if (resp) {
          setPendingActions(prev => prev.filter(action => action.id !== actionId));
          toast.success('Procurement approved successfully');
        }
      }
    } catch (error) {
      console.error('Error approving action:', error);
      toast.error('Failed to approve action');
      setLoadingActions(prev => ({ ...prev, [actionId]: false }));
    }
  };

  const handleRejectAction = async (actionId: string, type: string) => {
    if (!token) {
      toast.error('Authentication token not found');
      return;
    }

    setLoadingActions(prev => ({ ...prev, [`reject-${actionId}`]: true }));
    try {
      if (type === 'Loan') {
        await apiService.adminRejectDisburseLoan(actionId, token);
        setPendingActions(prev => prev.filter(action => action.id !== actionId));
        toast.success('Loan rejected successfully');
      } else if (type === 'Procurement') {
        await apiService.rejectProcurement(actionId, token);
        setPendingActions(prev => prev.filter(action => action.id !== actionId));
        toast.success('Procurement rejected successfully');
      }
    } catch (error) {
      console.error('Error rejecting action:', error);
      toast.error('Failed to reject action');
      setLoadingActions(prev => ({ ...prev, [`reject-${actionId}`]: false }));
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) {
      toast.error('Authentication token not found. Please refresh and try again.');
      return;
    }

    if (!newAccount.accountType || !newAccount.accountNumber) {
      toast.error('Account type and account number are required');
      return;
    }

    setCreateAccountLoading(true);
    try {
      const accountData = {
        accountType: newAccount.accountType,
        accountNumber: newAccount.accountNumber,
        balance: parseFloat(newAccount.initialBalance) || 0,
        description: newAccount.description,
      };

      const response = await apiService.createSystemAccounts(accountData, token);

      if (response) {
        toast.success('Account created successfully');
        setShowCreateAccountForm(false);
        setNewAccount({
          accountType: '',
          accountNumber: '',
          initialBalance: '',
          description: '',
        });
        // Refresh accounts list
        try {
          const accountsResponse: any = await apiService.getSystemAccounts(token);
          let accountsData = accountsResponse?.data;
          if (!accountsData && Array.isArray(accountsResponse)) {
            accountsData = accountsResponse;
          }
          if (Array.isArray(accountsData)) {
            setAccounts(accountsData);
          }
        } catch (refreshError) {
          console.error('Error refreshing accounts:', refreshError);
          // Don't show error toast as account was already created successfully
        }
      }
    } catch (error: any) {
      console.error('Error creating account:', error);
      toast.error(error?.message || 'Failed to create account');
    } finally {
      setCreateAccountLoading(false);
    }
  };

  const getAccountTypeColor = (type: string) => {
    if (!type) return 'bg-gray-100 text-gray-800';
    const normalizedType = type.toUpperCase();
    switch (normalizedType) {
      case 'MAIN':
      case 'COMPANY_POOL': return 'bg-blue-100 text-blue-800';
      case 'ESCROW':
      case 'ESCROW_POOL': return 'bg-green-100 text-green-800';
      case 'INVESTOR_POOL': return 'bg-purple-100 text-purple-800';
      case 'CONTRIBUTION_POOL': return 'bg-yellow-100 text-yellow-800';
      case 'COMMISSION': return 'bg-orange-100 text-orange-800';
      case 'EXPENDITURE': return 'bg-red-100 text-red-800';
      case 'TAKAFUL_POOL': return 'bg-teal-100 text-teal-800';
      case 'COOPERATIVE_POOL': return 'bg-indigo-100 text-indigo-800';
      case 'INSURANCE_POOL': return 'bg-cyan-100 text-cyan-800';
      case 'NGO_POOL': return 'bg-pink-100 text-pink-800';
      case 'USER': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Only show full loading screen if ALL data is still loading
  const isInitialLoading = Object.values(loading).every(val => val === true);

  if (isInitialLoading) {
    return (
      <div className="p-6 flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1>Finance Management</h1>
        <p className="text-muted-foreground">Manage platform finances, accounts, and transactions (Super Admin Only)</p>
      </div>

      {/* Financial Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Balance</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">
              {stats ? `N${stats.totalBalance.toLocaleString()}` : 'Loading...'}
            </div>
            <p className="text-xs text-muted-foreground">Across all accounts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Pending Actions</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">
              {stats ? stats.pendingActions : 'Loading...'}
            </div>
            <p className="text-xs text-muted-foreground">Require approval</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Pending Transactions</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">
              {stats ? stats.pendingTransactions : 'Loading...'}
            </div>
            <p className="text-xs text-muted-foreground">Awaiting processing</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Today's Transactions</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl">
              {stats ? stats.todaysTransactions : 'Loading...'}
            </div>
            <p className="text-xs text-muted-foreground">Completed today</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="accounts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="accounts">Accounts</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="pending">Pending Actions</TabsTrigger>
          <TabsTrigger value="disbursements">Disbursements</TabsTrigger>
        </TabsList>

        <TabsContent value="accounts" className="space-y-4">
          {!showCreateAccountForm ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Account Balances</CardTitle>
                  <CardDescription>Overview of all platform financial accounts</CardDescription>
                </div>
                <Button
                  onClick={() => setShowCreateAccountForm(true)}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  + Create Account
                </Button>
              </CardHeader>
              <CardContent>
                {accounts.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No accounts found. Create your first account to get started.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {accounts.map((account) => (
                      <Card key={account.id}>
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm">{account.accountNumber || account.id}</CardTitle>
                            <span className={`px-2 py-1 text-xs rounded-full ${getAccountTypeColor(account.accountType || '')}`}>
                              {(account.accountType || '').replace(/_/g, ' ')}
                            </span>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-medium mb-2">
                            N{Number(account.balance || 0).toLocaleString()}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Last updated: {account.updatedAt ? new Date(account.updatedAt).toLocaleDateString() : 'N/A'}
                          </p>
                          {account.description && (
                            <p className="text-xs text-muted-foreground mt-1">{account.description}</p>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Create New Account</CardTitle>
                  <CardDescription>Set up a new company financial account</CardDescription>
                </div>
                <Button
                  variant="outline"
                  onClick={() => setShowCreateAccountForm(false)}
                >
                  Back to Accounts
                </Button>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateAccount} className="space-y-6 max-w-2xl">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Account Type</label>
                      <Select
                        value={newAccount.accountType}
                        onValueChange={(value) => setNewAccount({ ...newAccount, accountType: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select account type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="USER">User</SelectItem>
                          <SelectItem value="INVESTOR_POOL">Investor Pool</SelectItem>
                          <SelectItem value="COMPANY_POOL">Company Pool</SelectItem>
                          <SelectItem value="ESCROW_POOL">Escrow Pool</SelectItem>
                          <SelectItem value="TAKAFUL_POOL">Takaful Pool</SelectItem>
                          <SelectItem value="COOPERATIVE_POOL">Cooperative Pool</SelectItem>
                          <SelectItem value="INSURANCE_POOL">Insurance Pool</SelectItem>
                          <SelectItem value="NGO_POOL">NGO Pool</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Account Number</label>
                      <Input
                        placeholder="e.g., ACC-INVESTOR-POOL-001"
                        value={newAccount.accountNumber}
                        onChange={(e) => setNewAccount({ ...newAccount, accountNumber: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Initial Balance (₦)</label>
                      <Input
                        type="number"
                        placeholder="0.00"
                        value={newAccount.initialBalance}
                        onChange={(e) => setNewAccount({ ...newAccount, initialBalance: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Description</label>
                      <Input
                        placeholder="e.g., Main investor pool account"
                        value={newAccount.description}
                        onChange={(e) => setNewAccount({ ...newAccount, description: e.target.value })}
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="flex gap-4">
                    <Button
                      type="submit"
                      disabled={createAccountLoading}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {createAccountLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        'Create Account'
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowCreateAccountForm(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="transactions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>All financial transactions on the platform</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 mb-4">
                <Select value={selectedAccount} onValueChange={setSelectedAccount}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Filter by account" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Accounts</SelectItem>
                    {accounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.accountNumber || account.id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Transaction ID</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>From</TableHead>
                      <TableHead>To</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          No transactions found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      transactions.map((transaction) => (
                        <TableRow key={transaction.id}>
                          <TableCell className="font-medium">{transaction.id.substring(0, 8)}...</TableCell>
                          <TableCell className="capitalize">{(transaction.type || '').replace(/_/g, ' ')}</TableCell>
                          <TableCell>
                            <span className={transaction.type === 'LOAN_DISBURSEMENT' ? 'text-red-600' : 'text-green-600'}>
                              {transaction.type === 'PROCUREMENT_PAYMENT' || transaction.amount < 0 ? '-' : '+'}N{Math.abs(transaction.amount || 0).toLocaleString()}
                            </span>
                          </TableCell>
                          <TableCell>{transaction.fromAccount || 'N/A'}</TableCell>
                          <TableCell>{transaction.toAccount || 'N/A'}</TableCell>
                          <TableCell>
                            <Badge variant={
                              (transaction.status === 'completed' || (transaction.status as string)?.toUpperCase() === 'COMPLETED') ? 'default' :
                                (transaction.status === 'pending' || (transaction.status as string)?.toUpperCase() === 'PENDING') ? 'secondary' : 'destructive'
                            }>
                              {(transaction.status as string)?.toLowerCase() || 'unknown'}
                            </Badge>
                          </TableCell>
                          <TableCell>{transaction.date ? new Date(transaction.date).toLocaleDateString() : 'N/A'}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pending" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Actions</CardTitle>
              <CardDescription>Financial actions requiring Super Admin approval</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {pendingActions.map((action) => (
                  <div key={action.id} className="flex items-center justify-between p-4 border rounded-lg gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-2 gap-2">
                        <span className="font-medium truncate max-w-xs">{action.description}</span>
                        <span className={`px-2 py-1 text-xs rounded-full whitespace-nowrap ${getPriorityColor(action.priority)}`}>
                          {action.priority}
                        </span>
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full whitespace-nowrap">
                          {(action.type as string) === 'Loan' ? 'Loan' : (action.type as string) === 'Procurement' ? 'Procurement' : String(action.type)}
                        </span>
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-muted-foreground overflow-x-auto">
                        <div className="whitespace-nowrap">
                          <span className="font-medium">Amount:</span> N{Number(action.amount || 0).toLocaleString()}
                        </div>
                        <div className="whitespace-nowrap">
                          <span className="font-medium">By:</span> {action.requestedBy || 'Unknown'}
                        </div>
                        <div className="whitespace-nowrap">
                          <span className="font-medium">Date:</span> {action.requestDate ? new Date(action.requestDate).toLocaleDateString() : 'N/A'}
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-2 flex-shrink-0">
                      <Button
                        size="sm"
                        onClick={() => {
                          const actionType = (action.type as string) === 'Loan' ? 'Loan' : (action.type as string) === 'Procurement' ? 'Procurement' : String(action.type);
                          handleApproveAction(action.id, actionType);
                        }}
                        disabled={loadingActions[action.id] || loadingActions[`reject-${action.id}`]}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {loadingActions[action.id] ? (
                          <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4 mr-1" />
                        )}
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          const actionType = (action.type as string) === 'Loan' ? 'Loan' : (action.type as string) === 'Procurement' ? 'Procurement' : String(action.type);
                          handleRejectAction(action.id, actionType);
                        }}
                        disabled={loadingActions[action.id] || loadingActions[`reject-${action.id}`]}
                      >
                        {loadingActions[`reject-${action.id}`] ? (
                          <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        ) : (
                          <X className="h-4 w-4 mr-1" />
                        )}
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}

                {pendingActions.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No pending actions require approval.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="disbursements" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Loan Disbursements</CardTitle>
              <CardDescription>Manage fund disbursements to farmer wallets</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Individual Disbursement */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Individual Disbursement</CardTitle>
                    <CardDescription>Search for a loan and disburse funds</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <IndividualDisbursementForm
                      accounts={accounts}
                      token={token}
                      onSuccess={() => {
                        // Refresh data after successful disbursement
                        window.location.reload(); // Simple refresh for now
                      }}
                    />
                  </CardContent>
                </Card>

                {/* Batch Disbursement */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Batch Disbursement</CardTitle>
                    <CardDescription>Process multiple loans at once</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <BatchDisbursementForm
                      accounts={accounts}
                      token={token}
                      onSuccess={() => {
                        // Refresh data after successful batch disbursement
                        window.location.reload(); // Simple refresh for now
                      }}
                    />
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default Finance