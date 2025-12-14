import { Request, Response } from 'express';
import admin from '../config/firebaseAdmin';
import prisma from '../utils/prisma';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import {
  UserRole,
  FarmingSpecialization,
  LabourSkills,
  Prisma,
  CropType,
  LivestockCategory,
  Status,
  WalletType,
} from '@prisma/client';
import { CustomRequest } from '../middlewares/authenticateToken';
import { SignupRequest } from '../types/request.types';
import { it } from 'node:test';


enum mode {
  ID,
  EMAIL,
  LGA,
  FARMINGTYPE,
  CROPTYPE,
  LIVESTOCKTYPE
}

const ADMIN_ROLES: UserRole[] = [
  UserRole.ADMIN,
  UserRole.ADMIN_LEVEL_1,
  UserRole.ADMIN_LEVEL_2,
  UserRole.ADMIN_LEVEL_3,
];

const adminLevelValues = ["super", "level1", "level2", "level3"] as const;
type AdminLevelValue = (typeof adminLevelValues)[number];

const ROLE_TO_ADMIN_LEVEL: Record<UserRole, AdminLevelValue | null> = {
  [UserRole.ADMIN]: "super",
  [UserRole.ADMIN_LEVEL_1]: "level1",
  [UserRole.ADMIN_LEVEL_2]: "level2",
  [UserRole.ADMIN_LEVEL_3]: "level3",
  [UserRole.FARMER]: null,
  [UserRole.INVESTOR]: null,
  [UserRole.BUSINESS]: null,
  [UserRole.SUPPLIER]: null,
  [UserRole.LABOR_WORKER]: null,
  [UserRole.DELIVERY_PARTNER]: null,
  [UserRole.ORGANIZATION]: null,
  [UserRole.DELIVERY_PERSON]: null,
  [UserRole.CUSTOMER]: null,
  [UserRole.SYSTEM]: null,
  [UserRole.COOPERATIVE_MEMBER]: null,
};

const ADMIN_LEVEL_TO_ROLE: Record<AdminLevelValue, UserRole> = {
  super: UserRole.ADMIN,
  level1: UserRole.ADMIN_LEVEL_1,
  level2: UserRole.ADMIN_LEVEL_2,
  level3: UserRole.ADMIN_LEVEL_3,
};

const ADMIN_LEVEL_PERMISSIONS: Record<AdminLevelValue, string[]> = {
  super: ["*"],
  level1: ["finance", "loans", "wallets", "users"],
  level2: ["loans", "orders", "users", "reports"],
  level3: ["users", "orders", "support"],
};

const STATUS_TO_LABEL: Record<Status, "active" | "suspended" | "blocked"> = {
  [Status.ACTIVE]: "active",
  [Status.SUSPENDED]: "suspended",
  [Status.BLOCKED]: "blocked",
  [Status.INACTIVE]: "suspended",
};

const LABEL_TO_STATUS: Record<"active" | "suspended" | "blocked", Status> = {
  active: Status.ACTIVE,
  suspended: Status.SUSPENDED,
  blocked: Status.BLOCKED,
};

type AdminUserRecord = {
  id: string;
  firstName: string;
  surName: string;
  email: string;
  phoneNumber: string | null;
  role: UserRole;
  accountStatus: Status;
  createdAt: Date;
  updatedAt: Date;
  firebaseUid: string;
};

const ADMIN_USER_SELECT = {
  id: true,
  firstName: true,
  surName: true,
  email: true,
  phoneNumber: true,
  role: true,
  accountStatus: true,
  createdAt: true,
  updatedAt: true,
  firebaseUid: true,
} satisfies Prisma.UserSelect;

const formatAdminUser = (user: AdminUserRecord) => {
  const level = ROLE_TO_ADMIN_LEVEL[user.role] ?? "level3";
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.surName,
    email: user.email,
    phone: user.phoneNumber,
    level,
    status: STATUS_TO_LABEL[user.accountStatus],
    createdDate: user.createdAt,
    lastLogin: user.updatedAt,
    permissions: ADMIN_LEVEL_PERMISSIONS[level],
    createdBy: "System",
  };
};

const userRegistrationSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(1, 'First name is required'),
  middleName: z.string().optional(),
  surName: z.string().min(1, 'Surname is required'),
  mobileNumber: z.string().min(10, 'Valid mobile number is required'),
  dateOfBirth: z.string().optional(),
  gender: z.string().optional(),
  state: z.string().min(1, 'State is required'),
  lga: z.string().min(1, 'LGA is required'),
  accountType: z.nativeEnum(UserRole),
  
  // Farmer specific fields
  farmingType: z.nativeEnum(FarmingSpecialization).optional(),
  cropTypes: z.array(z.string()).optional(),
  livestockTypes: z.array(z.string()).optional(),
  farmSize: z.string().optional(),
  farmState: z.string().optional(),
  farmLga: z.string().optional(),
  farmVillage: z.string().optional(),
  
  // Business/Organization fields
  businessName: z.string().optional(),
  website: z.string().url().optional(),
  businessEmail: z.string().email().optional(),
  businessPhone: z.string().optional(),
  contactPerson: z.string().optional(),
  yearsOfOperation: z.string().optional(),
  businessState: z.string().optional(),
  businessLga: z.string().optional(),
  
  // Supplier specific
  supplierType: z.string().optional(),
  
  // Labor worker specific
  labourServices: z.array(z.nativeEnum(LabourSkills)).optional(),
  
  // Delivery person specific
  deliveryType: z.string().optional(),
});

const adminLevelSchema = z.enum(adminLevelValues);

const createAdminSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.email("Invalid email format"),
  phone: z.string().optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  level: adminLevelSchema,
});

const updateAdminStatusSchema = z.object({
  status: z.enum(["active", "suspended", "blocked"]),
});

const updateAdminRoleSchema = z.object({
  level: adminLevelSchema,
});

/** 
 * Utility function to hash a password.
 * @param password The password to hash.
 * @returns The hashed password string.
 */
const hashPassword = async (password: string): Promise<string> => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

/**
 * Helper function to create role-specific profiles
 * This keeps the main registration function clean and maintainable
 */
async function createUserProfile(
  tx: Prisma.TransactionClient,
  accountType: UserRole,
  userId: string,
  profileData: {
    farmingType?: string;
    cropTypes?: string[];
    livestockTypes?: string[];
    farmSize?: string;
    farmState?: string;
    farmLga?: string;
    farmVillage?: string;
    businessName?: string;
    website?: string;
    contactPerson?: string;
    businessPhone?: string;
    yearsOfOperation?: string;
    labourServices?: string[];
    firstName?: string;
    mobileNumber?: string;
  }
) {
  switch (accountType) {
    case UserRole.FARMER:
      return await tx.farmerProfile.create({
        data: {
          userId,
          farmingSpecialization: profileData.farmingType as FarmingSpecialization,
          cropTypes: (profileData.cropTypes || []) as CropType[],
          livestockTypes: (profileData.livestockTypes || []) as LivestockCategory[],
         
        },
      });

 


    case UserRole.SUPPLIER:
      return await tx.supplierProfile.create({
        data: {
          userId,
          companyName: profileData.businessName || 'N/A',
          contactPerson: profileData.contactPerson || profileData.firstName || null,
          phoneNumber: profileData.businessPhone || profileData.mobileNumber || null,
        },
      });

    case UserRole.CUSTOMER:
      return await tx.customerProfile.create({
        data: {
          userId,
        },
      });

    case UserRole.DELIVERY_PARTNER:
      return await tx.deliveryPartnerProfile.create({
        data: {
          userId,
          companyName: profileData.businessName ? `${profileData.businessName}'s Delivery` : 'N/A',
          contactPerson: profileData.contactPerson || profileData.firstName || null,
          phoneNumber: profileData.businessPhone || profileData.mobileNumber || null,
        },
      });


    default:
      return null;
  }
}


export const verifyEmail = async (req: Request, res: Response) => {

    const email = req.params.email;
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ message: 'Email is already in use.' });
    }
    return res.status(200).json({ exists: true });

}

