// src/controllers/product.controller.ts

import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { UserRole, ProductCategory } from '@prisma/client';
import { CustomRequest } from '../middlewares/authenticateToken';
import { z } from 'zod';

// Validation schema for product creation
const productCreationSchema = z.object({
  name: z.string().min(1, 'Product name is required').max(100, 'Product name too long'),
  description: z.string().min(10, 'Description must be at least 10 characters').max(1000, 'Description too long'),
  price: z.number().positive('Price must be positive'),
  productLocation: z.string().min(1, 'Product location is required'),
  quantity: z.number().int().positive('Quantity must be a positive integer'),
  unit: z.string().min(1, 'Unit is required'),
  expiresIn: z.string().datetime('Invalid expiry date format'),
  category: z.nativeEnum(ProductCategory, { error: 'Invalid product category' }),
  imageIds: z.array(z.string().uuid('Invalid image ID')).min(1, 'At least one image is required'),
});

// --- Helper to check if a category is a 'crop' category ---
const isFarmProduceCategory = (category: ProductCategory): boolean => {
  const farmProduceCategories: ProductCategory[] = [
    ProductCategory.GRAINS,
    ProductCategory.FRUITS,
    ProductCategory.VEGETABLES,
    ProductCategory.SEEDS,
  ];
  return (farmProduceCategories as any[]).includes(category);
};

// --- Helper to check if a category is a 'livestock' category ---
const isLivestockCategory = (category: ProductCategory): boolean => {
  return category === ProductCategory.LIVESTOCK;
};

// --- Helper to check if a category is a 'supplier' category (inputs) ---
const isSupplierCategory = (category: ProductCategory): boolean => {
  const supplierCategories: ProductCategory[] = [
    ProductCategory.FEEDS,
    ProductCategory.MEDICINE,
    ProductCategory.FARM_TOOLS,
    ProductCategory.EQUIPMENT,
    ProductCategory.CHEMICALS,
    ProductCategory.FERTILIZERS,
    ProductCategory.OTHER,
  ];
  return (supplierCategories as any[]).includes(category);
};


// --- Create Product --
export const createProduct = async (req: CustomRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required to create a product.' });
  }


  // ✅ Validate input using Zod schema
  const validatedData = productCreationSchema.parse(req.body);

  const {
    name,
    description,
    price,
    productLocation,
    quantity,
    unit,
    expiresIn,
    category,
    imageIds
  } = validatedData;

  try {
    if (req.user.role === UserRole.FARMER) {
      if (!isFarmProduceCategory(category) && !isLivestockCategory(category)) {
        return res.status(403).json({ message: 'Farmers can only create farm produce or livestock products.' });
      }
    } else if (req.user.role === UserRole.SUPPLIER) {
      if (!isSupplierCategory(category)) {
        return res.status(403).json({ message: 'Suppliers can only create farm input products.' });
      }
    }

    const sellerRating = await prisma.user.findUnique({
      where: {
        id: req.user.id
      }
    });

    const product = await prisma.product.create({
      data: {
        name,
        description,
        category: category,
        price,
        productLocation,
        quantity,
        unit,
        availability: 'IN_STOCK',
        expiresIn: new Date(expiresIn),
        sellerRating: sellerRating?.rating,
        sellerId: req.user.id,
        imageUrls: {
          connect: imageIds.map((id: string) => ({ id }))
        }
      },
    });

    // Mark images as active after the product is successfully created
    await prisma.images.updateMany({
      where: { id: { in: imageIds } },
      data: { isActive: true },
    });

    res.status(201).json({ message: 'Product created successfully!', product });
  } catch (error: any) {
    console.error('Error creating product:', error);

    // Handle Zod validation errors
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Invalid input data',
        errors: error.issues.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }))
      });
    }

    res.status(500).json({ message: 'Failed to create product.', error: error.message });
  }

};

export const getMyProducts = async (req: CustomRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  try {
    const products = await prisma.product.findMany({
      where: {
        sellerId: req.user.id,
      },
      include: {
        seller: {
          select: {
            firstName: true,
            surName: true,
            email: true,
            rating: true,
          }
        },
        imageUrls: {
          select: {
            id: true,
          }
        },
        _count: {
          select: {
            orderItems: true,
          }
        }
      },
      orderBy: {
        createdAt: 'desc',
      }
    });
    console.log(products)
    res.status(200).json({ products });
  } catch (error: any) {
    console.error('Error fetching user products:', error);
    res.status(500).json({ message: 'Failed to fetch user products.', error: error.message });
  }
};



