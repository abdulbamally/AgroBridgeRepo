import { useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../../ui/sheet";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Badge } from "../../ui/badge";
import { Separator } from "../../ui/separator";
import { ImageWithFallback } from "../../figma/ImageWithFallback";
import { MapPin, User, Star, Clock, ShoppingCart, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { toast } from "sonner";

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  productLocation: string;
  availability: string;
  createdAt: string;
  expiresIn: string;
  sellerRating: number;
  seller: {
    id: string;
    firstName: string;
    surName: string;
  };
  imageUrls: { id: string }[];
  quantity: number;
  unit: string;
  category?: string;
}

interface ProductDetailsSheetProps {
  product: Product | null;
  open: boolean;
  onClose: () => void;
}

export function ProductDetailsSheet({ product, open, onClose }: ProductDetailsSheetProps) {
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const handleAddToCart = () => {
    if (quantity < 1) {
      toast.error("Quantity must be at least 1");
      return;
    }

    if (quantity > product.quantity) {
      toast.error(`Only ${product.quantity} ${product.unit} available`);
      return;
    }

    if (!product.seller.id) {
      toast.error("Seller information is missing");
      return;
    }

    addToCart({
      productId: product.id,
      productName: product.name,
      productImage: product.imageUrls?.[0]?.id,
      price: product.price,
      quantity,
      sellerId: product.seller.id,
      sellerName: `${product.seller.firstName} ${product.seller.surName}`,
      unit: product.unit,
    });

    toast.success("Product added to cart!");
    setQuantity(1);
  };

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

  const totalPrice = product.price * quantity;

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-1/2 sm:max-w-2xl overflow-y-auto m-0.5 p-4 pb-10">
        <SheetHeader>
          <SheetTitle className="text-3xl">{product.name}</SheetTitle>
          <SheetDescription>Product Details</SheetDescription>
        </SheetHeader>

        <div className="mt-1 space-y-6">
          {/* Product Image */}
          <div className="aspect-video relative overflow-hidden rounded-lg">
            <ImageWithFallback
              src={product.imageUrls && product.imageUrls.length > 0
                ? `${import.meta.env.VITE_GET_PRODUCT_IMAGE_API_URL}${product.imageUrls[0].id}`
                : ''}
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

          {/* Price */}
          <div>
            <p className="text-3xl font-bold text-primary">₦{product.price.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground">per {product.unit}</p>
          </div>

          <Separator />

          {/* Description */}
          <div>
            <h3 className="font-semibold mb-2 text-2xl">Description</h3>
            <p className="text-muted-foreground">{product.description}</p>
          </div>

          {/* Product Info */}
          <div className="space-y-3">
            <div className="flex items-center text-sm">
              <User className="w-4 h-4 mr-2 text-muted-foreground" />
              <span className="font-medium">Seller:</span>
              <span className="ml-2">{product.seller.firstName} {product.seller.surName}</span>
              <div className="flex items-center ml-2">
                <Star className="w-3 h-3 fill-current text-yellow-500" />
                <span className="ml-1">{product.sellerRating}</span>
              </div>
            </div>

            <div className="flex items-center text-sm">
              <MapPin className="w-4 h-4 mr-2 text-muted-foreground" />
              <span className="font-medium">Location:</span>
              <span className="ml-2">{product.productLocation}</span>
            </div>

            <div className="flex items-center text-sm">
              <Clock className="w-4 h-4 mr-2 text-muted-foreground" />
              <span className="font-medium">Posted:</span>
              <span className="ml-2">{calculateTimePosted(product.createdAt)}</span>
            </div>

            <div className="flex items-center text-sm">
              <span className="font-medium">Expires in:</span>
              <span className="ml-2">{calculateExpiresIn(product.expiresIn)}</span>
            </div>

            {product.category && (
              <div>
                <Badge variant="outline">{product.category}</Badge>
              </div>
            )}
          </div>

          <Separator />

          {/* Quantity Selection */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="quantity">Quantity ({product.unit})</Label>
              <div className="flex items-center gap-4 mt-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  <X className="w-4 h-4" />
                </Button>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  max={product.quantity}
                  value={quantity}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 1;
                    setQuantity(Math.max(1, Math.min(val, product.quantity)));
                  }}
                  className="w-24 text-center"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.min(product.quantity, quantity + 1))}
                  disabled={quantity >= product.quantity}
                >
                  +
                </Button>
                <span className="text-sm text-muted-foreground">
                  Available: {product.quantity} {product.unit}
                </span>
              </div>
            </div>

            {/* Total Price */}
            <div className="bg-blue-300 p-4 rounded-lg border-1 border-blue-700">
              <div className="flex justify-between items-center">
                <span className="font-medium">Total Price:</span>
                <span className="text-2xl font-bold text-primary">
                  ₦{totalPrice.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-4">
            <Button
              variant="outline"
              className="flex-1"
              onClick={onClose}
            >
              Close
            </Button>
            <Button
              className="flex-1"
              onClick={handleAddToCart}
              disabled={product.availability === "UNAVAILABLE" || quantity > product.quantity}
            >
              <ShoppingCart className="w-4 h-4 mr-2" />
              Add to Cart
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}