// --- User Registration ---
export const registerUser = async (req: Request, res: Response) => {
  try {
    // ✅ Validate input using Zod schema
    const validatedData = userRegistrationSchema.parse(req.body);
    
    const {
      email,
      password,
      firstName,
      middleName,
      surName,
      mobileNumber,
      gender,
      state,
      lga,
      accountType,
      farmingType,
      cropTypes,
      livestockTypes,
      contactPerson,
      yearsOfOperation,
      labourServices,
    } = validatedData;

    // Conditional validation based on accountType
    if (accountType === UserRole.FARMER) {
      if (!farmingType || !Object.values(FarmingSpecialization).includes(farmingType as FarmingSpecialization)) {
        return res.status(400).json({ message: 'Farming specialization is required and must be valid for farmers.' });
      }
    }

  
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ message: 'Email is already in use.' });
    }

    const result = await prisma.$transaction(async (tx) => {
      const userRecord = await admin.auth().createUser({
        email,
        password,
        displayName: `${firstName} ${surName}`,
      });

      await admin.auth().setCustomUserClaims(userRecord.uid, {
        accountType: accountType, // You can make this dynamic
      });

      const hashedPassword = await hashPassword(password);

      const newUser = await tx.user.create({
        data: {
          firebaseUid: userRecord.uid,
          email: email,
          firstName: firstName,
          surName: surName,
          middleName: middleName ?? "",
          isVerified: false,
          role: accountType as UserRole,
          phoneNumber: mobileNumber,
          state: state,
          lga: lga,
          gender: gender,
          isProfileComplete: false,
        },
      });

      await tx.auth.create({
        data: {
          userId: newUser.id,
          password: hashedPassword,
        },
      });

      await tx.wallet.create({
        data: {
          userId: newUser.id,
          type: WalletType.USER,
          Balance: 0,
        },
      });

      // Create role-specific profile using helper function
      const profileData = await createUserProfile(tx, accountType as UserRole, newUser.id, {
        farmingType,
        cropTypes,
        livestockTypes,
        contactPerson,
        yearsOfOperation,
        labourServices,
        firstName,
        mobileNumber,
      });

      // Generate custom token for automatic sign-in after registration
      const customToken = await admin.auth().createCustomToken(userRecord.uid);

      return { newUser, profileData, customToken };
    });

    res.status(201).json({
      message: 'User registered successfully!',
      customToken: result.customToken, // Return custom token for automatic sign-in
      user: {
        id: result.newUser.id,
        firebaseUid: result.newUser.firebaseUid,
        email: result.newUser.email,
        firstName: result.newUser.firstName,
        surName: result.newUser.surName,
        fullName: `${result.newUser.firstName} ${result.newUser.surName}`,
        accountType: result.newUser.role,
        role: result.newUser.role,
        ...result.profileData,
      },
    });

  } catch (error: any) {
    console.error('Error during user registration:', error);
    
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
    
    // Handle Firebase errors
    if (error.code === 'auth/email-already-in-use') {
      return res.status(409).json({ message: 'Registration failed: Email already in use.' });
    }
    
    if (error.message) {
      return res.status(500).json({ message: `Failed to register user: ${error.message}` });
    }
    return res.status(500).json({ message: 'Failed to register user. Unknown error.' });
  }
};



