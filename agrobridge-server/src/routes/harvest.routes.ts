import { Router } from "express";
import { recordHarvestSettlement } from "../controllers/harvest.controller";
import { authenticateToken } from "../middlewares/authenticateToken";

const router = Router();

// Admin records harvest settlement (profit sharing)
router.post("/settle", authenticateToken, recordHarvestSettlement);

export default router;
