// src/components/dashboard/forms/UpdateProductForm.tsx
import React, { useState, useEffect } from 'react';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

interface Product {
    id: string;
    name: string;
    description: string;
    price: number;
    availability: string;
    location?: string;
    productLocation?: string;
    expiresIn: string;
    images?: { id: string }[];
    imageUrls?: { id: string }[];
    seller: { firstName: string; surname?: string; surName?: string };
    sellerRating?: number;
    createdAt: string;
    _count?: {
        orderItems: number;
    };
}

interface UpdateProductFormProps {
    product: Product;
    onUpdateSuccess: (updatedProduct: Product) => void;
    onClose: () => void;
}

const UpdateProductForm: React.FC<UpdateProductFormProps> = ({ product, onUpdateSuccess, onClose }) => {
    const { user, token } = useAuth();
    const [formData, setFormData] = useState({
        name: product.name,
        description: product.description,
        price: product.price,
        location: product.location || product.productLocation || '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    };

    const handleUpdateProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        if (!token) {
            setError("Authentication token not found.");
            setIsLoading(false);
            return;
        }

        try {
            const response = await fetch(`${import.meta.env.VITE_UPDATE_PRODUCT_API_URL}/${product.id}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify(formData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to update product.');
            }

            const updatedProduct = await response.json();
            onUpdateSuccess(updatedProduct); // Notify parent to update the list
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card className="shadow-none border-none">
            <DialogHeader>
                <DialogTitle>Update Product</DialogTitle>
                <DialogDescription>
                    Fill out the form below to update your product details.
                </DialogDescription>
            </DialogHeader>
            <div className="p-4 pt-6">
                <form onSubmit={handleUpdateProduct} className='space-y-4'>
                    <div>
                        <Label htmlFor="name">Product Name</Label>
                        <Input
                            id="name"
                            value={formData.name}
                            onChange={handleInputChange}
                            required
                        />
                    </div>
                    <div>
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            value={formData.description}
                            onChange={handleInputChange}
                            required
                        />
                    </div>
                    <div>
                        <Label htmlFor="price">Price (₦)</Label>
                        <Input
                            id="price"
                            type="number"
                            value={formData.price}
                            onChange={handleInputChange}
                            required
                        />
                    </div>
                    <div>
                        <Label htmlFor="location">Location</Label>
                        <Input
                            id="location"
                            value={formData.location}
                            onChange={handleInputChange}
                            required
                        />
                    </div>

                    {error && <div className="text-destructive text-sm mt-4">{error}</div>}

                    <div className='flex justify-end'>
                        <Button type='submit' disabled={isLoading}>
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {isLoading ? "Updating..." : "Save Changes"}
                        </Button>
                    </div>
                </form>
            </div>
        </Card>
    );
};

export default UpdateProductForm;