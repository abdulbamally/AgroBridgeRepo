// src/components/dashboard/MyProducts.tsx

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Plus, Package, Pencil, Trash2, MapPin, Clock, Star, User as UserIcon } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { AddProductForm } from "../forms/AddProductForm";
import { Badge } from "../../ui/badge";
import { ImageWithFallback } from "../../figma/ImageWithFallback";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import UpdateProductForm from "../forms/updateProductForm";
import { apiService } from "@/lib/api";
import { MyProductDetailsSheet, Product } from "./MyProductDetailsSheet";

type Page = "overview" | "addProduct";

export function MyProducts() {
    const { userProfile, loading: authLoading, token } = useAuth();
    const [currentPage, setCurrentPage] = useState<Page>("overview");
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [productIdToDelete, setProductIdToDelete] = useState<string | null>(null);

    // State for the update modal
    const [isUpdateDialogOpen, setIsUpdateDialogOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);

    // State for product details sheet
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [productSheetOpen, setProductSheetOpen] = useState(false);

    const fetchMyProducts = async () => {
        setIsLoading(true);
        setError(null);
        if (!userProfile || !token) {
            setIsLoading(false);
            return;
        }

        try {
            const response = await apiService.getMyProducts(token);
            const data = response?.data || response;
            console.log("Fetch products response:", data.products);
            setProducts(Array.isArray(data.products) ? data.products : []);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch products.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (!authLoading) {
            fetchMyProducts();
        }
    }, [authLoading]);

    const handleNavigate = (page: Page) => {
        setCurrentPage(page);
    };

    const handleProductCreated = () => {
        fetchMyProducts();
        handleNavigate("overview");
    };

    // const handleDeleteProduct = async (productId: string) => {
    //     if (!window.confirm('Are you sure you want to delete this product?')) {
    //         return;
    //     }
    //     try {
    //         const response = await fetch(`/api/products/${productId}`, {
    //             method: 'DELETE',
    //             headers: {
    //                 'Authorization': `Bearer ${token}`
    //             }
    //         });
    //         if (!response.ok) {
    //             const errorData = await response.json();
    //             throw new Error(errorData.message || 'Failed to delete product.');
    //         }
    //         setProducts(prevProducts => prevProducts.filter(p => p.id !== productId));
    //         console.log("Product deleted successfully.");
    //     } catch (err: any) {
    //         setError(err.message);
    //     }
    // };

    const handleDeleteClick = (productId: string) => {
        setProductIdToDelete(productId);
        setIsDeleteDialogOpen(true);
    };

    const handleDeleteProduct = async () => {
        if (!productIdToDelete || !token) {
            return;
        }

        try {
            await apiService.deleteProduct(productIdToDelete, token);
            // Filter out the deleted product from the state
            setProducts(prevProducts => prevProducts.filter(p => p.id !== productIdToDelete));
            console.log("Product deleted successfully.");
        } catch (err: any) {
            setError(err.message || 'Failed to delete product.');
        } finally {
            setIsDeleteDialogOpen(false);
            setProductIdToDelete(null);
        }
    };

    const handleUpdateClick = (product: Product) => {
        setEditingProduct(product);
        setIsUpdateDialogOpen(true);
    };

    const handleProductUpdated = (updatedProduct: Product) => {
        setProducts(prevProducts =>
            prevProducts.map(p => (p.id === updatedProduct.id ? updatedProduct : p))
        );
        setIsUpdateDialogOpen(false);
        setEditingProduct(null);
    };

    const calculateTimePosted = (createdAt: string) => {
        const now = new Date();
        const created = new Date(createdAt);
        const diffInMinutes = Math.floor((now.getTime() - created.getTime()) / (1000 * 60));
        if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;
        const diffInHours = Math.floor(diffInMinutes / 60);
        if (diffInHours < 24) return `${diffInHours} hours ago`;
        const diffInDays = Math.floor(diffInHours / 24);
        return `${diffInDays} days ago`;
    };

    const calculateExpiresIn = (expiresIn: string) => {
        const now = new Date();
        const expires = new Date(expiresIn);
        const diffInDays = Math.floor((expires.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (diffInDays < 0) return 'Expired';
        return `${diffInDays} days`;
    };

    function ProductOverviewPage() {
        if (isLoading || authLoading) {
            return (
                <div className="p-6 text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                    <p className="mt-2 text-muted-foreground">Loading products...</p>
                </div>
            );
        }

        if (error) {
            return (
                <div className="p-6 text-center text-destructive">
                    <p>Error: {error}</p>
                    <Button onClick={fetchMyProducts} className="mt-4">Try Again</Button>
                </div>
            );
        }

        if (products.length === 0) {
            return (
                <div className="p-6 space-y-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-2xl font-bold">My Products</h2>
                            <p className="text-muted-foreground">Manage your listed products and services</p>
                        </div>
                        <Button onClick={() => handleNavigate("addProduct")}>
                            <Plus className="w-4 h-4 mr-2" />
                            Add Product
                        </Button>
                    </div>

                    <div className="text-center py-12">
                        <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                        <h3 className="text-lg font-semibold mb-2">No Products Listed</h3>
                        <p className="text-muted-foreground mb-4">
                            Start selling by adding your first product to the marketplace.
                        </p>
                        <Button onClick={() => handleNavigate("addProduct")}>
                            <Plus className="w-4 h-4 mr-2" />
                            Add Your First Product
                        </Button>
                    </div>
                </div>
            );
        }

        return (
            <div className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold">My Products</h2>
                        <p className="text-muted-foreground">Manage your listed products and services</p>
                    </div>
                    <Button onClick={() => handleNavigate("addProduct")}>
                        <Plus className="w-4 h-4 mr-2" />
                        Add Product
                    </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-6">
                    {products.map(product => (
                        <Card
                            key={product.id}
                            className="overflow-hidden hover:shadow-lg transition-shadow transform transition-transform duration-300 hover:scale-110 cursor-pointer"
                            onClick={() => {
                                setSelectedProduct(product);
                                setProductSheetOpen(true);
                            }}
                        >
                            <div className="aspect-video relative overflow-hidden">
                                <ImageWithFallback
                                    src={(product.imageUrls || product.images) && (product.imageUrls || product.images)!.length > 0
                                        ? `${import.meta.env.VITE_GET_PRODUCT_IMAGE_API_URL}${(product.imageUrls || product.images)![0].id}`
                                        : '../../asssets/images/corn.jpg'}
                                    alt={product.name}
                                    className="w-full h-full object-cover"
                                />
                                <Badge
                                    className={`absolute top-2 right-2 ${product.availability === "AVAILABLE" ? "bg-green-600" :
                                        product.availability === "LIMITED" ? "bg-yellow-600" :
                                            "bg-red-600"
                                        }`}
                                >
                                    {product.availability}
                                </Badge>
                            </div>

                            <CardHeader className="pb-3">
                                <div className="flex items-start justify-between">
                                    <CardTitle className="text-lg">{product.name}</CardTitle>
                                    <div className="text-right">
                                        <p className="font-bold text-primary">₦{product.price.toLocaleString()}</p>
                                    </div>
                                </div>
                            </CardHeader>

                            <CardContent className="pt-0 space-y-3">
                                <CardDescription className="line-clamp-2">
                                    {product.description}
                                </CardDescription>

                                <div className="space-y-2 text-sm text-muted-foreground">
                                    <div className="flex items-center">
                                        <UserIcon className="w-4 h-4 mr-2" />
                                        <span>{`${product.seller.firstName} ${product.seller.surName || product.seller.surname || ''}`}</span>
                                        {product.sellerRating && (
                                            <div className="flex items-center ml-2">
                                                <Star className="w-3 h-3 fill-current text-yellow-500" />
                                                <span className="ml-1">{product.sellerRating}</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex items-center">
                                        <MapPin className="w-4 h-4 mr-2" />
                                        <span>{product.productLocation || product.location || 'N/A'}</span>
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
                                            {product._count?.orderItems || 0} orders
                                        </span>
                                    </div>
                                </div>

                                <div className="flex gap-2 pt-2" onClick={(e) => e.stopPropagation()}>
                                    <Button variant="outline" size="sm" className="flex-1" onClick={() => handleUpdateClick(product)}>
                                        <Pencil className="w-4 h-4 mr-2" />
                                        Update
                                    </Button>
                                    <Button variant="destructive" size="sm" className="flex-1" onClick={() => handleDeleteClick(product.id)}>
                                        <Trash2 className="w-4 h-4 mr-2" />
                                        Delete
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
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
                    <Dialog open={isUpdateDialogOpen} onOpenChange={setIsUpdateDialogOpen}>
                        <DialogContent className="max-w-xl">
                            {editingProduct && (
                                <UpdateProductForm
                                    product={editingProduct as any}
                                    onUpdateSuccess={handleProductUpdated as any}
                                    onClose={() => {
                                        setIsUpdateDialogOpen(false);
                                        setEditingProduct(null);
                                    }}
                                />
                            )}
                        </DialogContent>
                    </Dialog>

                    {/* Product Details Sheet */}
                    <MyProductDetailsSheet
                        product={selectedProduct}
                        open={productSheetOpen}
                        onClose={() => {
                            setProductSheetOpen(false);
                            setSelectedProduct(null);
                        }}
                        onProductUpdated={(updatedProduct) => {
                            setProducts(prevProducts =>
                                prevProducts.map(p => (p.id === updatedProduct.id ? updatedProduct : p))
                            );
                        }}
                        onProductDeleted={(productId) => {
                            setProducts(prevProducts => prevProducts.filter(p => p.id !== productId));
                        }}
                    />
                </div>
            </div>
        );
    }

    function renderPage() {
        switch (currentPage) {
            case "overview":
                return <ProductOverviewPage />;
            case "addProduct":
                return <AddProductForm onProductCreated={handleProductCreated} />;
            default:
                return <ProductOverviewPage />;
        }
    }

    return (
        <div>
            {renderPage()}
        </div>
    );
}