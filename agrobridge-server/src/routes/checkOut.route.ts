import { Router, Response, raw } from 'express';
import { authenticateToken } from '../middlewares/authenticateToken';
import { CustomRequest } from "../middlewares/authenticateToken";
import { Init, verify } from '../services/checkOut.service';
import { flw } from '../utils/helpers';


const router = Router();
router.post('/init', Init);
router.post('/verify/:id', verify);
// POST /api/payments/webhook
router.post("/webhook", raw({ type: "application/json" }), async (req, res) => {
  const signature = req.headers["verif-hash"];
  if (!signature || signature !== process.env.FLW_HASH) return res.sendStatus(401);

  const event = JSON.parse(req.body.toString());
  // event.data.id -> transaction id; status -> "successful"
  // Verify again to be sure
  try {
    const { data } = await flw.get(`/transactions/${event.data.id}/verify`);
    if (data?.status === "success") {
      // reconcile: match tx_ref/meta.orderId; mark paid if matches and amount/currency ok
    }
  } catch (err:any) {
    console.error("Webhook verify failed", err.response?.data || err.message);
  }
  return res.sendStatus(200);
});




export default router;
