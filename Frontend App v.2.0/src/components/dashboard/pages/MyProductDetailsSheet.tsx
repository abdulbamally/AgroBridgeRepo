import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../../ui/sheet";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { Separator } from "../../ui/separator";
import { ImageWithFallback } from "../../figma/ImageWithFallback";
import { MapPin, User, Star, Clock, Heart, AlertTriangle, Package, Pencil, Trash2 } from "lucide-react";
import { apiService } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import UpdateProductForm from "../forms/updateProductForm";

// Shared Product interface - matches MyProducts.tsx
export interface Product {
    id: string;
    name: string;
    description: string;
    price: number;
    quantity?: number;
    unit?: string;
    availability: string;
    category?: string;
    productLocation?: string;
    location?: string; // For backward compatibility
    expiresIn: string;
    createdAt: string;
    sellerRating?: number;
    seller: {
        firstName: string;
        surName?: string;
        surname?: string; // For backward compatibility
    };
    imageUrls?: {
        id: string;
    }[];
    images?: {
        id: string;
    }[]; // For backward compatibility
    _count?: {
        orderItems: number;
    };
    stats?: {
        ordersCount: number;
        disputesCount: number;
        favoritesCount: number;
    };
}

interface MyProductDetailsSheetProps {
    product: Product | null;
    open: boolean;
    onClose: () => void;
    onProductUpdated?: (product: Product) => void;
    onProductDeleted?: (productId: string) => void;
}