// --- Get All Products (Public, with optional filtering and pagination) ---
export const getProducts = async (req: Request, res: Response) => {
  const { category, marketType, page = '1', limit = '10' } = req.query;

  const pageNumber = parseInt(page as string, 10);
  const limitNumber = parseInt(limit as string, 10);

  // Validate pagination parameters
  if (isNaN(pageNumber) || pageNumber < 1 || isNaN(limitNumber) || limitNumber < 1) {
    return res.status(400).json({ message: 'Invalid page or limit parameter. Must be a positive integer.' });
  }

  const skip = (pageNumber - 1) * limitNumber;

  let whereClause: any = {};

  if (category && Object.values(ProductCategory).includes(category as ProductCategory)) {
    whereClause.category = category as ProductCategory;
  } else if (marketType) {
    switch (marketType) {
      case 'CROPS':
        whereClause.category = {
          in: [
            ProductCategory.GRAINS,
            ProductCategory.FRUITS,
            ProductCategory.VEGETABLES,
            ProductCategory.SEEDS
          ]
        };
        break;
      case 'LIVESTOCK':
        whereClause.category = ProductCategory.LIVESTOCK;
        break;
      case 'SUPPLIES':
        whereClause.category = {
          in: [
            ProductCategory.FEEDS,
            ProductCategory.MEDICINE,
            ProductCategory.FARM_TOOLS,
            ProductCategory.EQUIPMENT,
            ProductCategory.CHEMICALS,
            ProductCategory.FERTILIZERS,
            ProductCategory.OTHER
          ]
        };
        break;
      case 'ALL':
      default:
        break;
    }
  }

  try {
    // Get total count of products matching the criteria for pagination metadata
    const totalCount = await prisma.product.count({ where: whereClause });

    const products = await prisma.product.findMany({
      skip,
      take: limitNumber,
      where: whereClause,

      select: {
        id: true,
        orderCount: true,
        productLocation: true,
        name: true,
        description: true,
        price: true,
        quantity: true,
        unit: true,
        sellerRating: true,
        availability: true,
        createdAt: true,
        expiresIn: true,
        category: true,
        imageUrls: true,
        seller: {
          select: {
            id: true,
            firstName: true,
            surName: true,
            email: true,
            rating: true,
          },
        },

      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const totalPages = Math.ceil(totalCount / limitNumber);

    res.status(200).json({
      message: 'Products retrieved successfully!',
      metadata: {
        totalItems: totalCount,
        totalPages,
        currentPage: pageNumber,
        itemsPerPage: limitNumber,
      },
      products,
    });
  } catch (error: any) {
    console.error('Error getting all products:', error);
    res.status(500).json({ message: 'Failed to retrieve products.', error: error.message });
  }
};

// --- Get Product by ID (Public, but stats require authentication and seller verification) ---
export const getProductById = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { includeStats } = req.query; // Optional query param for enhanced stats

  try {
    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        quantity: true,
        unit: true,
        availability: true,
        category: true,
        productLocation: true,
        createdAt: true,
        expiresIn: true,
        sellerRating: true,
        orderCount: true,
        sellerId: true, // Include sellerId to verify ownership
        imageUrls: {
          select: {
            id: true,
          }
        },
        seller: {
          select: {
            id: true,
            firstName: true,
            surName: true,
            email: true,
            state: true,
            lga: true,
            role: true,
            rating: true,
            supplierProfile: { select: { companyName: true } },
            businessProfile: { select: { businessName: true } },
          },
        },
      }
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    // If includeStats is requested, verify user is authenticated and is the seller
    if (includeStats === 'true') {
      // Manually verify authentication token
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: 'Authentication required to view product statistics.' });
      }

      const idToken = authHeader.split("Bearer ")[1];

      try {
        // Import admin here to avoid circular dependencies
        const admin = (await import('../config/firebaseAdmin')).default;
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        const firebaseUid = decodedToken.uid;

        // Find user in database
        const userInDb = await prisma.user.findUnique({
          where: { firebaseUid: firebaseUid },
          select: { id: true },
        });

        if (!userInDb) {
          return res.status(401).json({ message: 'Authentication failed: User not found.' });
        }

        // Verify user is the seller of this product
        if (product.sellerId !== userInDb.id) {
          return res.status(403).json({ message: 'Forbidden. You can only view statistics for your own products.' });
        }

        try {
          console.log(`Fetching stats for product ${id} by seller ${userInDb.id}`);

          // Get orders count - count all order items for this product
          const ordersCount = await prisma.orderItem.count({
            where: { productId: id }
          });
          console.log(`Orders count: ${ordersCount}`);

          // Get disputes count - count orders with disputes that contain this product
          // hasDispute is nullable, so we check for true explicitly
          const disputesCount = await prisma.order.count({
            where: {
              orderItems: {
                some: { productId: id }
              },
              hasDispute: true
            }
          });
          console.log(`Disputes count: ${disputesCount}`);

          // Get favorites count
          const favoritesCount = await prisma.savedProduct.count({
            where: { productId: id }
          });
          console.log(`Favorites count: ${favoritesCount}`);

          // Remove sellerId from response (internal field)
          const { sellerId, ...productWithoutSellerId } = product;

          return res.status(200).json({
            message: 'Product retrieved successfully!',
            product: {
              ...productWithoutSellerId,
              stats: {
                ordersCount: ordersCount || 0,
                disputesCount: disputesCount || 0,
                favoritesCount: favoritesCount || 0
              }
            }
          });
        } catch (statsError: any) {
          console.error('Error fetching product statistics:', statsError);
          // Return product without stats if stats query fails
          const { sellerId, ...productWithoutSellerId } = product;
          return res.status(200).json({
            message: 'Product retrieved successfully! (Statistics unavailable)',
            product: {
              ...productWithoutSellerId,
              stats: {
                ordersCount: 0,
                disputesCount: 0,
                favoritesCount: 0
              }
            }
          });
        }
      } catch (authError: any) {
        console.error('Error verifying token for product stats:', authError);
        return res.status(401).json({
          message: 'Authentication failed: Invalid token.',
          error: authError.message
        });
      }
    }

    res.status(200).json({ message: 'Product retrieved successfully!', product });
  } catch (error: any) {
    console.error('Error getting product by ID:', error);
    res.status(500).json({ message: 'Failed to retrieve product.', error: error.message });
  }
};

