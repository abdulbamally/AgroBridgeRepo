// src/routes/business.ts

import { Router } from 'express';
import { PrismaClient, UserRole } from '@prisma/client';
import { z } from 'zod';

const router = Router();
const prisma = new PrismaClient();

// Zod schema for input validation
const businessRegisterSchema = z.object({
  firebaseUid: z.string().min(1, { message: 'firebaseUid is required' }),
  email: z.string().email({ message: 'Invalid email address' }),
  fullName: z.string().min(1, { message: 'fullName is required' }),
  phoneNumber: z.string().min(10, { message: 'Invalid phone number' }),
  businessName: z.string().min(1, { message: 'businessName is required' }),
  contactPerson: z.string().min(1, { message: 'contactPerson is required' }),
  address: z.string().min(1, { message: 'address is required' }),
  businessType: z.string().optional(),
});

router.post('/register', async (req, res) => {
  const validation = businessRegisterSchema.safeParse(req.body);

  if (!validation.success) {
    // FIX: Use .flatten().fieldErrors to correctly access validation errors
    return res.status(400).json({ errors: validation.error.flatten().fieldErrors });
  }

  const { firebaseUid, email, fullName, phoneNumber, businessName, contactPerson, address, businessType } = validation.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          firebaseUid: firebaseUid,
          email: email,
          fullName: fullName,
          role: UserRole.BUSINESS,
          phoneNumber: phoneNumber,
          isProfileComplete: true,
        },
      });

      const newBusinessProfile = await tx.businessProfile.create({
        data: {
          userId: newUser.id,
          businessName,
          contactPerson,
          phoneNumber: phoneNumber,
          address,
          businessType,
        },
      });

      return { user: newUser, profile: newBusinessProfile };
    });

    return res.status(201).json({ message: 'Business user registered and profile created successfully', ...result });

  } catch (error) {
    console.error('Error during business user registration:', error);
    if (error instanceof Error && error.message.includes('Unique constraint failed')) {
      return res.status(409).json({ message: 'User with this email or phone number already exists.' });
    }
    return res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
