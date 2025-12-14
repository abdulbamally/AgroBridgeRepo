import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Badge } from "../../ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";
import { Skeleton } from "../../ui/skeleton";
import {
  Search,
  Filter,
  Plus,
  MapPin,
  Clock,
  User,
  Star,
  Loader2,
  AlertCircle,
  RefreshCw,
  ShoppingCart,
  Heart,
  Sparkles
} from "lucide-react";
import { motion } from "framer-motion";
import { ImageWithFallback } from "../../figma/ImageWithFallback";
import { useAuth } from "../../../context/AuthContext";
import { apiService, useApi } from "../../../lib/api";
import { Alert, AlertDescription } from "../../ui/alert";
import { toast } from "sonner";
import { AddProductForm } from "../forms/AddProductForm";
import { ProductDetailsSheet } from "./ProductDetailsSheet";
import { useCart } from "../../../context/CartContext";
import { useNavigate } from "react-router-dom";


interface Product {
  id: string;
  name: string;
  description: string;
  price: number | string;
  productLocation: string;
  availability: string;
  createdAt: string;
  expiresIn: string;
  sellerRating: number;
  seller: {
    id?: string;
    firstName: string;
    surName: string;
  }
  imageUrls: {
    id: string;
  }[];
  orderCount: string;
  category?: string;
  quantity?: number;
  unit?: string;
  isFavorite?: boolean;
  recommendationScore?: number;
}


