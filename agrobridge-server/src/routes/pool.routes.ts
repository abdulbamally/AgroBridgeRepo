import { Router } from "express";
import {
  fundInvestorPool,
  fundCompanyPool,
  fundNgoPool,
  fundEscrowPool,
  fundInsurancePool,
} from "../controllers/pool.controller";
import { authenticateToken } from "../middlewares/authenticateToken";

const router = Router();

/**
 * 🔹 Admin funding routes for different pools
 * All require a valid ADMIN bearer token
 */
router.post("/investor/fund", authenticateToken, fundInvestorPool);
router.post("/company/fund", authenticateToken, fundCompanyPool);
router.post("/ngo/fund", authenticateToken, fundNgoPool);

// Extra pools (mainly for testing or seeding purposes)
router.post("/escrow/fund", authenticateToken, fundEscrowPool);
router.post("/insurance/fund", authenticateToken, fundInsurancePool);

export default router;
