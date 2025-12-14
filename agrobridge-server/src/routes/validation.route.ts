import express from 'express';
import { Request, Response } from 'express';
import prisma from '../utils/prisma';


const router = express.Router();

// Email validation route
interface ValidateEmailRequestBody {
  email: string;
}

interface ValidationResponse {
  exists?: boolean;
  message: string;
  errors?: Array<{
    msg: string;
    param: string;
    location: string;
    value?: string;
  }>;
}

interface ValidatePhoneRequestBody {
  phone: string;
}

router.post(
  '/validate-email',

  async (req: Request<{}, {}, ValidateEmailRequestBody>, res: Response<ValidationResponse>) => {
    const foundUser = await prisma.user.findUnique({ where: { email: req.body.email } });
    if (foundUser) {
      return res.status(200).json({ exists: true, message: 'This email is already in use.' });
    }
    return res.status(200).json({ exists: false, message: 'Email format is available.' });
  }
);

// Phone number validation route
router.post('/validate-phone', [
], async (req: Request<{}, {}, ValidatePhoneRequestBody>, res: Response<ValidationResponse>) => {
  const foundUser = await prisma.user.findUnique({ where: { phoneNumber: req.body.phone } });
  if (foundUser) {
    return res.status(200).json({ exists: true, message: 'This phone number is already in use.' });
  }
  return res.status(200).json({ exists: false, message: 'Phone number format is available.' });
}
);

export default router;