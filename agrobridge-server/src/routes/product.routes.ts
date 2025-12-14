// src/routes/product.routes.ts

import { Router } from 'express';
import { UserRole } from '@prisma/client';
import {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getProductsBySeller,
  searchProducts,
  getMyProducts,
} from '../controllers/product.controller';
import { authenticateToken } from '../middlewares/authenticateToken';
import { checkRole } from '../middlewares/checkRole';
import { getImage, uploadImage } from '../controllers/image.controller';

const router = Router();

// --- Public & Seller-Specific GET Routes ---
// This is the correct order to avoid conflicts.
router.post('/imageupload', uploadImage)
router.get('/product-images/:id', getImage)
router.get('/myproducts', authenticateToken, getMyProducts);
router.get('/search', searchProducts);
// Product by ID - public route, but stats require auth (handled in controller)
router.get('/:id', getProductById);
router.get('/', getProducts);



// --- Protected Routes (Authentication Required) ---
router.post(
  '/',
  authenticateToken,
  checkRole([UserRole.FARMER, UserRole.BUSINESS, UserRole.SUPPLIER]),
  createProduct
);

router.patch(
  '/:id',
  authenticateToken,
  updateProduct
);

router.delete(
  '/:id',
  authenticateToken,
  deleteProduct
);

export default router;
