import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Badge } from "../../ui/badge";
import { Separator } from "../../ui/separator";
import { RadioGroup, RadioGroupItem } from "../../ui/radio-group";
import { ImageWithFallback } from "../../figma/ImageWithFallback";
import { ArrowLeft, Trash2, CreditCard, Wallet, Loader2, CheckCircle } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { apiService } from "@/lib/api";
import { toast } from "sonner";

type PaymentMethod = "wallet" | "card";

export function Checkout() {
  const { items, removeFromCart, updateQuantity, clearCart, getTotalPrice } = useCart();
  const { token, userProfile } = useAuth();
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("wallet");
  const [shippingAddress, setShippingAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);

  useEffect(() => {
    if (items.length === 0) {
      navigate('/dashboard/market');
    }
  }, [items, navigate]);

  // Fetch wallet balance
  useEffect(() => {
    const fetchWalletBalance = async () => {
      if (!token || !userProfile) return;
      
      try {
        const response = await apiService.getUserWallet(userProfile.id, token);
        const balance = response?.data?.Balance || response?.Balance || 0;
        setWalletBalance(Number(balance));
      } catch (error) {
        console.error("Error fetching wallet balance:", error);
      }
    };

    if (token && userProfile) {
      fetchWalletBalance();
    }
  }, [token, userProfile]);

  const handleCheckout = async () => {
    if (!token || !userProfile) {
      toast.error("Please log in to checkout");
      return;
    }

    if (!shippingAddress.trim()) {
      toast.error("Please provide a shipping address");
      return;
    }

    if (paymentMethod === "wallet" && walletBalance !== null && getTotalPrice() > walletBalance) {
      toast.error("Insufficient wallet balance");
      return;
    }

    setLoading(true);

    try {
      // Prepare all items for checkout (backend will group by seller)
      const orderItems = items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      }));

      const orderData = {
        buyerId: userProfile.id,
        items: orderItems,
        deliveryFee: 0, // Can be calculated based on distance
        shippingAddress,
        paymentMethod,
      };

      const response = await apiService.checkout(orderData, token);
      
      if (response?.success) {
        toast.success(`Order placed successfully! ${response.data?.orders?.length || 1} order(s) created.`);
        clearCart();
        navigate('/dashboard/orders');
      } else {
        throw new Error(response?.message || "Failed to process checkout");
      }
    } catch (error: any) {
      console.error("Checkout error:", error);
      toast.error(error.message || "Failed to process checkout");
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return null;
  }

  // Group items by seller for display
  const itemsBySeller = items.reduce((acc, item) => {
    if (!acc[item.sellerId]) {
      acc[item.sellerId] = {
        sellerName: item.sellerName,
        items: [],
      };
    }
    acc[item.sellerId].items.push(item);
    return acc;
  }, {} as Record<string, { sellerName: string; items: typeof items }>);

  const totalPrice = getTotalPrice();
  const deliveryFee = 0; // Can be calculated
  const grandTotal = totalPrice + deliveryFee;

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate('/dashboard/market')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Market
        </Button>
        <h2 className="text-2xl font-bold">Checkout</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order Summary */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(itemsBySeller).map(([sellerId, { sellerName, items: sellerItems }]) => (
                <div key={sellerId} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Seller: {sellerName}</h3>
                  </div>
                  {sellerItems.map((item) => (
                    <div key={item.productId} className="flex gap-4 p-4 border rounded-lg">
                      {item.productImage && (
                        <div className="w-20 h-20 flex-shrink-0">
                          <ImageWithFallback
                            src={`${import.meta.env.VITE_GET_PRODUCT_IMAGE_API_URL}${item.productImage}`}
                            alt={item.productName}
                            className="w-full h-full object-cover rounded"
                          />
                        </div>
                      )}
                      <div className="flex-1">
                        <h4 className="font-medium">{item.productName}</h4>
                        <p className="text-sm text-muted-foreground">
                          {item.quantity} {item.unit} × ₦{item.price.toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-bold">₦{(item.price * item.quantity).toLocaleString()}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeFromCart(item.productId)}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Shipping Address */}
          <Card>
            <CardHeader>
              <CardTitle>Shipping Address</CardTitle>
            </CardHeader>
            <CardContent>
              <Label htmlFor="address">Delivery Address *</Label>
              <Input
                id="address"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Enter your delivery address"
                className="mt-2"
                required
              />
            </CardContent>
          </Card>
        </div>

        {/* Payment & Total */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Payment Method</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as PaymentMethod)}>
                <div className="flex items-center space-x-2 p-3 border rounded-lg mb-2">
                  <RadioGroupItem value="wallet" id="wallet" />
                  <Label htmlFor="wallet" className="flex-1 cursor-pointer flex items-center gap-2">
                    <Wallet className="w-4 h-4" />
                    <span>Wallet</span>
                    {walletBalance !== null && (
                      <Badge variant="outline" className="ml-auto">
                        ₦{walletBalance.toLocaleString()}
                      </Badge>
                    )}
                  </Label>
                </div>
                <div className="flex items-center space-x-2 p-3 border rounded-lg">
                  <RadioGroupItem value="card" id="card" />
                  <Label htmlFor="card" className="flex-1 cursor-pointer flex items-center gap-2">
                    <CreditCard className="w-4 h-4" />
                    <span>Credit Card</span>
                  </Label>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Order Total</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span>Subtotal</span>
                <span>₦{totalPrice.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Delivery Fee</span>
                <span>₦{deliveryFee.toLocaleString()}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span className="text-primary">₦{grandTotal.toLocaleString()}</span>
              </div>

              {paymentMethod === "wallet" && walletBalance !== null && (
                <div className="pt-2">
                  {grandTotal > walletBalance ? (
                    <p className="text-sm text-destructive">
                      Insufficient balance. Need ₦{(grandTotal - walletBalance).toLocaleString()} more
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Balance after payment: ₦{(walletBalance - grandTotal).toLocaleString()}
                    </p>
                  )}
                </div>
              )}

              <Button
                className="w-full mt-4"
                onClick={handleCheckout}
                disabled={loading || !shippingAddress.trim() || (paymentMethod === "wallet" && walletBalance !== null && grandTotal > walletBalance)}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Complete Checkout
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

