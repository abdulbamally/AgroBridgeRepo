// src/routes/user.routes.ts
import { Router } from 'express';
import {
  registerUser,
  getUserProfile,
  updateUserProfile,
  getUserData,
  getUserDashboardStats,
  getUserWallet,
  searchUsers,
  getAdminUsers,
  createAdminUser,
  updateAdminStatus,
  updateAdminRole,
  verifyEmail,
} from '../controllers/user.controller';
import { authenticateToken } from '../middlewares/authenticateToken';
import { checkRole } from '../middlewares/checkRole';
import { UserRole } from '@prisma/client';
import { verifyIdentity, verifyNin } from '../services/verifyIdentity.service';

const router = Router();
 
// Public route for user registration - 
router.post('/register', registerUser);
router.post('/register/verify-email/:email', verifyEmail);
router.post('verify-identity/', verifyIdentity)
router.post('verify-identity/:mode', verifyNin)

// Protected routes (require authentication)
router.get('/profile/:id', authenticateToken, getUserProfile);
router.put('/profile/:id', authenticateToken, updateUserProfile);
router.get('/userdata/:id', authenticateToken, checkRole([UserRole.ADMIN]), getUserData);
router.get('/dashboardstats/:id', authenticateToken, getUserDashboardStats);
router.get('/search', authenticateToken, checkRole([UserRole.ADMIN]),  searchUsers); 

// Admin management
router.get('/admins', authenticateToken, checkRole([UserRole.ADMIN]), getAdminUsers);
router.post('/admins', authenticateToken, checkRole([UserRole.ADMIN]), createAdminUser);
router.patch('/admins/:id/status', authenticateToken, checkRole([UserRole.ADMIN]), updateAdminStatus);
router.patch('/admins/:id/role', authenticateToken, checkRole([UserRole.ADMIN]), updateAdminRole);

//Create admin users and level


// router.get('/:id', authenticateToken, getUserWallet);

export default router;