// --- Update Product (Protected by Seller) ---
export const updateProduct = async (req: CustomRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required to update a product.' });
  }

  const { id } = req.params;
  const { name, description, price, quantity, unit, availability, expiresIn, category } = req.body;

  try {
    const product = await prisma.product.findUnique({ where: { id } });

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    if (product.sellerId !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized: You can only update your own products.' });
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: {
        name,
        description,
        price,
        quantity,
        unit,
        availability,
        expiresIn: expiresIn ? new Date(expiresIn) : undefined,
        category,
      },
    });

    res.status(200).json({ message: 'Product updated successfully!', product: updatedProduct });
  } catch (error: any) {
    console.error('Error updating product:', error);
    res.status(500).json({ message: 'Failed to update product.', error: error.message });
  }
};

// --- Delete Product (Protected by Seller or Admin) ---
export const deleteProduct = async (req: CustomRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required to delete a product.' });
  }

  const { id } = req.params;

  try {
    const product = await prisma.product.findUnique({ where: { id } });

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    if (product.sellerId !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized: You can only delete your own products.' });
    }

    await prisma.product.delete({ where: { id } });

    res.status(200).json({ message: 'Product deleted successfully.' });
  } catch (error: any) {
    console.error('Error deleting product:', error);
    res.status(500).json({ message: 'Failed to delete product.', error: error.message });
  }
};

// --- Get All Products by Seller (Protected, with pagination) ---
export const getProductsBySeller = async (req: CustomRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required to view your products.' });
  }

  const { page = '1', limit = '10' } = req.query;

  const pageNumber = parseInt(page as string, 10);
  const limitNumber = parseInt(limit as string, 10);

  if (isNaN(pageNumber) || pageNumber < 1 || isNaN(limitNumber) || limitNumber < 1) {
    return res.status(400).json({ message: 'Invalid page or limit parameter. Must be a positive integer.' });
  }

  const skip = (pageNumber - 1) * limitNumber;

  try {
    const totalCount = await prisma.product.count({
      where: {
        sellerId: req.user.id,
      },
    });

    const products = await prisma.product.findMany({
      skip,
      take: limitNumber,
      where: {
        sellerId: req.user.id,
      },
      include: {
        seller: {
          select: {
            firstName: true,
            email: true,
            state: true,
            lga: true,
            role: true,
            supplierProfile: { select: { companyName: true } },
            businessProfile: { select: { businessName: true } },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const totalPages = Math.ceil(totalCount / limitNumber);

    res.status(200).json({
      message: 'Your products retrieved successfully!',
      metadata: {
        totalItems: totalCount,
        totalPages,
        currentPage: pageNumber,
        itemsPerPage: limitNumber,
      },
      products,
    });
  } catch (error: any) {
    console.error('Error getting seller products:', error);
    res.status(500).json({ message: 'Failed to retrieve your products.', error: error.message });
  }
};

// --- Search Products by name or description (Public) ---
export const searchProducts = async (req: Request, res: Response) => {
  const { query } = req.query;

  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    return res.status(400).json({ message: 'A search query is required.' });
  }

  const searchText = query.trim();

  try {
    const products = await prisma.product.findMany({
      where: {
        OR: [
          {
            name: {
              contains: searchText,
              mode: 'insensitive', // Case-insensitive search
            },
          },
          {
            description: {
              contains: searchText,
              mode: 'insensitive', // Case-insensitive search
            },
          },
        ],
      },
      include: {
        seller: {
          select: {
            firstName: true,
            email: true,
            state: true,
            lga: true,
            role: true,
            supplierProfile: { select: { companyName: true } },
            businessProfile: { select: { businessName: true } },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.status(200).json({ message: `Found ${products.length} products matching '${searchText}'.`, products });
  } catch (error: any) {
    console.error('Error searching products:', error);
    res.status(500).json({ message: 'Failed to search for products.', error: error.message });
  }
}
