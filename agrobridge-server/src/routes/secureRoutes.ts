// backend/src/routes/secureRoutes.ts
import { Router } from "express";
import { verifyFirebaseToken } from "../middlewares/authMiddleware";

const router = Router();

router.get("/profile", verifyFirebaseToken, (req, res) => {
  res.json({ message: "This is a protected route", user: (req as any).user });
});

export default router;
