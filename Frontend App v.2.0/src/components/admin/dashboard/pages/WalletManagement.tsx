import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../ui/table';
import { Button } from '../../../ui/button';
import { Input } from '../../../ui/input';
import { Badge } from '../../../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../ui/tabs';
import { Search, Wallet, TrendingUp, DollarSign, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiService } from '@/lib/api';
import { toast } from 'sonner';

interface WalletStats {
  totalWallets: number;
  totalBalance: number;
  farmerWalletsCount: number;
  averageBalance: number;
}

interface WalletCategory {
  category: string;
  categoryName: string;
  totalBalance: number;
  userCount: number;
}

interface SearchedWallet {
  walletId: string;
  userId: string | null;
  walletUserName: string;
  walletUserEmail: string | null;
  walletUserPhone: string | null;
  walletUserRole: string | null;
  walletUserType: string;
  totalBalance: number;
  createdAt: string;
}

function WalletManagement() {
  const { token } = useAuth();
  const [stats, setStats] = useState<WalletStats | null>(null);
  const [categories, setCategories] = useState<WalletCategory[]>([]);
  const [loading, setLoading] = useState({ stats: true, categories: true });
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<SearchedWallet[]>([]);
  const [searching, setSearching] = useState(false);

  // Fetch wallet stats
  useEffect(() => {
    if (!token) return;

    const fetchStats = async () => {
      try {
        setLoading(prev => ({ ...prev, stats: true }));
        const response = await apiService.getWalletStats(token);
        const statsData = response?.data || response;
        setStats(statsData);
      } catch (error: any) {
        console.error('Error fetching wallet stats:', error);
        toast.error('Failed to load wallet statistics');
        setStats(null);
      } finally {
        setLoading(prev => ({ ...prev, stats: false }));
      }
    };

    fetchStats();
  }, [token]);

  // Fetch wallet categories
  useEffect(() => {
    if (!token) return;

    const fetchCategories = async () => {
      try {
        setLoading(prev => ({ ...prev, categories: true }));
        const response = await apiService.getWalletCategories(token);
        const categoriesData = response?.data || response;
        setCategories(Array.isArray(categoriesData) ? categoriesData : []);
      } catch (error: any) {
        console.error('Error fetching wallet categories:', error);
        toast.error('Failed to load wallet categories');
        setCategories([]);
      } finally {
        setLoading(prev => ({ ...prev, categories: false }));
      }
    };

    fetchCategories();
  }, [token]);

  // Handle wallet search
  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      toast.error('Please enter a search term');
      return;
    }

    if (!token) {
      toast.error('Authentication required');
      return;
    }

    try {
      setSearching(true);
      const response = await apiService.searchWallets(searchTerm.trim(), token);
      const wallets = response?.wallets || [];
      setSearchResults(wallets);

      if (wallets.length === 0) {
        toast.info('No wallets found matching your search');
      }
    } catch (error: any) {
      console.error('Error searching wallets:', error);
      toast.error(error.message || 'Failed to search wallets');
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const getUserRoleColor = (role: string | null) => {
    if (!role) return 'bg-gray-100 text-gray-800';

    const roleLower = role.toLowerCase();
    if (roleLower.includes('farmer')) return 'bg-green-100 text-green-800';
    if (roleLower.includes('supplier')) return 'bg-blue-100 text-blue-800';
    if (roleLower.includes('customer')) return 'bg-purple-100 text-purple-800';
    if (roleLower.includes('investor')) return 'bg-yellow-100 text-yellow-800';
    if (roleLower.includes('delivery')) return 'bg-orange-100 text-orange-800';
    if (roleLower.includes('labor')) return 'bg-cyan-100 text-cyan-800';
    if (roleLower.includes('admin')) return 'bg-red-100 text-red-800';
    return 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1>Wallet Management</h1>
        <p className="text-muted-foreground">Monitor and manage user wallets across the platform</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className='cursor-pointer hover:shadow-md transition-shadow'>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-2xl">Total Wallets</CardTitle>
            <Wallet className="h-10 w-10 text-muted-foreground" />
          </CardHeader>
          <CardContent className='flex flex-col items-center'>
            {loading.stats ? (
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-3xl">{stats?.totalWallets ?? 0}</div>
                <p className="text-xs text-muted-foreground">Active user wallets</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className='cursor-pointer hover:shadow-md transition-shadow'>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-2xl">Total Balance</CardTitle>
            <DollarSign className="h-10 w-10 text-muted-foreground" />
          </CardHeader>
          <CardContent className='flex flex-col items-center'>
            {loading.stats ? (
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-3xl">N{stats?.totalBalance.toLocaleString() ?? '0'}</div>
                <p className="text-xs text-muted-foreground">Across all wallets</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className='cursor-pointer hover:shadow-md transition-shadow'>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-2xl">Farmer Wallets</CardTitle>
            <Wallet className="h-10 w-10 text-muted-foreground" />
          </CardHeader>
          <CardContent className='flex flex-col items-center'>
            {loading.stats ? (
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-3xl">{stats?.farmerWalletsCount ?? 0}</div>
                <p className="text-xs text-muted-foreground">Farmer accounts</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className='cursor-pointer hover:shadow-md transition-shadow'>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-2xl">Average Balance</CardTitle>
            <TrendingUp className="h-10 w-10 text-muted-foreground" />
          </CardHeader>
          <CardContent className='flex flex-col items-center'>
            {loading.stats ? (
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-3xl">N{stats?.averageBalance.toFixed(0) ?? '0'}</div>
                <p className="text-xs text-muted-foreground">Per wallet</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tabs Section */}
      <Card className='shadow-md'>
        <CardHeader>
          <CardTitle>Wallet Information</CardTitle>
          <CardDescription>View wallet summaries and search for specific wallets</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="summary" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="summary">Summary</TabsTrigger>
              <TabsTrigger value="search">Search</TabsTrigger>
            </TabsList>

            {/* Summary Tab */}
            <TabsContent value="summary" className="space-y-4">
              {loading.categories ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : categories.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <p>No wallet categories found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Category</TableHead>
                          <TableHead>User Count</TableHead>
                          <TableHead>Total Balance</TableHead>
                          <TableHead>Average Balance</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {categories.map((category) => (
                          <TableRow key={category.category}>
                            <TableCell>
                              <div className="font-medium">{category.categoryName}</div>
                              <div className="text-sm text-muted-foreground">{category.category}</div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">{category.userCount}</Badge>
                            </TableCell>
                            <TableCell>
                              <span className="font-medium">N{category.totalBalance.toLocaleString()}</span>
                            </TableCell>
                            <TableCell>
                              <span className="text-muted-foreground">
                                N{category.userCount > 0 ? (category.totalBalance / category.userCount).toFixed(2) : '0.00'}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </TabsContent>

            {/* Search Tab */}
            <TabsContent value="search" className="space-y-4">
              <div className="flex gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by wallet ID, email, or phone number..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleSearch();
                      }
                    }}
                    className="pl-9"
                  />
                </div>
                <Button
                  onClick={handleSearch}
                  disabled={searching || !searchTerm.trim()}
                >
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

              {searchResults.length > 0 && (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Wallet ID</TableHead>
                        <TableHead>Balance</TableHead>
                        <TableHead>Created</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {searchResults.map((wallet) => (
                        <TableRow key={wallet.walletId}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{wallet.walletUserName || 'N/A'}</p>
                              <p className="text-sm text-muted-foreground">{wallet.walletUserEmail || 'No email'}</p>
                              {wallet.walletUserPhone && (
                                <p className="text-xs text-muted-foreground">{wallet.walletUserPhone}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={getUserRoleColor(wallet.walletUserRole)}>
                              {wallet.walletUserRole || 'N/A'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <code className="text-xs bg-muted px-2 py-1 rounded">
                              {wallet.walletId.substring(0, 8)}...
                            </code>
                          </TableCell>
                          <TableCell>
                            <span className="font-medium">N{wallet.totalBalance.toLocaleString()}</span>
                          </TableCell>
                          <TableCell>
                            {new Date(wallet.createdAt).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {searchResults.length === 0 && !searching && searchTerm && (
                <div className="text-center py-12 text-muted-foreground">
                  <p>No wallets found. Try a different search term.</p>
                </div>
              )}

              {!searchTerm && (
                <div className="text-center py-12 text-muted-foreground">
                  <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Enter a search term to find wallets</p>
                  <p className="text-sm mt-2">You can search by wallet ID, user email, or phone number</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

export default WalletManagement;
