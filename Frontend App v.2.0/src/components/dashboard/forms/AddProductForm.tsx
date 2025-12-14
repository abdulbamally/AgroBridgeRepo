import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";
import { Textarea } from "../../ui/textarea";
import { ArrowLeft, Upload, Loader2, X, CheckCircle, Download } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiService } from "@/lib/api";
import { toast } from "sonner";
import { ImageWithFallback } from "../../figma/ImageWithFallback";
import { Badge } from "../../ui/badge";

interface AddProductFormProps {
  onBack?: () => void;
  onSuccess?: (product: any) => void;
  onProductCreated?: () => void; // For MyProducts compatibility
}

const PRODUCT_CATEGORIES = [
  { value: "GRAINS", label: "Grains" },
  { value: "FRUITS", label: "Fruits" },
  { value: "VEGETABLES", label: "Vegetables" },
  { value: "SEEDS", label: "Seeds" },
  { value: "FERTILIZERS", label: "Fertilizers" },
  { value: "CHEMICALS", label: "Chemicals" },
  { value: "LIVESTOCK", label: "Livestock" },
  { value: "FEEDS", label: "Feeds" },
  { value: "MEDICINE", label: "Medicine" },
  { value: "FARM_TOOLS", label: "Farm Tools" },
  { value: "EQUIPMENT", label: "Equipment" },
  { value: "OTHER", label: "Other" },
];

const UNITS = [
  { value: "kg", label: "Kilogram (kg)" },
  { value: "g", label: "Gram (g)" },
  { value: "ton", label: "Ton" },
  { value: "bag", label: "Bag" },
  { value: "piece", label: "Piece" },
  { value: "litre", label: "Litre" },
  { value: "dozen", label: "Dozen" },
  { value: "carton", label: "Carton" },
];

