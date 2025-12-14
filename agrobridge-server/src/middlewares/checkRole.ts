// src/middlewares/checkRole.ts

import { Response, NextFunction } from 'express';
import { UserRole } from '@prisma/client';
import { CustomRequest } from './authenticateToken';
import prisma from '../utils/prisma'; // Import prisma to make database queries
import { RoleHierarchy } from "../config/roles";


/**
 * Middleware to check if the authenticated user has one of the required roles.
 */
export const checkRole = (roles: UserRole | UserRole[]) => {
  return (req: CustomRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res
        .status(401)
        .json({ message: "Unauthorized. User information missing." });
    }

    const userRole = req.user.role;

    // ✅ Case 1: Array of allowed roles → direct check
    if (Array.isArray(roles)) {
      if (!roles.includes(userRole)) {
        return res.status(403).json({
          message: "Forbidden. You do not have the required permissions.",
        });
      }
      return next();
    }

    // ✅ Case 2: Single role → compare privilege level using RoleHierarchy
    const userLevel = RoleHierarchy[userRole];
    const requiredLevel = RoleHierarchy[roles];

    if (userLevel < requiredLevel) {
      return res.status(403).json({
        message: "Forbidden. You do not have the required permissions.",
      });
    }

    return next();
  };
};


/**
 * Middleware to specifically check if a LABOR_WORKER is a DELIVERY_PERSON.
 */
// export const checkDeliveryPersonSpecialization = () => {
//   return async (req: CustomRequest, res: Response, next: NextFunction) => {
//     // We must check if the user is a LABOR_WORKER first
//     if (req.user?.role !== UserRole.LABOR_WORKER) {
//       return res.status(403).json({ message: 'Forbidden. This action is reserved for labor workers.' });
//     }

//     try {
//       // Fetch the full user profile including the laborWorkerProfile
//       const userWithProfile = await prisma.user.findUnique({
//         where: { firebaseUid: req.user.id },
//         include: {
//           laborWorkerProfile: {
//             select: {
//               specialization: true
//             }
//           }
//         }
//       });

//       const specialization = userWithProfile?.laborWorkerProfile?.specialization;
      
//       // Check for the specialization within the laborWorkerProfile
//       const isDeliveryPerson = specialization?.includes(LaborSpecialization.DELIVERY_PERSON);

//       if (!isDeliveryPerson) {
//         return res.status(403).json({ message: 'Forbidden. This action is reserved for delivery personnel.' });
//       }

//       next();
//     } catch (error: any) {
//       console.error("Error checking specialization:", error);
//       return res.status(500).json({ message: 'Internal server error while checking specialization.' });
//     }
//   };
// };