// --- Get User Profile ---
export const getUserProfile = async (req: CustomRequest, res: Response) => {
  // Allow route param to be either the DB id or the firebaseUid
  const routeId = req.params.id;
  const authenticatedDbId = req.user?.id;
  const authenticatedFirebaseUid = req.user?.firebaseUid;
  console.log('received request for user profile')
  if (!routeId) {
    return res.status(400).json({ message: 'Missing user ID in request.' });
  }

  // If the route param doesn't match either authenticated DB id or firebaseUid -> forbidden
  if (routeId !== authenticatedDbId && routeId !== authenticatedFirebaseUid) {
    return res.status(403).json({ message: 'Credentials do not match.' });
  }

  const userId = routeId;
  console.log('received request for user profile', { routeId, authenticatedDbId, authenticatedFirebaseUid });

  try {
    // Determine if the routeId looks like a firebaseUid (starts with 'uid' or is not a UUID) or a DB id.
    console.log('fetching user profile')
    const userProfile = await prisma.user.findUnique({
      where:  { firebaseUid: userId },
      include: {
        farmerProfile: true,
        laborWorkerProfile: true,
        investorProfile: true,
        organizationProfile: true,
        customerProfile: true,
        supplierProfile: true,
        businessProfile: true,
        deliveryPartnerProfile: true,
      },
    });
    console.log('Proceed to verify if the user exist')
    if (!userProfile) {
      console.log('user did not exist')
      return res.status(404).json({ message: 'this User profile not found.' });
    }
      // console.log(userProfile)

    const profileData: any = { ...userProfile };

    switch (userProfile.role) { 
      case UserRole.FARMER:
        profileData.specialization = userProfile.farmerProfile?.farmingSpecialization;
        break;
      case UserRole.LABOR_WORKER:
        profileData.specialization = userProfile.laborWorkerProfile?.skills;
        profileData.skills = userProfile.laborWorkerProfile?.skills;
        break;
      case UserRole.INVESTOR:
        profileData.specialization = userProfile.investorProfile?.investmentInterests;
        break;
      case UserRole.ORGANIZATION:
        profileData.specialization = userProfile.organizationProfile?.organizationName;
        break;
      // Add other roles here as needed
    }
      console.log(profileData)

    return res.status(200).json(profileData);
    
  } catch (error: any) {
    console.error('Error fetching user profile:', error);
    return res.status(500).json({ message: 'Failed to fetch user profile.', error: error.message });
  }
};


export const getUserData = async (req: CustomRequest, res: Response) => {
  const userId = req.params.id;

  if (!userId) {
    return res.status(400).json({ message: 'Missing user ID in request.' });
  }

  try {
    const userData = await prisma.user.findUnique({
      where: { serialNo: userId },
      select: {
        id: true,
        serialNo: true,
        accountType: true,
        email: true,
        firstName: true,
        middleName: true,
        surName: true,
        role: true,
        phoneNumber: true,
        bvn: true,
        gender: true,
        state: true,
        lga: true,
        isVerified: true,
        isProfileComplete: true,
        createdAt: true,
        updatedAt: true,
        profilePicUrl: true,
        dateOfBirth: true,
        address: true,
        accountStatus: true,
        activeLoanid: true,
        creditScore: true,
        rating: true,
      },
    });

    if (!userData) return res.status(404).json({ message: 'User data not found.' });

    // Compute derived fields in parallel
    const [wallet, totalLoans, loansCollected, unpaidRepaymentsCount, productsInMarket, productsSoldAgg, revenueAgg, reportsCount, procurementFromLoansCount] = await Promise.all([
      prisma.wallet.findUnique({ where: { userId: userData.id } }),
      prisma.loanRequest.count({ where: { farmerId: userData.id } }),
      prisma.loanRequest.count({ where: { farmerId: userData.id, status: { in: ['DISBURSED','IN_PROGRESS','COMPLETED','APPROVED_PENDING_DISBURSEMENT'] } } }),
      prisma.repaymentSchedule.count({ where: { loanRequest: { farmerId: userData.id }, paid: false, dueDate: { lt: new Date() } } }),
      prisma.product.count({ where: { sellerId: userData.id, status: 'ACTIVE' } }),
      prisma.orderItem.aggregate({
        _sum: { quantity: true },
        where: { product: { sellerId: userData.id }, order: { status: 'DELIVERED' } },
      }),
      prisma.order.aggregate({ _sum: { goodsAmount: true }, where: { sellerId: userData.id, status: 'DELIVERED' } }),
      prisma.reports.count({ where: { userId: userData.id } }),
      prisma.procurementRequest.count({ where: { farmerId: userData.id, NOT: { loanRequestId: null } } }),
    ]);

    const productsSold = (productsSoldAgg._sum.quantity || 0) as number;
    const approximateRevenue = (revenueAgg._sum.goodsAmount || 0) as number;

    // Determine payment status
    const paymentStatus: 'current' | 'overdue' | 'defaulted' = unpaidRepaymentsCount > 0 ? 'overdue' : 'current';

    const response = {
      id: userData.id,
      serialNumber: userData.serialNo || '',
      accountType: (userData.accountType || userData.role || 'INDIVIDUAL').toString().toLowerCase(),
      email: userData.email,
      firstName: userData.firstName,
      middleName: userData.middleName || undefined,
      surname: userData.surName,
      role: userData.role,
      phoneNumber: userData.phoneNumber || '',
      bvn: userData.bvn || '',
      gender: (userData.gender || 'other').toString().toLowerCase(),
      state: userData.state || '',
      localGovernment: userData.lga || '',
      accountVerified: Boolean(userData.isVerified),
      accountComplete: Boolean(userData.isProfileComplete),
      profileComplete: Boolean(userData.isProfileComplete),
      createdAt: userData.createdAt?.toISOString(),
      lastUpdated: userData.updatedAt?.toISOString(),
      profilePicture: userData.profilePicUrl || undefined,
      dateOfBirth: userData.dateOfBirth ? userData.dateOfBirth.toISOString() : '',
      address: userData.address || '',
      accountStatus: STATUS_TO_LABEL[userData.accountStatus as Status] || 'active',

      // Loan Details
      activeLoan: Boolean(userData.activeLoanid) || loansCollected > 0,
      loanHistory: totalLoans,
      loansCollected: loansCollected,
      paymentStatus,
      creditScore: userData.creditScore || 0,

      // Farmer Specific
      productsInMarket: productsInMarket,
      productsSold: productsSold,
      approximateRevenue: approximateRevenue,
      farmerRating: userData.rating || undefined,

      // Wallet
      walletId: wallet?.id || '',
      withdrawableBalance: wallet?.type === 'USER' ? (wallet?.Balance || 0) : 0,
      unwithdrawableBalance: wallet?.type === 'USER' ? (wallet?.Balance || 0) : 0,

      // Disputes
      disputes: reportsCount,

      // Procurement
      procurementFromLoans: procurementFromLoansCount > 0,
    };

    return res.status(200).json(response);
  } catch (error: any) {
    console.error('Error fetching user data:', error);
    return res.status(500).json({ message: 'Failed to fetch user data.', error: error.message });
  }
};

