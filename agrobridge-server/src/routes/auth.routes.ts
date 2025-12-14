// src/routes/auth.routes.ts
import { Router } from 'express';
// FIX: Import only generateCustomToken function (signup was removed)
import { generateCustomToken } from '../controllers/auth.controller';

const router = Router();

// Route to generate a custom Firebase token for login
router.post('/generate-custom-token', generateCustomToken);

export default router;