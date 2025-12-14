import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import { Badge } from '../../../ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../ui/table';
import { TrendingUp, TrendingDown, Package, DollarSign, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiService } from '@/lib/api';
import { toast } from 'sonner';

interface Product {
  productId: string;
  productName: string;
  category: string;
  farmerName: string;
  price: number;
  stock: number;
  sold: number;
  revenue: number;
  trend: 'up' | 'down' | 'stable';
  lastUpdated: string;
}

interface MarketInsight {
  type: 'high_demand' | 'price_alert' | 'seasonal_opportunity';
  title: string;
  message: string;
  icon: string;
}

interface CategoryPerformance {
  category?: string;
  name: string;
  value: number;
  marketShare?: number;
  color: string;
}

interface PriceTrendData {
  period: string;
  products: Array<{ name: string; price: number; color: string }>;
}

interface TradingVolumeData {
  period: string;
  volume: number;
  orderCount: number;
  averagePrice: number;
}

interface DailyMarketStats {
  activeProducts: number;
  totalRevenue: number;
  averagePrice: number;
  tradingVolume: number;
  orderCount: number;
}

function MarketManagement() {
  const { token } = useAuth();
  const [selectedTimeframe] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');

  // State for all data
  const [trendingProducts, setTrendingProducts] = useState<Product[]>([]);
  const [marketInsights, setMarketInsights] = useState<MarketInsight[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryPerformance[]>([]);
  const [priceTrends, setPriceTrends] = useState<PriceTrendData[]>([]);
  const [tradingVolume, setTradingVolume] = useState<TradingVolumeData[]>([]);
  const [dailyStats, setDailyStats] = useState<DailyMarketStats | null>(null);

  // Loading states
  const [loading, setLoading] = useState({
    products: true,
    insights: true,
    categories: true,
    priceTrends: true,
    tradingVolume: true,
    dailyStats: true,
  });

  // Fetch trending products
  useEffect(() => {
    if (!token) return;

    const fetchTrendingProducts = async () => {
      try {
        setLoading(prev => ({ ...prev, products: true }));
        const response = await apiService.getTrendingProducts(10, token);
        const products = response?.data || [];
        setTrendingProducts(products);
      } catch (error: any) {
        console.error('Error fetching trending products:', error);
        toast.error('Failed to load trending products');
        setTrendingProducts([]);
      } finally {
        setLoading(prev => ({ ...prev, products: false }));
      }
    };

    fetchTrendingProducts();
  }, [token]);

  // Fetch market insights
  useEffect(() => {
    if (!token) return;

    const fetchInsights = async () => {
      try {
        setLoading(prev => ({ ...prev, insights: true }));
        const response = await apiService.getMarketInsights(token);
        const insights = response?.data || [];
        setMarketInsights(insights);
      } catch (error: any) {
        console.error('Error fetching market insights:', error);
        toast.error('Failed to load market insights');
        setMarketInsights([]);
      } finally {
        setLoading(prev => ({ ...prev, insights: false }));
      }
    };

    fetchInsights();
  }, [token]);

  // Fetch category performance
  useEffect(() => {
    if (!token) return;

    const fetchCategories = async () => {
      try {
        setLoading(prev => ({ ...prev, categories: true }));
        const response = await apiService.getCategoryPerformance(token);
        const categories = response?.data || [];

        // Map category names and assign colors
        const colorMap: Record<string, string> = {
          VEGETABLES: '#8884d8',
          GRAINS: '#82ca9d',
          FRUITS: '#ffc658',
          LIVESTOCK: '#ff7300',
          SEEDS: '#8dd1e1',
          FERTILIZERS: '#ffc0cb',
          CHEMICALS: '#d3d3d3',
          FEEDS: '#ffb347',
          MEDICINE: '#9370db',
          FARM_TOOLS: '#20b2aa',
          EQUIPMENT: '#00ced1',
          OTHER: '#778899',
        };

        const formatted = categories.map((cat: any) => ({
          name: cat.category.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()),
          value: cat.marketShare,
          color: colorMap[cat.category] || '#8884d8',
        }));

        setCategoryData(formatted);
      } catch (error: any) {
        console.error('Error fetching category performance:', error);
        toast.error('Failed to load category performance');
        setCategoryData([]);
      } finally {
        setLoading(prev => ({ ...prev, categories: false }));
      }
    };

    fetchCategories();
  }, [token]);

  // Fetch price trends
  useEffect(() => {
    if (!token) return;

    const fetchPriceTrends = async () => {
      try {
        setLoading(prev => ({ ...prev, priceTrends: true }));
        const response = await apiService.getPriceTrends(6, token);
        const trends = response?.data || [];
        setPriceTrends(trends);
      } catch (error: any) {
        console.error('Error fetching price trends:', error);
        toast.error('Failed to load price trends');
        setPriceTrends([]);
      } finally {
        setLoading(prev => ({ ...prev, priceTrends: false }));
      }
    };

    fetchPriceTrends();
  }, [token]);

  // Fetch trading volume
  useEffect(() => {
    if (!token) return;

    const fetchTradingVolume = async () => {
      try {
        setLoading(prev => ({ ...prev, tradingVolume: true }));
        const response = await apiService.getTradingVolume(selectedTimeframe, token);
        const volume = response?.data || [];
        setTradingVolume(volume);
      } catch (error: any) {
        console.error('Error fetching trading volume:', error);
        toast.error('Failed to load trading volume');
        setTradingVolume([]);
      } finally {
        setLoading(prev => ({ ...prev, tradingVolume: false }));
      }
    };

    fetchTradingVolume();
  }, [token, selectedTimeframe]);

  // Fetch daily stats
  useEffect(() => {
    if (!token) return;

    const fetchDailyStats = async () => {
      try {
        setLoading(prev => ({ ...prev, dailyStats: true }));
        const response = await apiService.getDailyMarketStats(token);
        const stats = response?.data;
        setDailyStats(stats);
      } catch (error: any) {
        console.error('Error fetching daily stats:', error);
        toast.error('Failed to load daily market statistics');
        setDailyStats(null);
      } finally {
        setLoading(prev => ({ ...prev, dailyStats: false }));
      }
    };

    fetchDailyStats();
  }, [token]);

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'down':
        return <TrendingDown className="h-4 w-4 text-red-600" />;
      default:
        return <TrendingUp className="h-4 w-4 text-gray-600" />;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'up': return 'text-green-600';
      case 'down': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getInsightIcon = (icon: string) => {
    switch (icon) {
      case 'flame':
        return '🔥';
      case 'chart':
        return '📈';
      case 'leaf':
        return '🌾';
      default:
        return '📊';
    }
  };

  // Format price trends data for chart
  const formatPriceTrendsData = () => {
    if (!priceTrends.length) return [];

    return priceTrends.map((trend) => {
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const [, month] = trend.period.split('-');
      const monthIndex = parseInt(month) - 1;
      const monthName = monthNames[monthIndex] || month;

      const dataPoint: any = { month: monthName };
      trend.products.forEach((product) => {
        const productName = product.name.toLowerCase();
        if (productName.includes('vegetable')) {
          dataPoint.vegetables = product.price;
        } else if (productName.includes('grain')) {
          dataPoint.grains = product.price;
        } else if (productName.includes('fruit')) {
          dataPoint.fruits = product.price;
        } else if (productName.includes('livestock')) {
          dataPoint.livestock = product.price;
        }
      });
      return dataPoint;
    });
  };

  // Format trading volume data for chart
  const formatTradingVolumeData = () => {
    if (!tradingVolume.length) return [];

    return tradingVolume.map((item) => {
      const period = selectedTimeframe === 'monthly'
        ? item.period.split('-')[1] + '/' + item.period.split('-')[0].slice(2)
        : item.period;
      return {
        period,
        volume: item.volume,
      };
    });
  };

  const priceChartData = formatPriceTrendsData();
  const volumeChartData = formatTradingVolumeData();

  const totalProducts = dailyStats?.activeProducts || 0;
  const totalRevenue = dailyStats?.totalRevenue || trendingProducts.reduce((sum, product) => sum + product.revenue, 0);
  const avgPrice = dailyStats?.averagePrice || (trendingProducts.length > 0
    ? trendingProducts.reduce((sum, product) => sum + product.price, 0) / trendingProducts.length
    : 0);
  const totalVolume = dailyStats?.tradingVolume || volumeChartData.reduce((sum, item) => sum + item.volume, 0);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1>Market Management</h1>
        <p className="text-muted-foreground">Monitor market status, trends, and product analytics</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Active Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading.dailyStats ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl">{totalProducts}</div>
                <p className="text-xs text-muted-foreground">Listed on marketplace</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading.dailyStats ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl">N{totalRevenue.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">Today</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Average Price</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading.dailyStats ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl">N{avgPrice.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">Across all products</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">Trading Volume</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading.tradingVolume ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl">N{(totalVolume / 1000).toFixed(0)}K</div>
                <p className="text-xs text-muted-foreground">Trading volume</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Price Trends</CardTitle>
            <CardDescription>Product price movements over time</CardDescription>
          </CardHeader>
          <CardContent>
            {loading.priceTrends ? (
              <div className="flex items-center justify-center h-[300px]">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : priceChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={priceChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  {priceChartData[0]?.vegetables !== undefined && (
                    <Line type="monotone" dataKey="vegetables" stroke="#8884d8" name="Vegetables" strokeWidth={2} />
                  )}
                  {priceChartData[0]?.grains !== undefined && (
                    <Line type="monotone" dataKey="grains" stroke="#82ca9d" name="Grains" strokeWidth={2} />
                  )}
                  {priceChartData[0]?.fruits !== undefined && (
                    <Line type="monotone" dataKey="fruits" stroke="#ffc658" name="Fruits" strokeWidth={2} />
                  )}
                  {priceChartData[0]?.livestock !== undefined && (
                    <Line type="monotone" dataKey="livestock" stroke="#ff7300" name="Livestock" strokeWidth={2} />
                  )}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                <p>No price trend data available</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Trading Volume</CardTitle>
            <CardDescription>Monthly trading volume trends</CardDescription>
          </CardHeader>
          <CardContent>
            {loading.tradingVolume ? (
              <div className="flex items-center justify-center h-[300px]">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : volumeChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={volumeChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="volume" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                <p>No trading volume data available</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Product Categories</CardTitle>
            <CardDescription>Distribution by category</CardDescription>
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

        <Card>
          <CardHeader>
            <CardTitle>Market Health</CardTitle>
            <CardDescription>Key market indicators</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm">Market Activity</span>
              <Badge variant={dailyStats && dailyStats.orderCount > 10 ? "default" : "secondary"}>
                {dailyStats && dailyStats.orderCount > 10 ? "High" : "Moderate"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Price Stability</span>
              <Badge variant="secondary">Moderate</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Supply Availability</span>
              <Badge variant={totalProducts > 50 ? "default" : "outline"}>
                {totalProducts > 50 ? "Good" : "Limited"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Demand Growth</span>
              <Badge variant={trendingProducts.filter(p => p.trend === 'up').length > trendingProducts.length / 2 ? "default" : "secondary"}>
                {trendingProducts.filter(p => p.trend === 'up').length > trendingProducts.length / 2 ? "Strong" : "Moderate"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Seasonal Factors</span>
              <Badge variant="outline">Normal</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Trending Products */}
      <Card>
        <CardHeader>
          <CardTitle>Trending Products</CardTitle>
          <CardDescription>Top performing products in the marketplace</CardDescription>
        </CardHeader>
        <CardContent>
          {loading.products ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : trendingProducts.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Farmer</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Sold</TableHead>
                    <TableHead>Revenue</TableHead>
                    <TableHead>Trend</TableHead>
                    <TableHead>Last Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trendingProducts.map((product) => (
                    <TableRow key={product.productId}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{product.productName}</p>
                          <p className="text-sm text-muted-foreground">{product.category}</p>
                        </div>
                      </TableCell>
                      <TableCell>{product.farmerName}</TableCell>
                      <TableCell>N{product.price.toFixed(2)}</TableCell>
                      <TableCell>{product.stock}</TableCell>
                      <TableCell>{product.sold}</TableCell>
                      <TableCell>N{product.revenue.toFixed(2)}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-1">
                          {getTrendIcon(product.trend)}
                          <span className={`text-sm ${getTrendColor(product.trend)}`}>
                            {product.trend}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{new Date(product.lastUpdated).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>No trending products found</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Market Analysis Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Market Insights</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading.insights ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : marketInsights.length > 0 ? (
              marketInsights.map((insight, index) => (
                <div key={index} className="p-4 bg-muted/50 rounded-lg">
                  <h4 className="font-medium mb-2">
                    {getInsightIcon(insight.icon)} {insight.title}
                  </h4>
                  <p className="text-sm text-muted-foreground">{insight.message}</p>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <p>No market insights available</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Categories Performance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading.categories ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : categoryData.length > 0 ? (
              categoryData.map((category, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: category.color }}
                    ></div>
                    <span className="font-medium">{category.name}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{category.value.toFixed(1)}%</p>
                    <p className="text-xs text-muted-foreground">Market share</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <p>No category data available</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default MarketManagement;