// --- Update User Profile ---
/**
 * Updates a user's profile information.
 * Only authenticated users can update their own profile.
 */
export const updateUserProfile = async (req: CustomRequest, res: Response) => {
    const firebaseUid = req.params.id; // Route param is Firebase UID
    const { firstName, middleName, surName, phoneNumber, gender, state, lga } = req.body;

    // Security check: Ensure the user is authenticated and owns this firebaseUid
    if (!req.user || !req.currentUser || req.currentUser.uid !== firebaseUid) {
        return res.status(403).json({ message: 'Forbidden: You can only update your own profile.' });
    }

    try {
        const updatedUser = await prisma.user.update({
            where: {
                firebaseUid: firebaseUid, // Use firebaseUid for consistent identification
            },
            data: {
                firstName,
                middleName,
                surName,
                phoneNumber,
                gender,
                state,
                lga,
            },
            // Select the fields you want to return
            select: {
                firstName: true,
                middleName: true,
                surName: true,
                email: true,
                phoneNumber: true,
                gender: true,
                state: true,
                lga: true,
            },
        });

        return res.status(200).json({
            message: 'Profile updated successfully!',
            user: updatedUser,
        });

    } catch (error: any) {
        console.error('Error updating user profile:', error);
        return res.status(500).json({ message: 'Failed to update user profile.', error: error.message });
    }
};