export function AddProductForm({ onBack, onSuccess, onProductCreated }: AddProductFormProps) {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [showSuccessView, setShowSuccessView] = useState(false);
  const [createdProduct, setCreatedProduct] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    quantity: "",
    unit: "",
    category: "",
    productLocation: "",
    expiresIn: "",
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + images.length > 5) {
      toast.error("Maximum 5 images allowed");
      return;
    }

    const newImages = [...images, ...files];
    setImages(newImages);

    // Create previews
    const newPreviews = files.map((file) => URL.createObjectURL(file));
    setImagePreviews([...imagePreviews, ...newPreviews]);
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => {
      const newPreviews = [...prev];
      URL.revokeObjectURL(newPreviews[index]);
      return newPreviews.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) {
      toast.error("Please log in to add a product");
      return;
    }

    if (images.length === 0) {
      toast.error("Please upload at least one image");
      return;
    }

    setLoading(true);

    try {
      // Step 1: Upload images
      const imageIds: string[] = [];
      for (const image of images) {
        const formData = new FormData();
        formData.append("image", image);

        const uploadResponse = await apiService.uploadImage(formData, token);
        const imageId = uploadResponse?.data?.id || uploadResponse?.imageId;
        if (imageId) {
          imageIds.push(imageId);
        }
      }

      if (imageIds.length === 0) {
        throw new Error("Failed to upload images");
      }

      // Step 2: Create product
      const expiresInDate = new Date(formData.expiresIn);
      expiresInDate.setHours(23, 59, 59, 999); // Set to end of day

      const productData = {
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price),
        quantity: parseInt(formData.quantity),
        unit: formData.unit,
        category: formData.category,
        productLocation: formData.productLocation,
        expiresIn: expiresInDate.toISOString(),
        imageIds,
      };

      const response = await apiService.createProduct(productData, token);
      const product = response?.product || response?.data;

      toast.success("Product added successfully!");

      // Support both prop interfaces
      if (onProductCreated) {
        onProductCreated();
      } else if (onSuccess) {
        onSuccess(product);
      } else {
        // Show success view with product details
        setShowSuccessView(true);
        setCreatedProduct(product);
      }
    } catch (error: any) {
      console.error("Error adding product:", error);
      toast.error(error.message || "Failed to add product");
    } finally {
      setLoading(false);
    }
  };

  // Calculate minimum expiry date (today)
  const today = new Date().toISOString().split('T')[0];

  // Success view showing created product
  if (showSuccessView && createdProduct) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          {onBack && (
            <Button variant="ghost" onClick={onBack}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Market
            </Button>
          )}
          <h2 className="text-2xl font-bold">Product Added Successfully!</h2>
        </div>

        <Card className="border-green-500">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <CardTitle className="text-green-600">Product Created</CardTitle>
            </div>
            <CardDescription>
              Your product has been posted to the market
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Product Images */}
            <div>
              <Label className="text-sm font-semibold mb-2 block">Product Images</Label>
              {createdProduct.imageUrls && createdProduct.imageUrls.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {createdProduct.imageUrls.map((img: any, index: number) => (
                    <div key={img.id || index} className="relative group">
                      <div className="aspect-video relative overflow-hidden rounded-lg border">
                        <ImageWithFallback
                          src={`${import.meta.env.VITE_GET_PRODUCT_IMAGE_API_URL}${img.id}`}
                          alt={`${createdProduct.name} - Image ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <a
                          href={`${import.meta.env.VITE_GET_PRODUCT_IMAGE_API_URL}${img.id}`}
                          download
                          className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                        >
                          <Button
                            variant="secondary"
                            size="sm"
                            className="gap-2"
                            onClick={(e) => {
                              e.preventDefault();
                              const link = document.createElement('a');
                              link.href = `${import.meta.env.VITE_GET_PRODUCT_IMAGE_API_URL}${img.id}`;
                              link.download = `${createdProduct.name}-${index + 1}.jpg`;
                              link.click();
                            }}
                          >
                            <Download className="w-4 h-4" />
                            Download
                          </Button>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="aspect-video relative overflow-hidden rounded-lg border">
                  <ImageWithFallback
                    src=""
                    alt={`${createdProduct.name} - No image`}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            {/* Product Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-semibold mb-1 block">Product Name</Label>
                <p className="text-lg font-medium">{createdProduct.name}</p>
              </div>
              <div>
                <Label className="text-sm font-semibold mb-1 block">Category</Label>
                <Badge variant="outline">{createdProduct.category}</Badge>
              </div>
              <div>
                <Label className="text-sm font-semibold mb-1 block">Price</Label>
                <p className="text-lg font-bold text-primary">
                  ₦{Number(createdProduct.price).toLocaleString()}
                </p>
              </div>
              <div>
                <Label className="text-sm font-semibold mb-1 block">Quantity</Label>
                <p className="text-lg">
                  {createdProduct.quantity} {createdProduct.unit}
                </p>
              </div>
              <div>
                <Label className="text-sm font-semibold mb-1 block">Location</Label>
                <p className="text-lg">{createdProduct.productLocation}</p>
              </div>
              <div>
                <Label className="text-sm font-semibold mb-1 block">Status</Label>
                <Badge className="bg-green-600">{createdProduct.availability || 'IN_STOCK'}</Badge>
              </div>
            </div>

            {createdProduct.description && (
              <div>
                <Label className="text-sm font-semibold mb-1 block">Description</Label>
                <p className="text-muted-foreground">{createdProduct.description}</p>
              </div>
            )}

            <div className="flex gap-4 pt-4">
              {onBack && (
                <Button onClick={onBack} className="flex-1">
                  Back to Market
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => {
                  setShowSuccessView(false);
                  setCreatedProduct(null);
                  setImages([]);
                  setImagePreviews([]);
                  setFormData({
                    name: "",
                    description: "",
                    price: "",
                    quantity: "",
                    unit: "",
                    category: "",
                    productLocation: "",
                    expiresIn: "",
                  });
                }}
                className="flex-1"
              >
                Add Another Product
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        {onBack && (
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Market
          </Button>
        )}
        <h2 className="text-2xl font-bold">Add New Product/Service</h2>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Product Information</CardTitle>
          <CardDescription>
            Fill in the details to list your product on the market
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="name">Product Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="e.g., Fresh Tomatoes"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange("description", e.target.value)}
                  placeholder="Describe your product..."
                  rows={4}
                  required
                  minLength={10}
                />
              </div>

              <div>
                <Label htmlFor="category">Category *</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => handleInputChange("category", value)}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="productLocation">Location *</Label>
                <Input
                  id="productLocation"
                  value={formData.productLocation}
                  onChange={(e) => handleInputChange("productLocation", e.target.value)}
                  placeholder="e.g., Lagos, Nigeria"
                  required
                />
              </div>

              <div>
                <Label htmlFor="price">Price (₦) *</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={(e) => handleInputChange("price", e.target.value)}
                  placeholder="0.00"
                  required
                />
              </div>

              <div>
                <Label htmlFor="quantity">Quantity *</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={formData.quantity}
                  onChange={(e) => handleInputChange("quantity", e.target.value)}
                  placeholder="0"
                  required
                />
              </div>

              <div>
                <Label htmlFor="unit">Unit *</Label>
                <Select
                  value={formData.unit}
                  onValueChange={(value) => handleInputChange("unit", value)}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select unit" />
                  </SelectTrigger>
                  <SelectContent>
                    {UNITS.map((unit) => (
                      <SelectItem key={unit.value} value={unit.value}>
                        {unit.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="expiresIn">Expiry Date *</Label>
                <Input
                  id="expiresIn"
                  type="date"
                  min={today}
                  value={formData.expiresIn}
                  onChange={(e) => handleInputChange("expiresIn", e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Image Upload */}
            <div>
              <Label>Product Images * (Max 5)</Label>
              <div className="mt-2 space-y-4">
                <div className="flex items-center gap-4">
                  <Input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    className="hidden"
                    id="image-upload"
                    disabled={images.length >= 5}
                  />
                  <Label
                    htmlFor="image-upload"
                    className="cursor-pointer flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-accent"
                  >
                    <Upload className="w-4 h-4" />
                    Upload Images
                  </Label>
                  <span className="text-sm text-muted-foreground">
                    {images.length}/5 images
                  </span>
                </div>

                {imagePreviews.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {imagePreviews.map((preview, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={preview}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-32 object-cover rounded-md"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeImage(index)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Submit Buttons */}
            <div className="flex gap-4 pt-4">
              {onBack && (
                <Button type="button" variant="outline" onClick={onBack}>
                  Cancel
                </Button>
              )}
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Add Product
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
