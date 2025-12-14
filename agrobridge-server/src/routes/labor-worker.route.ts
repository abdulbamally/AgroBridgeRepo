import { Router, Request, Response } from 'express';
import { PrismaClient, UserRole, LaborSpecialization } from '@prisma/client';
const expressValidator = require('express-validator');
const { body, validationResult } = expressValidator;

const prisma = new PrismaClient();
const router = Router();

/**
 * @fileoverview API Endpoint for registering a new Labor Worker.
 *
 * This file defines a single endpoint to create a new user with the 'LABOR_WORKER' role
 * and simultaneously create their associated Labor Worker profile in a single transaction.
 */

/**
 * @route POST /api/labor-workers/register
 * @desc Register a new user with the LABOR_WORKER role and create their profile.
 * @access Public
 * @body
 * - firebaseUid: string
 * - email: string
 * - fullName: string
 * - contactNumber: string
 * - specialization: LaborSpecialization[]
 * - skills: string[] (optional)
 * - availability: string (optional)
 * - bio: string (optional)
 */
router.post(
  '/register',
  [
    body('firebaseUid').notEmpty().withMessage('Firebase UID is required.'),
    body('email').isEmail().withMessage('Valid email is required.'),
    body('fullName').notEmpty().withMessage('Full name is required.'),
    body('contactNumber').notEmpty().withMessage('Contact number is required.'),
    body('specialization').isArray({ min: 1 }).withMessage('At least one specialization is required.'),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      firebaseUid,
      email,
      fullName,
      contactNumber,
      specialization,
      skills,
      availability,
      bio,
    } = req.body;

    try {
      // Use a Prisma transaction to ensure both user and profile are created together.
      const result = await prisma.$transaction(async (tx) => {
        // 1. Create the new User with the LABOR_WORKER role.
        // NOTE: The contactNumber is part of the profile, not the User model.
        const newUser = await tx.user.create({
          data: {
            firebaseUid,
            email,
            fullName,
            role: UserRole.LABOR_WORKER,
          },
        });

        // 2. Create the LaborWorkerProfile linked to the new user
        const newProfile = await tx.laborWorkerProfile.create({
          data: {
            userId: newUser.id,
            specialization,
            skills: skills || [],
            availability,
            bio,
            contactNumber,
          },
        });

        // Return both created objects to the client
        return { user: newUser, profile: newProfile };
      });

      return res.status(201).json(result);
    } catch (error) {
      console.error('Error creating Labor Worker:', error);
      
      // Safely check for the Prisma error code
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        return res.status(409).json({ error: 'A user with this email or Firebase UID already exists.' });
      }
      return res.status(500).json({ error: 'Internal server error.' });
    }
  }
);

export default router;