const calculateTimePosted = (createdAt: string): string => {
  const now = new Date();
  const created = new Date(createdAt);
  const diffInMinutes = Math.floor((now.getTime() - created.getTime()) / (1000 * 60));
  if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} hours ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays} days ago`;
};

const calculateExpiresIn = (expiresIn: string): string => {
  const now = new Date();
  const expires = new Date(expiresIn);
  const diffInDays = Math.floor((expires.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffInDays < 0) return 'Expired';
  return `${diffInDays} days`;
};

export function Market() {
  const { userProfile, loading: authLoading, token } = useAuth();
  const { getItemCount } = useCart();
  const navigate = useNavigate();

  // Fetch recommendations if user is logged in, otherwise fetch all products
  const {
    data: recommendationsResponse,
    loading: recommendationsLoading,
    error: recommendationsError,
    refetch: refetchRecommendations
  } = useApi(
    () => token ? apiService.getRecommendations(token, 1, 50) : Promise.resolve({ products: [], total: 0, page: 1, totalPages: 0 }),
    [token],
    { skip: !token }
  );

  // Fallback to all products if not logged in
  const {
    data: productsResponse,
    loading: productsLoading,
    error: productsError,
    refetch: refetchProducts
  } = useApi(
    () => apiService.getAllProducts(),
    [token],
    { skip: !!token } // Skip if user is logged in (we'll use recommendations)
  );

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productSheetOpen, setProductSheetOpen] = useState(false);
  const [newlyAddedProduct, setNewlyAddedProduct] = useState<any>(null);
  const [favoriteProducts, setFavoriteProducts] = useState<Set<string>>(new Set());
  const [recommendationHeader, setRecommendationHeader] = useState<string>("");

  // Extract products from response - prioritize recommendations
  const products: Product[] = token && recommendationsResponse?.products
    ? (recommendationsResponse.products || [])
    : (productsResponse?.products || []);

  // Track search when user searches
  useEffect(() => {
    if (token && searchTerm && searchTerm.length > 2) {
      const timeoutId = setTimeout(() => {
        apiService.trackSearch(searchTerm, { category: categoryFilter, location: locationFilter }, token).catch(console.error);
      }, 1000); // Debounce search tracking

      return () => clearTimeout(timeoutId);
    }
  }, [searchTerm, categoryFilter, locationFilter, token]);

  // Set recommendation header
  useEffect(() => {
    if (token && recommendationsResponse?.recommendations) {
      const hasLocationBased = products.some((p: any) => p.scoreBreakdown?.location > 0.7);
      const hasPreferenceBased = products.some((p: any) => p.scoreBreakdown?.category > 0.7 || p.scoreBreakdown?.behavioral > 0.7);

      if (hasLocationBased && hasPreferenceBased) {
        setRecommendationHeader("Products near you & Products you may like");
      } else if (hasLocationBased) {
        setRecommendationHeader("Products near you");
      } else if (hasPreferenceBased) {
        setRecommendationHeader("Products you may like");
      } else {
        setRecommendationHeader("Recommended for you");
      }
    } else {
      setRecommendationHeader("");
    }
  }, [recommendationsResponse, products, token]);

  // Initialize favorite products
  useEffect(() => {
    if (token && products.length > 0) {
      const favorites = new Set(
        products.filter((p: Product) => p.isFavorite).map((p: Product) => p.id)
      );
      setFavoriteProducts(favorites);
    }
  }, [products, token]);

  const filteredProducts = products.filter(product => {
    const name = (product.name ?? "").toString();
    const description = (product.description ?? "").toString();
    const sellerFirst = product.seller?.firstName ?? "";
    const sellerLast = product.seller?.surName ?? "";
    const sellerName = `${sellerFirst} ${sellerLast}`.trim();

    const search = searchTerm?.toString() ?? "";
    const matchesSearch = name.toLowerCase().includes(search.toLowerCase()) ||
      description.toLowerCase().includes(search.toLowerCase()) ||
      sellerName.toLowerCase().includes(search.toLowerCase());

    const matchesCategory = categoryFilter === "all" || (
      !!product.category && product.category.toString().toLowerCase() === categoryFilter.toLowerCase()
    );

    const productLocation = (product.productLocation ?? "").toString();
    const matchesLocation = locationFilter === "all" ||
      productLocation.toLowerCase().includes(locationFilter.toLowerCase());

    return matchesSearch && matchesCategory && matchesLocation;
  });

  const handlePlaceOrder = (product: Product) => {
    // Track product click
    if (token) {
      apiService.trackProductClick(product.id, "view_details", token).catch(console.error);
    }
    setSelectedProduct(product);
    setProductSheetOpen(true);
  };

  const handleToggleFavorite = async (productId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    if (!token) {
      toast.error("Please log in to favorite products");
      return;
    }

    try {
      const response = await apiService.toggleFavorite(productId, token);
      const isFavorite = response?.isFavorite || false;

      // Update local state
      setFavoriteProducts((prev) => {
        const newSet = new Set(prev);
        if (isFavorite) {
          newSet.add(productId);
        } else {
          newSet.delete(productId);
        }
        return newSet;
      });

      // Update product in list
      const updatedProducts = products.map((p) =>
        p.id === productId ? { ...p, isFavorite } : p
      );

      toast.success(isFavorite ? "Added to favorites" : "Removed from favorites");
    } catch (error: any) {
      console.error("Error toggling favorite:", error);
      toast.error(error.message || "Failed to update favorite");
    }
  };

  // Track search when user searches
  useEffect(() => {
    if (token && searchTerm && searchTerm.length > 2) {
      const timeoutId = setTimeout(() => {
        apiService.trackSearch(searchTerm, { category: categoryFilter, location: locationFilter }, token).catch(console.error);
      }, 1000); // Debounce search tracking

      return () => clearTimeout(timeoutId);
    }
  }, [searchTerm, categoryFilter, locationFilter, token]);

  const handleProductAdded = (product: any) => {
    setNewlyAddedProduct(product);
    setShowAddProduct(false);
    refetchProducts();
  };

  const handleBackToMarket = () => {
    setShowAddProduct(false);
    setNewlyAddedProduct(null);
  };

  // Loading state
  const isLoading = authLoading || (token ? recommendationsLoading : productsLoading);
  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-[180px]" />
          <Skeleton className="h-10 w-[180px]" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="aspect-video w-full" />
              <CardHeader>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  const error = token ? recommendationsError : productsError;
  if (error) {
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>Failed to load products: {error}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => token ? refetchRecommendations() : refetchProducts()}
              className="ml-4"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Show Add Product Form
  if (showAddProduct) {
    return (
      <div className="p-6">
        <AddProductForm
          onBack={handleBackToMarket}
          onSuccess={handleProductAdded}
        />
      </div>
    );
  }

  // Show Success Message for Newly Added Product
  if (newlyAddedProduct) {
    return (
      <div className="p-6 space-y-6">
        <Card className="border-green-500">
          <CardHeader>
            <CardTitle className="text-green-600">Product Added Successfully!</CardTitle>
            <CardDescription>
              Your product has been posted to the market
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="font-semibold">{newlyAddedProduct.name}</p>
              <p className="text-sm text-muted-foreground">{newlyAddedProduct.description}</p>
              <p className="text-lg font-bold text-primary mt-2">
                ₦{newlyAddedProduct.price?.toLocaleString()}
              </p>
            </div>
            <div className="flex gap-4">
              <Button onClick={handleBackToMarket}>
                Back to Market
              </Button>
              <Button variant="outline" onClick={() => setShowAddProduct(true)}>
                Add Another Product
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6 bg-gradient-to-br from-green-50/30 via-purple-50/30 to-green-50/30 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 min-h-screen">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h2 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-green-600 to-purple-600 bg-clip-text text-transparent">
            Agricultural Market
          </h2>
          <p className="text-muted-foreground text-lg mt-2">
            Discover and trade agricultural products and services
          </p>
        </div>

        <div className="flex gap-2">
          {getItemCount() > 0 && (
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                variant="outline"
                onClick={() => navigate('/dashboard/checkout')}
                className="relative border-2 hover:border-green-500 bg-gradient-to-r from-white to-green-50 dark:from-gray-800 dark:to-gray-700"
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                Checkout
                <Badge className="ml-2 bg-gradient-to-r from-green-500 to-purple-600 text-white">{getItemCount()}</Badge>
              </Button>
            </motion.div>
          )}
          {(userProfile?.role === "FARMER" || userProfile?.role === "SUPPLIER") && (
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                onClick={() => setShowAddProduct(true)}
                className="bg-gradient-to-r from-green-500 to-purple-600 text-white hover:from-green-600 hover:to-purple-700 shadow-lg"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Product/Service
              </Button>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Recommendation Header */}
      {recommendationHeader && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-green-500 via-emerald-500 to-purple-600 p-6 text-white shadow-xl"
        >
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48Y2lyY2xlIGN4PSIzMCIgY3k9IjMwIiByPSIyIi8+PC9nPjwvZz48L3N2Zz4=')] opacity-20"></div>
          <div className="relative z-10">
            <h3 className="text-xl font-bold flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-white/20 backdrop-blur-sm">
                <Sparkles className="w-5 h-5" />
              </div>
              {recommendationHeader}
            </h3>
            <p className="text-sm text-white/90">
              Personalized recommendations based on your location, preferences, and activity
            </p>
          </div>
        </motion.div>
      )}

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search products, services, or sellers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="crops">Crops</SelectItem>
            <SelectItem value="livestock">Livestock</SelectItem>
            <SelectItem value="supplies">Supplies</SelectItem>
            <SelectItem value="services">Services</SelectItem>
          </SelectContent>
        </Select>

        <Select value={locationFilter} onValueChange={setLocationFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Location" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Locations</SelectItem>
            <SelectItem value="lagos">Lagos</SelectItem>
            <SelectItem value="abuja">Abuja</SelectItem>
            <SelectItem value="kano">Kano</SelectItem>
            <SelectItem value="kaduna">Kaduna</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((product, index) => (
          <motion.div
            key={product.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
            whileHover={{ scale: 1.03, y: -5 }}
            className="h-full"
          >
            <Card className="overflow-hidden border-0 shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer bg-white dark:bg-gray-800 h-full flex flex-col">
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 via-purple-500/5 to-green-500/5" />
              <div className="aspect-video relative overflow-hidden">
                <ImageWithFallback
                  src={product.imageUrls && product.imageUrls.length > 0
                    ? `${import.meta.env.VITE_GET_PRODUCT_IMAGE_API_URL}${product.imageUrls[0].id}`
                    : ''}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <Badge
                  className={`absolute top-3 right-3 shadow-lg ${product.availability === "AVAILABLE" ? "bg-gradient-to-r from-green-500 to-emerald-600 text-white" :
                    product.availability === "LIMITED" ? "bg-gradient-to-r from-yellow-500 to-orange-600 text-white" :
                      "bg-gradient-to-r from-red-500 to-pink-600 text-white"
                    }`}
                >
                  {product.availability}
                </Badge>
              </div>

              <CardHeader className="pb-3 relative z-10">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg font-bold">{product.name}</CardTitle>
                  <div className="text-right">
                    <p className="font-bold text-2xl bg-gradient-to-r from-green-600 to-purple-600 bg-clip-text text-transparent">
                      ₦{Number(product.price).toLocaleString()}
                    </p>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-0 space-y-3">
                <CardDescription className="line-clamp-2">
                  {product.description}
                </CardDescription>

                <div className="space-y-2 text-sm text-muted-foreground">
                  <div className="flex items-center">
                    <User className="w-4 h-4 mr-2" />
                    <span>{`${product.seller.firstName} ${product.seller.surName}`}</span>
                    <div className="flex items-center ml-2">
                      <Star className="w-3 h-3 fill-current text-yellow-500" />
                      <span className="ml-1">{product.sellerRating}</span>
                    </div>
                  </div>

                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 mr-2" />
                    <span>{product.productLocation}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Clock className="w-4 h-4 mr-2" />
                      <span>{calculateTimePosted(product.createdAt)}</span>
                    </div>
                    <span className="text-xs">Expires in {calculateExpiresIn(product.expiresIn)}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-primary">
                      {product.orderCount} orders
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2 relative z-10">
                  <Button
                    className="flex-1 bg-gradient-to-r from-green-500 to-purple-600 text-white hover:from-green-600 hover:to-purple-700 shadow-lg"
                    onClick={() => handlePlaceOrder(product)}
                    disabled={product.availability === "UNAVAILABLE"}
                  >
                    {product.availability === "UNAVAILABLE" ? "Sold Out" : "Place Order"}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={(e) => handleToggleFavorite(product.id, e)}
                    className={`border-2 hover:border-red-500 ${favoriteProducts.has(product.id) || product.isFavorite
                      ? "bg-gradient-to-br from-red-500 to-pink-600 text-white border-red-500"
                      : ""
                      }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${favoriteProducts.has(product.id) || product.isFavorite ? "fill-current" : ""}`}
                    />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No products found matching your criteria.</p>
          <Button variant="outline" className="mt-4" onClick={() => {
            setSearchTerm("");
            setCategoryFilter("all");
            setLocationFilter("all");
          }}>
            Clear Filters
          </Button>
        </div>
      )}

      {/* Product Details Sheet */}
      <ProductDetailsSheet
        product={selectedProduct}
        open={productSheetOpen}
        onClose={() => {
          setProductSheetOpen(false);
          setSelectedProduct(null);
        }}
      />
    </div>
  );
}