export function MyProductDetailsSheet({
    product,
    open,
    onClose,
    onProductUpdated,
    onProductDeleted
}: MyProductDetailsSheetProps) {
    const { token } = useAuth();
    const [productDetails, setProductDetails] = useState<Product | null>(() => {
        // Initialize with product and default stats
        if (product) {
            return {
                ...product,
                stats: product.stats || {
                    ordersCount: 0,
                    disputesCount: 0,
                    favoritesCount: 0
                }
            };
        }
        return null;
    });
    const [loading, setLoading] = useState(false);
    const [isUpdateDialogOpen, setIsUpdateDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

    useEffect(() => {
        if (open && product) {
            // Set initial product data with default stats
            setProductDetails({
                ...product,
                stats: product.stats || {
                    ordersCount: 0,
                    disputesCount: 0,
                    favoritesCount: 0
                }
            });
            fetchProductDetails();
        } else if (!open) {
            setProductDetails(null);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, product?.id]);

    const fetchProductDetails = async () => {
        if (!product || !token) return;

        setLoading(true);
        try {
            const response = await apiService.getProduct(product.id, token, true);
            console.log('Raw API response:', response);

            const data = response?.data || response;
            console.log('Extracted data:', data);

            const fetchedProduct = data?.product || data;
            console.log('Fetched product:', fetchedProduct);
            console.log('Stats from API:', fetchedProduct?.stats);

            // Ensure stats object exists with all required fields
            const stats = fetchedProduct?.stats ? {
                ordersCount: fetchedProduct.stats.ordersCount ?? 0,
                disputesCount: fetchedProduct.stats.disputesCount ?? 0,
                favoritesCount: fetchedProduct.stats.favoritesCount ?? 0
            } : {
                ordersCount: 0,
                disputesCount: 0,
                favoritesCount: 0
            };

            // Merge with initial product data to ensure all fields are present
            const updatedProduct: Product = {
                ...product,
                ...fetchedProduct,
                stats
            };

            console.log('Final product with stats:', updatedProduct);
            console.log('Stats object:', updatedProduct.stats);
            setProductDetails(updatedProduct);
        } catch (error: any) {
            console.error('Error fetching product details:', error);
            const errorMessage = error?.response?.data?.message || error?.message || 'Failed to load product details';
            toast.error(errorMessage);

            // Keep the initial product data even if stats fetch fails
            setProductDetails({
                ...product,
                stats: {
                    ordersCount: 0,
                    disputesCount: 0,
                    favoritesCount: 0
                }
            });
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteClick = () => {
        setIsDeleteDialogOpen(true);
    };

    const handleDeleteProduct = async () => {
        if (!product || !token) return;

        try {
            await apiService.deleteProduct(product.id, token);
            toast.success('Product deleted successfully');
            setIsDeleteDialogOpen(false);
            onProductDeleted?.(product.id);
            onClose();
        } catch (error: any) {
            console.error('Error deleting product:', error);
            toast.error(error.message || 'Failed to delete product');
        }
    };

    const handleUpdateClick = () => {
        setIsUpdateDialogOpen(true);
    };

    const handleProductUpdated = (updatedProduct: Product) => {
        setProductDetails(updatedProduct);
        setIsUpdateDialogOpen(false);
        onProductUpdated?.(updatedProduct);
        fetchProductDetails();
    };

    if (!productDetails || !productDetails.id) {
        console.log('Product details not available:', { productDetails, product });
        return null;
    }

    console.log('Rendering product details with stats:', productDetails.stats);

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

    return (
        <>
            <Sheet open={open} onOpenChange={onClose}>
                <SheetContent className="w-full sm:max-w-2xl overflow-y-auto px-6 py-8">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
                            <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                            <p className="text-muted-foreground text-lg">Loading product statistics...</p>
                        </div>
                    ) : (
                        <>
                            <SheetHeader className="mb-8 pb-6 border-b">
                                <SheetTitle className="text-2xl font-bold tracking-tight">{productDetails.name}</SheetTitle>
                                <SheetDescription className="text-base mt-2">Product Details & Statistics</SheetDescription>
                            </SheetHeader>

                            <div className="space-y-8">
                                {/* Product Image */}
                                <div className="aspect-video relative overflow-hidden rounded-xl shadow-lg border border-border">
                                    <ImageWithFallback
                                        src={(productDetails.imageUrls || productDetails.images) && (productDetails.imageUrls || productDetails.images)!.length > 0
                                            ? `${import.meta.env.VITE_GET_PRODUCT_IMAGE_API_URL}${(productDetails.imageUrls || productDetails.images)![0].id}`
                                            : ''}
                                        alt={productDetails.name}
                                        className="w-full h-full object-cover"
                                    />
                                    <Badge
                                        className={`absolute top-4 right-4 px-3 py-1.5 text-sm font-semibold shadow-md ${productDetails.availability === "AVAILABLE" ? "bg-green-600 hover:bg-green-700" :
                                            productDetails.availability === "LIMITED" ? "bg-yellow-600 hover:bg-yellow-700" :
                                                "bg-red-600 hover:bg-red-700"
                                            }`}
                                    >
                                        {productDetails.availability}
                                    </Badge>
                                </div>

                                {/* Price */}
                                <div className="bg-gradient-to-br from-primary/5 to-primary/10 dark:from-primary/10 dark:to-primary/5 rounded-xl p-6 border border-primary/20">
                                    <p className="text-4xl font-bold text-primary mb-1">
                                        ₦{(productDetails.price || 0).toLocaleString()}
                                    </p>
                                    {productDetails.unit && (
                                        <p className="text-base text-muted-foreground font-medium">per {productDetails.unit}</p>
                                    )}
                                </div>

                                {/* Statistics */}
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-950/30 dark:to-blue-900/20 p-6 rounded-xl text-center border border-blue-200/50 dark:border-blue-800/50 shadow-sm hover:shadow-md transition-shadow">
                                        <Package className="w-7 h-7 mx-auto mb-3 text-blue-600 dark:text-blue-400" />
                                        <p className="text-3xl font-bold text-blue-900 dark:text-blue-100 mb-1">
                                            {productDetails.stats?.ordersCount ?? 0}
                                        </p>
                                        <p className="text-xs font-medium text-blue-700 dark:text-blue-300 uppercase tracking-wide">
                                            Total Orders
                                        </p>
                                    </div>
                                    <div className="bg-gradient-to-br from-pink-50 to-pink-100/50 dark:from-pink-950/30 dark:to-pink-900/20 p-6 rounded-xl text-center border border-pink-200/50 dark:border-pink-800/50 shadow-sm hover:shadow-md transition-shadow">
                                        <Heart className="w-7 h-7 mx-auto mb-3 text-pink-600 dark:text-pink-400 fill-current" />
                                        <p className="text-3xl font-bold text-pink-900 dark:text-pink-100 mb-1">
                                            {productDetails.stats?.favoritesCount ?? 0}
                                        </p>
                                        <p className="text-xs font-medium text-pink-700 dark:text-pink-300 uppercase tracking-wide">
                                            Favorites
                                        </p>
                                    </div>
                                    <div className={`p-6 rounded-xl text-center border shadow-sm hover:shadow-md transition-shadow ${(productDetails.stats?.disputesCount ?? 0) > 0
                                        ? 'bg-gradient-to-br from-red-50 to-red-100/50 dark:from-red-950/30 dark:to-red-900/20 border-red-200/50 dark:border-red-800/50'
                                        : 'bg-gradient-to-br from-gray-50 to-gray-100/50 dark:from-gray-950/30 dark:to-gray-900/20 border-gray-200/50 dark:border-gray-800/50'
                                        }`}>
                                        <AlertTriangle className={`w-7 h-7 mx-auto mb-3 ${(productDetails.stats?.disputesCount ?? 0) > 0
                                            ? 'text-red-600 dark:text-red-400'
                                            : 'text-gray-400 dark:text-gray-500'
                                            }`} />
                                        <p className={`text-3xl font-bold mb-1 ${(productDetails.stats?.disputesCount ?? 0) > 0
                                            ? 'text-red-900 dark:text-red-100'
                                            : 'text-gray-600 dark:text-gray-400'
                                            }`}>
                                            {productDetails.stats?.disputesCount ?? 0}
                                        </p>
                                        <p className={`text-xs font-medium uppercase tracking-wide ${(productDetails.stats?.disputesCount ?? 0) > 0
                                            ? 'text-red-700 dark:text-red-300'
                                            : 'text-gray-500 dark:text-gray-500'
                                            }`}>
                                            Disputes
                                        </p>
                                    </div>
                                </div>

                                <Separator className="my-2" />

                                {/* Description */}
                                <div className="bg-muted/50 rounded-xl p-6 border border-border">
                                    <h3 className="font-semibold text-lg mb-3 text-foreground">Description</h3>
                                    <p className="text-muted-foreground leading-relaxed text-base">{productDetails.description}</p>
                                </div>

                                {/* Product Info */}
                                <div className="bg-muted/30 rounded-xl p-6 border border-border space-y-4">
                                    <h3 className="font-semibold text-lg mb-4 text-foreground">Product Information</h3>
                                    <div className="space-y-4">
                                        {productDetails.seller && (
                                            <div className="flex items-center text-base py-2">
                                                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 mr-3">
                                                    <User className="w-5 h-5 text-primary" />
                                                </div>
                                                <div className="flex-1">
                                                    <span className="font-medium text-foreground">Seller: </span>
                                                    <span className="text-muted-foreground">
                                                        {productDetails.seller.firstName} {productDetails.seller.surName || productDetails.seller.surname || ''}
                                                    </span>
                                                    {productDetails.sellerRating && (
                                                        <div className="flex items-center mt-1">
                                                            <Star className="w-4 h-4 fill-current text-yellow-500 mr-1" />
                                                            <span className="text-sm font-medium text-foreground">{productDetails.sellerRating}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {(productDetails.productLocation || productDetails.location) && (
                                            <div className="flex items-center text-base py-2">
                                                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 mr-3">
                                                    <MapPin className="w-5 h-5 text-primary" />
                                                </div>
                                                <div className="flex-1">
                                                    <span className="font-medium text-foreground">Location: </span>
                                                    <span className="text-muted-foreground">{productDetails.productLocation || productDetails.location}</span>
                                                </div>
                                            </div>
                                        )}

                                        {productDetails.createdAt && (
                                            <div className="flex items-center text-base py-2">
                                                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 mr-3">
                                                    <Clock className="w-5 h-5 text-primary" />
                                                </div>
                                                <div className="flex-1">
                                                    <span className="font-medium text-foreground">Posted: </span>
                                                    <span className="text-muted-foreground">{calculateTimePosted(productDetails.createdAt)}</span>
                                                </div>
                                            </div>
                                        )}

                                        {productDetails.expiresIn && (
                                            <div className="flex items-center text-base py-2">
                                                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 mr-3">
                                                    <Clock className="w-5 h-5 text-primary" />
                                                </div>
                                                <div className="flex-1">
                                                    <span className="font-medium text-foreground">Expires in: </span>
                                                    <span className="text-muted-foreground">{calculateExpiresIn(productDetails.expiresIn)}</span>
                                                </div>
                                            </div>
                                        )}

                                        {productDetails.quantity !== undefined && productDetails.unit && (
                                            <div className="flex items-center text-base py-2">
                                                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 mr-3">
                                                    <Package className="w-5 h-5 text-primary" />
                                                </div>
                                                <div className="flex-1">
                                                    <span className="font-medium text-foreground">Available Quantity: </span>
                                                    <span className="text-muted-foreground">{productDetails.quantity} {productDetails.unit}</span>
                                                </div>
                                            </div>
                                        )}

                                        {productDetails.category && (
                                            <div className="pt-2">
                                                <Badge variant="outline" className="text-sm px-3 py-1.5 font-medium">
                                                    {productDetails.category}
                                                </Badge>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Disputes Warning */}
                                {(productDetails.stats?.disputesCount ?? 0) > 0 && (
                                    <div className="bg-gradient-to-r from-red-50 to-red-100/50 dark:from-red-950/40 dark:to-red-900/20 border-2 border-red-300 dark:border-red-800 p-5 rounded-xl shadow-sm">
                                        <div className="flex items-start">
                                            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-red-500/20 mr-4 flex-shrink-0">
                                                <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
                                            </div>
                                            <div className="flex-1">
                                                <h4 className="font-semibold text-red-900 dark:text-red-100 mb-2 text-base">
                                                    Active Disputes
                                                </h4>
                                                <p className="text-sm text-red-700 dark:text-red-300 leading-relaxed">
                                                    This product has {productDetails.stats?.disputesCount ?? 0} active dispute(s).
                                                    Please resolve them in the Orders section.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Action Buttons */}
                                <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
                                    <Button
                                        variant="outline"
                                        className="flex-1 h-11 text-base font-medium"
                                        onClick={onClose}
                                    >
                                        Close
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="flex-1 h-11 text-base font-medium border-primary/20 hover:bg-primary/5"
                                        onClick={handleUpdateClick}
                                    >
                                        <Pencil className="w-4 h-4 mr-2" />
                                        Update Product
                                    </Button>
                                    <Button
                                        variant="destructive"
                                        className="flex-1 h-11 text-base font-medium"
                                        onClick={handleDeleteClick}
                                    >
                                        <Trash2 className="w-4 h-4 mr-2" />
                                        Delete
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                </SheetContent>
            </Sheet>

            {/* Update Dialog */}
            <Dialog open={isUpdateDialogOpen} onOpenChange={setIsUpdateDialogOpen}>
                <DialogContent className="max-w-xl">
                    {productDetails && (
                        <UpdateProductForm
                            product={productDetails as any}
                            onUpdateSuccess={handleProductUpdated as any}
                            onClose={() => {
                                setIsUpdateDialogOpen(false);
                            }}
                        />
                    )}
                </DialogContent>
            </Dialog>

            {/* Delete Dialog */}
            <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Are you sure you want to delete this product?</DialogTitle>
                        <DialogDescription>
                            This action cannot be undone. This will permanently delete the product from your list.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDeleteProduct}>
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

