import { Router, Request, Response } from 'express';
// Make sure to import LaborSpecialization here
import { PrismaClient, LaborSpecialization } from '@prisma/client';
// Use require to bypass TypeScript's module resolution errors
const expressValidator = require('express-validator');
const { body, validationResult } = expressValidator;

// Initialize Prisma client
const prisma = new PrismaClient();

// Create an Express router
const router = Router();

/**
 * @fileoverview API Endpoints for managing Delivery Partner and Labor Worker profiles.
 *
 * This file defines the Express routes for creating and retrieving profiles
 * for users with the 'DELIVERY_PARTNER' and 'LABOR_WORKER' roles.
 *
 * It uses express-validator for basic input validation and Prisma Client
 * for all database interactions.
 */

// --- DELIVERY PARTNER PROFILE ENDPOINTS ---

/**
 * @route POST /api/profiles/delivery-partners
 * @desc Create a new Delivery Partner profile.
 * @access Public (or protected, to be implemented)
 * @body
 * - userId: string (The ID of the user associated with this profile)
 * - companyName: string (The name of the delivery company)
 * - contactPerson: string (The main point of contact)
 * - phoneNumber: string
 * - baseAddress: string
 * - serviceAreaText: string
 * - vehicleTypes: string[] (An array of vehicle types, e.g., ["Motorcycle", "Van"])
 */
router.post(
  '/delivery-partners',
  // Basic validation middleware
  [
    body('userId').isUUID().withMessage('User ID must be a valid UUID.'),
    body('companyName').notEmpty().withMessage('Company name is required.'),
    body('contactPerson').notEmpty().withMessage('Contact person is required.'),
    body('phoneNumber').notEmpty().withMessage('Phone number is required.'),
  ],
  async (req: Request, res: Response) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      userId,
      companyName,
      contactPerson,
      phoneNumber,
      baseAddress,
      serviceAreaText,
      vehicleTypes,
    } = req.body;

    try {
      // Create the DeliveryPartnerProfile in the database
      const newProfile = await prisma.deliveryPartnerProfile.create({
        data: {
          userId,
          companyName,
          contactPerson,
          phoneNumber,
          baseAddress,
          serviceAreaText,
          vehicleTypes,
        },
      });

      return res.status(201).json(newProfile);
    } catch (error) {
      console.error('Error creating Delivery Partner profile:', error);
      return res.status(500).json({ error: 'Internal server error.' });
    }
  }
);

/**
 * @route GET /api/profiles/delivery-partners
 * @desc Get all Delivery Partner profiles.
 * @access Public (or protected)
 */
router.get('/delivery-partners', async (req: Request, res: Response) => {
  try {
    // Fetch all Delivery Partner profiles from the database
    const profiles = await prisma.deliveryPartnerProfile.findMany();

    return res.status(200).json(profiles);
  } catch (error) {
    console.error('Error fetching Delivery Partner profiles:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// --- LABOR WORKER PROFILE ENDPOINTS ---

/**
 * @route POST /api/profiles/labor-workers
 * @desc Create a new Labor Worker profile.
 * @access Public (or protected)
 * @body
 * - userId: string
 * - skills: string[] (e.g., ["Harvesting", "Plowing"])
 * - specialization: LaborSpecialization[] // Now using the enum
 * - availability: string
 * - contactNumber: string
 * - bio: string
 */
router.post(
  '/labor-workers',
  // Basic validation middleware
  [
    body('userId').isUUID().withMessage('User ID must be a valid UUID.'),
    body('contactNumber').notEmpty().withMessage('Contact number is required.'),
  ],
  async (req: Request, res: Response) => {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userId, skills, specialization, availability, contactNumber, bio } = req.body;

    try {
      // Create the LaborWorkerProfile in the database
      const newProfile = await prisma.laborWorkerProfile.create({
        data: {
          userId,
          skills,
          // Pass the specialization field to Prisma
          specialization,
          availability,
          contactNumber,
          bio,
        },
      });

      return res.status(201).json(newProfile);
    } catch (error) {
      console.error('Error creating Labor Worker profile:', error);
      return res.status(500).json({ error: 'Internal server error.' });
    }
  }
);

/**
 * @route GET /api/profiles/labor-workers
 * @desc Get all Labor Worker profiles.
 * @access Public (or protected)
 */
router.get('/labor-workers', async (req: Request, res: Response) => {
  try {
    // Fetch all Labor Worker profiles from the database
    const profiles = await prisma.laborWorkerProfile.findMany();

    return res.status(200).json(profiles);
  } catch (error) {
    console.error('Error fetching Labor Worker profiles:', error);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