// --- Get User Wallet --- (FIXED VERSION)
export const getUserWallet = async (req: CustomRequest, res: Response) => {
  const { id } = req.params; // This is the Firebase UID

  if (!req.currentUser || !req.user) {
    return res.status(401).json({ message: 'User not authenticated.' });
  }

  // Permission check: User can only view their own wallet unless they're an admin
  if (req.currentUser.uid !== id && req.user.role !== UserRole.ADMIN) {
    return res.status(403).json({ message: 'Forbidden: You can only view your own wallet unless you are an Admin.' });
  }

  try {
    // 1. First find the user by their Firebase UID to get their Prisma ID
    const user = await prisma.user.findUnique({
      where: { firebaseUid: id },
      select: { id: true } // We only need the Prisma ID
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // 2. Now find the wallet using the Prisma user ID
    const wallet = await prisma.wallet.findUnique({
      where: { userId: user.id }, // Use the Prisma ID here
    });

    if (!wallet) {
      return res.status(404).json({ message: 'Wallet not found for this user.' });
    }

    res.status(200).json({ message: 'Wallet fetched successfully!', wallet });
  } catch (error: any) {
    console.error('Error fetching user wallet:', error);
    res.status(500).json({ message: 'Failed to fetch user wallet.', error: error.message });
  }
};

// --- Get User Dashboard Stats ---
/**
 * Returns dashboard statistics shaped by user role (farmer | customer).
 * Attempts to use Prisma queries for real counts; falls back to sensible placeholders.
 */
export const getUserDashboardStats = async (req: CustomRequest, res: Response) => {
   
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthenticated' });

    // Use database id from req.user.id to query relations
    const firebaseId = req.params.id;

    // Fetch some minimal data to compute stats
    const user = await prisma.user.findUnique({ where: { id: firebaseId }, select: { role: true } });
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Role-specific computed payloads. Use real queries where it makes sense.
    if (user.role === UserRole.FARMER) {
      // Active products count
      const activeProductsCount = await prisma.product.count({ where: { sellerId: firebaseId, active: true } });

      // Orders this month (buyer orders that include this seller)
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const ordersThisMonth = await prisma.order.count({
        where: {
          sellerId: firebaseId,
          createdAt: { gte: startOfMonth },
        },
      });

      // Revenue approximation: sum of orders' goodsAmount for seller this month
      const revenueAgg = await prisma.order.aggregate({
        where: { sellerId: firebaseId, createdAt: { gte: startOfMonth }, status: 'DELIVERED' },
        _sum: { goodsAmount: true },
      });

      // Pending loans sum for this farmer
      const pendingLoans = await prisma.loanRequest.aggregate({
        where: { farmerId: firebaseId, status: 'PENDING' },
        _sum: { requestedAmount: true },
      });

      const payload = {
        farmer: {
          stats: [
            { title: 'Active Products', value: String(activeProductsCount), change: '+2', trend: 'up', icon: 'Package' },
            { title: 'Orders This Month', value: String(ordersThisMonth), change: '+15%', trend: 'up', icon: 'ShoppingCart' },
            { title: 'Revenue', value: `₦${(revenueAgg._sum.goodsAmount || 0).toLocaleString()}`, change: '+8.2%', trend: 'up', icon: 'DollarSign' },
            { title: 'Pending Loans', value: `₦${(pendingLoans._sum.requestedAmount || 0).toLocaleString()}`, change: '-5%', trend: 'down', icon: 'TrendingDown' }
          ],
          marketTrends: [
            { crop: 'Tomatoes', price: '₦800/kg', change: '+12%', trend: 'up' },
            { crop: 'Maize', price: '₦450/kg', change: '-3%', trend: 'down' },
            { crop: 'Rice', price: '₦1,200/kg', change: '+5%', trend: 'up' }
          ],
          recentOrders: await prisma.order.findMany({
            where: { sellerId: firebaseId },
            take: 3,
            orderBy: { createdAt: 'desc' },
            select: { id: true, buyerId: true, goodsAmount: true, status: true }
          }).then(rows => rows.map(r => ({ id: r.id, customer: r.buyerId, product: 'Product', amount: `₦${r.goodsAmount}`, status: r.status.toLowerCase() })))
        }
      };

      // payload.

      return res.status(200).json(payload);
    }

    // CUSTOMER
    if (user.role === UserRole.CUSTOMER) {
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const ordersThisMonth = await prisma.order.count({ where: { buyerId: firebaseId, createdAt: { gte: startOfMonth } } });
      const spentAgg = await prisma.order.aggregate({ where: { buyerId: firebaseId, createdAt: { gte: startOfMonth } }, _sum: { goodsAmount: true } });
      const savedProductsCount = 0; // Placeholder — requires wishlist/bookmark model
      const activeSuppliers = await prisma.user.count({ where: { role: 'SUPPLIER' } });

      const payload = {
        customer: {
          stats: [
            { title: 'Orders This Month', value: String(ordersThisMonth), change: '+3', trend: 'up', icon: 'ShoppingCart' },
            { title: 'Total Spent', value: `₦${(spentAgg._sum.goodsAmount || 0).toLocaleString()}`, change: '+12%', trend: 'up', icon: 'DollarSign' },
            { title: 'Saved Products', value: String(savedProductsCount), change: '+5', trend: 'up', icon: 'Package' },
            { title: 'Active Suppliers', value: String(activeSuppliers), change: '+2', trend: 'up', icon: 'Users' }
          ],
          marketTrends: [
            { crop: 'Tomatoes', price: '₦800/kg', change: '+12%', trend: 'up' },
            { crop: 'Onions', price: '₦600/kg', change: '-5%', trend: 'down' },
            { crop: 'Pepper', price: '₦1,500/kg', change: '+8%', trend: 'up' }
          ],
          recentOrders: await prisma.order.findMany({ where: { buyerId: firebaseId }, take: 3, orderBy: { createdAt: 'desc' }, select: { id: true, sellerId: true, goodsAmount: true, status: true } }).then(rows => rows.map(r => ({ id: r.id, supplier: r.sellerId, product: 'Product', amount: `₦${r.goodsAmount}`, status: r.status.toLowerCase() })))
        }
      };

      return res.status(200).json(payload);
    }

    // Default: empty payload for other roles
    return res.status(200).json({ message: 'No dashboard data for this role yet.' });
  } catch (error: any) {
    console.error('Error fetching dashboard stats:', error);
    return res.status(500).json({ message: 'Failed to fetch dashboard stats', error: error.message });
  }
};

const userSummarySelect = {
  serialNo: true,
  firstName: true,
  surName: true,
  email: true,
  phoneNumber: true,
  state: true,
  lga: true,
  accountStatus: true,
  role: true,
  gender: true,
};

export const searchUsers = async (req: Request, res: Response) => {
  try {
    const searchMode = (req.query.searchby as string | undefined)?.toUpperCase();
    const searchQuery =
      typeof req.query.searchquery === 'string' ? req.query.searchquery.trim() : '';
      console.log('begining to search')
    if (!searchQuery) {
      return res.status(400).json({ message: 'A search query is required.' });
    }

    let users: Array<Record<string, unknown>> = [];

    switch (searchMode) {
      case 'EMAIL':
        users = await prisma.user.findMany({
          where: { email: searchQuery },
          select: userSummarySelect,
        });
        break;
      case 'ID':
        users = await prisma.user.findMany({
          where: { serialNo: searchQuery },
          select: userSummarySelect,
        });
        break;
      case 'LGA':
        users = await prisma.user.findMany({
          where: { lga: searchQuery },
          select: userSummarySelect,
        });
        break;
      case 'FARMINGTYPE':
        users = await prisma.user.findMany({
          where: {
            farmerProfile: {
              farmingSpecialization: searchQuery as FarmingSpecialization,
            },
          },
          select: userSummarySelect,
        });
        break;
      case 'LIVESTOCKTYPE':
        users = await prisma.user.findMany({
          where: {
            farmerProfile: {
              livestockTypes: {
                has: searchQuery as LivestockCategory,
              },
            },
          },
          select: userSummarySelect,
        });
        break;
      default:
        return res.status(400).json({ message: 'Unsupported search mode.' });
    }

    return res.status(200).json({
      message: `Found ${users.length} users matching '${searchQuery}'.`,
      users,
    });
  } catch (error: any) {
    console.error('Error searching users:', error);
    return res.status(500).json({ message: 'Failed to search for users.', error: error.message });
  }
};

export const getAdminUsers = async (req: CustomRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ message: "Unauthorized: Super admin access required" });
    }

    const admins = await prisma.user.findMany({
      where: { role: { in: ADMIN_ROLES } },
      orderBy: { createdAt: "desc" },
      select: ADMIN_USER_SELECT,
    });

    return res.status(200).json({
      admins: admins.map(formatAdminUser),
    });
  } catch (error: any) {
    console.error("Error fetching admins:", error);
    return res.status(500).json({ message: "Failed to fetch admins", error: error.message });
  }
};

