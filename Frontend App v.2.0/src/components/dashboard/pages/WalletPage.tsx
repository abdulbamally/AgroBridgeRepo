import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
// import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import {
  Wallet,
  Plus,
  Minus,
  ArrowUpRight,
  ArrowDownLeft,
  CreditCard,
  Eye,
  EyeOff,
  Building2,
  Smartphone
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { FunnelChart } from "recharts";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { apiService, useApi } from "../../../lib/api";
import { Alert, AlertDescription } from "../../ui/alert";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "../../ui/button";

interface User {
  id: string;
  accountType: string;
  firstName: string;
  surname: string;
  email: string;
}


interface Transaction {
  id: string;
  type: "credit" | "debit";
  amount: string;
  description: string;
  date: string;
  status: "completed" | "pending" | "failed";
}



export function WalletPage() {
  const { userProfile, loading, signOutUser, token } = useAuth();
  const [walletBalance, setWalletBalance] = useState<number>(0)
  const [walletError, setWalletError] = useState<string | null>(null);
  const [showBalance, setShowBalance] = useState(true);
  const [balanceloading, setBalanceLoading] = useState<boolean>(true)
  const [currentSection, setCurrentSection] = useState("transactions")

  function fundWalletClick() {
    setCurrentSection("fund")
  }

  // Fetch wallet data
  const {
    data: walletData,
    loading: walletLoading,
    error: walletErrorApi,
    refetch: refetchWallet
  } = useApi(
    () => token ? apiService.getWallet(token) : Promise.resolve(null),
    [token]
  );

  // Fetch transactions
  const {
    data: transactionsData,
    loading: transactionsLoading,
    error: transactionsError,
    refetch: refetchTransactions
  } = useApi(
    () => token ? apiService.getMyTransactionsHistory(token) : Promise.resolve({ transactions: [] }),
    [token]
  );

  useEffect(() => {
    if (walletData?.wallet) {
      setWalletBalance(walletData.wallet.Balance || 0);
      setBalanceLoading(false);
    }
    if (walletErrorApi) {
      setWalletError(walletErrorApi);
      setBalanceLoading(false);
    }
  }, [walletData, walletErrorApi]);

  // Transform transactions from API to component format
  const transactions: Transaction[] = transactionsData?.transactions?.map((tx: any) => ({
    id: tx.id,
    type: tx.type === 'DEPOSIT' || tx.type === 'CREDIT' ? 'credit' : 'debit',
    amount: `₦${tx.amount?.toLocaleString() || '0'}`,
    description: tx.description || 'Transaction',
    date: tx.createdAt || new Date().toISOString(),
    status: tx.status?.toLowerCase() === 'completed' ? 'completed' :
      tx.status?.toLowerCase() === 'pending' ? 'pending' : 'failed'
  })) || [];

  function sendMoneyClick() {
    setCurrentSection("send")
  }

  if (loading) {
    return (
      <div>
        <span className="comp-loader"></span>
      </div>
    )
  }




  const walletBalanceC = () => {
    if (balanceloading) return <>
      <Card>
        <div className="space-y-2 p-4">
          <Skeleton className="h-4 w-[250px]" />
          <Skeleton className="h-4 w-[200px]" />
        </div>
      </Card>
    </>

    return <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex text-3xl items-center">
              <Wallet className="w-5 h-5 mr-2 scale-130" />
              Main Wallet
            </CardTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowBalance(!showBalance)}
            >
              {showBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </Button>
          </div>
          <CardDescription>Available balance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold mb-4">
            {showBalance ? `₦${walletBalance}` : "₦****.**"}
          </div>
          <Separator />
        </CardContent>
      </Card>
    </>
  }


  function Transactions() {
    if (transactionsLoading) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Your latest wallet activity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      );
    }

    if (transactionsError) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Your latest wallet activity</CardDescription>
          </CardHeader>
          <CardContent>
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>Failed to load transactions: {transactionsError}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetchTransactions()}
                  className="ml-4"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retry
                </Button>
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Your latest wallet activity</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {transactions.length > 0 ? transactions.map((transaction) => (
              <div key={transaction.id} className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-full ${transaction.type === "credit" ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                    }`}>
                    {transaction.type === "credit" ?
                      <ArrowDownLeft className="w-4 h-4" /> :
                      <ArrowUpRight className="w-4 h-4" />
                    }
                  </div>
                  <div>
                    <p className="font-medium">{transaction.description}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(transaction.date).toLocaleDateString()} • {transaction.id}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-medium ${transaction.type === "credit" ? "text-green-600" : "text-red-600"
                    }`}>
                    {transaction.type === "credit" ? "+" : "-"}{transaction.amount}
                  </p>
                  <Badge
                    variant={
                      transaction.status === "completed" ? "default" :
                        transaction.status === "pending" ? "secondary" : "destructive"
                    }
                    className="text-xs"
                  >
                    {transaction.status}
                  </Badge>
                </div>
              </div>
            )) : (
              <div className="text-center py-8 text-muted-foreground">
                No recent transactions found.
              </div>
            )}
          </div>
          {transactions.length > 0 && (
            <div className="mt-4 text-center">
              <Button variant="outline">View All Transactions</Button>
            </div>
          )}
        </CardContent>
      </Card>

    )
  }

  function SendMoney() {
    interface SendData {
      walletId: string
      amount: number | null
      transactionPin: string
    }
    const initform: SendData = {
      walletId: "",
      amount: null,
      transactionPin: ""
    }


    const [formData, setformData] = useState(initform)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [detailsError, setdetailsError] = useState(true)
    const [detailsErrormsg, setdetailsErrormsg] = useState({ detailError: '' })
    const [userDetails, setUserDetails] = useState({ fname: '', sname: '' })
    const [amountErr, setAmountErr] = useState(false)
    const [submitError, setSubmitError] = useState<string | null>(null)
    const [submitSuccess, setSubmitSuccess] = useState(false)
    const [showPinDialog, setShowPinDialog] = useState(false)

    useEffect(() => {
      // Can submit if wallet is verified and amount is valid
    }, [detailsError, amountErr])

    function handlesendData(field: keyof SendData, value: string | number) {
      setformData(prev => ({
        ...prev,
        [field]: value
      }));
    }

    async function handleSubmit(e: React.FormEvent) {
      e.preventDefault();
      if (detailsError || amountErr || !formData.walletId || !formData.amount || formData.amount <= 0) {
        return;
      }

      // Show PIN dialog instead of submitting directly
      setShowPinDialog(true);
    }

    async function confirmSendMoney() {
      if (!formData.transactionPin || formData.transactionPin.length !== 4) {
        setSubmitError('Please enter a valid 4-digit transaction PIN');
        return;
      }

      setIsSubmitting(true);
      setSubmitError(null);
      setSubmitSuccess(false);
      setShowPinDialog(false);

      try {
        await apiService.sendMoney(formData.walletId, formData.amount!, formData.transactionPin, token!);
        setSubmitSuccess(true);
        // Reset form
        setformData(initform);
        setUserDetails({ fname: '', sname: '' });
        setdetailsError(true);
        // Refetch wallet and transactions
        refetchWallet();
        refetchTransactions();
        // Switch back to transactions after 2 seconds
        setTimeout(() => {
          setCurrentSection("transactions");
          setSubmitSuccess(false);
        }, 2000);
      } catch (err: any) {
        setSubmitError(err.message || 'Failed to send money. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
    }

    async function getWalletUserDetails(wallet: string) {
      if (!wallet || wallet.length < 5) {
        setdetailsError(true);
        setUserDetails({ fname: '', sname: '' });
        return;
      }

      try {
        const valiRes = await apiService.verifyWallet(wallet, token!);
        setUserDetails({ fname: valiRes.userDetails?.firstName || '', sname: valiRes.userDetails?.surName || '' });
        setdetailsError(false);
        setdetailsErrormsg({ detailError: '' });
      } catch (err: any) {
        setdetailsErrormsg({ detailError: err.message || 'Wallet not found' });
        setdetailsError(true);
        setUserDetails({ fname: '', sname: '' });
      }
    }

    function verifyAmount(amount: number | null) {
      if (!amount || amount <= 0) {
        setAmountErr(true);
        return;
      }
      if (amount > walletBalance) {
        setAmountErr(true);
      } else {
        setAmountErr(false);
      }
    }
    return (
      <Card className="p-4">
        <div>
          <CardTitle className="text-3xl">Send Money</CardTitle>
          <CardDescription>You can send money to anyone on this platform.</CardDescription>
          <CardContent className="border-2 rounded-2xl p-4 mt-4">
            {submitSuccess && (
              <Alert className="mb-4 bg-green-50 border-green-200">
                <AlertDescription className="text-green-800">
                  Money sent successfully! Redirecting to transactions...
                </AlertDescription>
              </Alert>
            )}
            {submitError && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{submitError}</AlertDescription>
              </Alert>
            )}
            <form onSubmit={handleSubmit} className="flex flex-col gap-4" >
              <div>
                <Label htmlFor="walletId">Recipient's Wallet ID: </Label>
                <Input
                  id="walletId"
                  type="text"
                  placeholder="Enter wallet ID"
                  value={formData.walletId}
                  onChange={(e) => handlesendData("walletId", e.target.value)}
                  onBlur={() => getWalletUserDetails(formData.walletId)}
                  required
                />
                {detailsErrormsg.detailError && (
                  <CardDescription className="text-red-600 mt-1">{detailsErrormsg.detailError}</CardDescription>
                )}
                {!detailsError && userDetails.fname && (
                  <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded">
                    <p className="font-semibold text-green-800">Recipient Verified</p>
                    <p className="text-sm text-green-700">First name: {userDetails.fname}</p>
                    <p className="text-sm text-green-700">Surname: {userDetails.sname}</p>
                  </div>
                )}
              </div>
              <div>
                <Label htmlFor="amount">Amount (₦): </Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="Enter amount"
                  value={formData.amount ?? ""}
                  onChange={(e) => handlesendData("amount", parseFloat(e.target.value) || 0)}
                  onBlur={() => verifyAmount(formData.amount)}
                  required
                />
                {amountErr && formData.amount && (
                  <CardDescription className="text-red-600 mt-1">
                    {formData.amount > walletBalance ? 'Insufficient funds' : 'Amount must be greater than 0'}
                  </CardDescription>
                )}
                <CardDescription className="mt-1">
                  Available balance: ₦{walletBalance.toLocaleString()}
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  type='submit'
                  disabled={detailsError || amountErr || !formData.walletId || !formData.amount || isSubmitting}
                  className="flex-1"
                >
                  {isSubmitting ? 'Sending...' : 'Send Money'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setCurrentSection("transactions");
                    setformData(initform);
                    setUserDetails({ fname: '', sname: '' });
                    setdetailsError(true);
                    setSubmitError(null);
                    setSubmitSuccess(false);
                    setShowPinDialog(false);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>

            {/* Transaction PIN Dialog */}
            {showPinDialog && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <Card className="w-full max-w-md p-6">
                  <CardHeader>
                    <CardTitle>Enter Transaction PIN</CardTitle>
                    <CardDescription>Please enter your 4-digit transaction PIN to confirm this transfer</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="transactionPin">Transaction PIN</Label>
                      <Input
                        id="transactionPin"
                        type="password"
                        maxLength={4}
                        placeholder="Enter 4-digit PIN"
                        value={formData.transactionPin}
                        onChange={(e) => {
                          const value = e.target.value.replace(/\D/g, '').slice(0, 4);
                          handlesendData("transactionPin", value);
                        }}
                        className="text-center text-2xl tracking-widest"
                        autoFocus
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={confirmSendMoney}
                        disabled={!formData.transactionPin || formData.transactionPin.length !== 4 || isSubmitting}
                        className="flex-1"
                      >
                        {isSubmitting ? 'Processing...' : 'Confirm'}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowPinDialog(false);
                          handlesendData("transactionPin", "");
                        }}
                        disabled={isSubmitting}
                      >
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </CardContent>
        </div>
      </Card>
    )

  }

  function FundWallet() {
    interface FundData {
      amount: number | null
      paymentMethod: string
      paymentReference: string
    }
    const initFundForm: FundData = {
      amount: null,
      paymentMethod: "",
      paymentReference: ""
    }

    const [fundFormData, setFundFormData] = useState(initFundForm)
    const [isFunding, setIsFunding] = useState(false)
    const [fundError, setFundError] = useState<string | null>(null)
    const [fundSuccess, setFundSuccess] = useState(false)

    function handleFundData(field: keyof FundData, value: string | number) {
      setFundFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }

    async function handleFundSubmit(e: React.FormEvent) {
      e.preventDefault();
      if (!fundFormData.amount || fundFormData.amount <= 0 || !fundFormData.paymentMethod) {
        setFundError('Please fill in all required fields');
        return;
      }

      setIsFunding(true);
      setFundError(null);
      setFundSuccess(false);

      try {
        await apiService.fundWalletExternal(
          fundFormData.amount,
          fundFormData.paymentMethod,
          fundFormData.paymentReference || undefined,
          token!
        );
        setFundSuccess(true);
        // Reset form
        setFundFormData(initFundForm);
        // Refetch wallet and transactions
        refetchWallet();
        refetchTransactions();
        // Switch back to transactions after 2 seconds
        setTimeout(() => {
          setCurrentSection("transactions");
          setFundSuccess(false);
        }, 2000);
      } catch (err: any) {
        setFundError(err.message || 'Failed to fund wallet. Please try again.');
      } finally {
        setIsFunding(false);
      }
    }

    return (
      <Card className="p-4">
        <div>
          <CardTitle className="text-3xl">Fund Wallet</CardTitle>
          <CardDescription>Add funds to your wallet from external payment sources</CardDescription>
          <CardContent className="border-2 rounded-2xl p-4 mt-4">
            {fundSuccess && (
              <Alert className="mb-4 bg-green-50 border-green-200">
                <AlertDescription className="text-green-800">
                  Wallet funded successfully! Redirecting to transactions...
                </AlertDescription>
              </Alert>
            )}
            {fundError && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{fundError}</AlertDescription>
              </Alert>
            )}
            <form onSubmit={handleFundSubmit} className="flex flex-col gap-4">
              <div>
                <Label htmlFor="amount">Amount (₦)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="Enter amount"
                  value={fundFormData.amount ?? ""}
                  onChange={(e) => handleFundData("amount", parseFloat(e.target.value) || 0)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="paymentMethod">Payment Method</Label>
                <select
                  id="paymentMethod"
                  value={fundFormData.paymentMethod}
                  onChange={(e) => handleFundData("paymentMethod", e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  required
                >
                  <option value="">Select payment method</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CREDIT_CARD">Credit Card</option>
                  <option value="DEBIT_CARD">Debit Card</option>
                  <option value="ONLINE_PAYMENT">Online Payment</option>
                </select>
              </div>
              <div>
                <Label htmlFor="paymentReference">Payment Reference (Optional)</Label>
                <Input
                  id="paymentReference"
                  type="text"
                  placeholder="Enter payment reference if available"
                  value={fundFormData.paymentReference}
                  onChange={(e) => handleFundData("paymentReference", e.target.value)}
                />
                <CardDescription className="mt-1">
                  If you've already made the payment, enter the reference number here
                </CardDescription>
              </div>
              <Separator />
              <div className="flex justify-between items-center text-sm font-medium">
                <span className="text-muted-foreground">Current Balance:</span>
                <span>₦{walletBalance.toLocaleString()}</span>
              </div>
              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={!fundFormData.amount || fundFormData.amount <= 0 || !fundFormData.paymentMethod || isFunding}
                  className="flex-1"
                >
                  {isFunding ? 'Processing...' : 'Fund Wallet'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setCurrentSection("transactions");
                    setFundFormData(initFundForm);
                    setFundError(null);
                    setFundSuccess(false);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </div>
      </Card>
    )
  }

  function renderSection() {

    switch (currentSection) {

      case "transactions":
        return <Transactions />
      case "send":
        return <SendMoney />
      case "fund":
        return <FundWallet />
    }
  }


  return (

    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Wallet</h2>
        <p className="text-muted-foreground">Manage your funds and transactions</p>
      </div>

      {/* Wallet Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Main Wallet */}
        {walletBalanceC()}

        {/* Farmer specific - Non-withdrawable wallet */}
        {userProfile?.role === "FARMER" && !balanceloading && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CreditCard className="w-5 h-5 mr-2" />
                Loan Wallet
              </CardTitle>
              <CardDescription>Non-withdrawable funds</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-4">
                {showBalance ? "₦125,000.00" : "₦****.**"}
              </div>
              <Badge variant="secondary">Loan funds only</Badge>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

        <Button variant="outline" className="h-20 flex-col" onClick={() => sendMoneyClick()}>
          <ArrowUpRight className="w-6 h-6 mb-2" />
          Send Money
        </Button>

        <Button variant="outline" className="h-20 flex-col" onClick={() => fundWalletClick()}>
          <Plus className="w-6 h-6 mb-2" />
          Fund Wallet
        </Button>

        <Button variant="outline" className="h-20 flex-col">
          <CreditCard className="w-6 h-6 mb-2" />
          Pay Bills
        </Button>
      </div>


      {/* Transaction History */}
      {renderSection()}
    </div>
  );
}