export const createAdminUser = async (req: CustomRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ message: "Unauthorized: Super admin access required" });
    }

    const payload = createAdminSchema.parse(req.body);
    const adminRole = ADMIN_LEVEL_TO_ROLE[payload.level];

    const existingUser = await prisma.user.findUnique({ where: { email: payload.email } });
    if (existingUser) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    const firebaseUser = await admin.auth().createUser({
      email: payload.email,
      password: payload.password,
      displayName: `${payload.firstName} ${payload.lastName}`,
    });

    await admin.auth().setCustomUserClaims(firebaseUser.uid, {
      role: adminRole,
    });

    const hashedPassword = await hashPassword(payload.password);

    const newAdmin = await prisma.user.create({
      data: {
        firebaseUid: firebaseUser.uid,
        email: payload.email,
        firstName: payload.firstName,
        surName: payload.lastName,
        middleName: "",
        role: adminRole,
        phoneNumber: payload.phone ?? null,
        isVerified: true,
        isProfileComplete: true,
        accountStatus: Status.ACTIVE,
      },
      select: ADMIN_USER_SELECT,
    });

    await prisma.auth.create({
      data: {
        userId: newAdmin.id,
        password: hashedPassword,
      },
    });

    await prisma.wallet.create({
      data: {
        userId: newAdmin.id,
        type: WalletType.USER,
        Balance: 0,
        
      },
    });

    return res.status(201).json({
      message: "Admin created successfully",
      admin: formatAdminUser(newAdmin),
    });
  } catch (error: any) {
    console.error("Error creating admin:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: "Invalid admin payload",
        errors: error.issues,
      });
    }

    if (error.code === "auth/email-already-exists") {
      return res.status(409).json({ message: "Firebase: email already in use" });
    }

    return res.status(500).json({ message: "Failed to create admin", error: error.message });
  }
};

export const updateAdminStatus = async (req: CustomRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ message: "Unauthorized: Super admin access required" });
    }

    const { id } = req.params;
    const { status } = updateAdminStatusSchema.parse(req.body);

    const updatedAdmin = await prisma.user.update({
      where: { id },
      data: { accountStatus: LABEL_TO_STATUS[status] },
      select: ADMIN_USER_SELECT,
    });

    return res.status(200).json({
      message: "Admin status updated",
      admin: formatAdminUser(updatedAdmin),
    });
  } catch (error: any) {
    console.error("Error updating admin status:", error);

    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: "Invalid status payload",
        errors: error.issues,
      });
    }

    if (error.code === "P2025") {
      return res.status(404).json({ message: "Admin not found" });
    }

    return res.status(500).json({ message: "Failed to update admin status", error: error.message });
  }
};

export const updateAdminRole = async (req: CustomRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ message: "Unauthorized: Super admin access required" });
    }

    const { id } = req.params;
    const { level } = updateAdminRoleSchema.parse(req.body);
    const targetRole = ADMIN_LEVEL_TO_ROLE[level];

    const updatedAdmin = await prisma.user.update({
      where: { id },
      data: { role: targetRole },
      select: ADMIN_USER_SELECT,
    });

    if (updatedAdmin.firebaseUid) {
      await admin.auth().setCustomUserClaims(updatedAdmin.firebaseUid, {
        role: targetRole,
      });
    }

    return res.status(200).json({
      message: "Admin role updated",
      admin: formatAdminUser(updatedAdmin),
    });
  } catch (error: any) {
    console.error("Error updating admin role:", error);

    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: "Invalid role payload",
        errors: error.issues,
      });
    }

    if (error.code === "P2025") {
      return res.status(404).json({ message: "Admin not found" });
    }

    return res.status(500).json({ message: "Failed to update admin role", error: error.message });
  }
};