import { authenticateToken } from '../middlewares/authenticateToken';
import { Router, Response } from 'express';
import { CustomRequest } from "../middlewares/authenticateToken";
import { generateTransactionReference, flw } from '../utils/helpers';


export const Init = async (req: CustomRequest, res: Response) => {
    // body: { amount, currency, orderId, userId, email, name, redirectUrl }
    try {
        const { amount, currency = "NGN", orderId, userId, email, name, redirectUrl } = req.body;
        const tx_ref = generateTransactionReference()

        // Persist intent in DB with status="pending" (orderId, userId, amount, tx_ref)

        const payload = {
            tx_ref,
            amount,
            currency,
            redirect_url: redirectUrl, // e.g. https://app.yourdomain.com/payment/callback
            customer: { email, name },
            payment_options: "card,banktransfer,ussd",
            customizations: {
                title: "AgroBridge Checkout",
                description: `Order ${orderId}`,     
                logo: "https://yourdomain.com/logo.png",
            },
            meta: { orderId, userId },
        };

        const { data } = await flw.post("/payments", payload);

        if (data?.status !== "success") return res.status(400).json({ error: "Init failed", data });

        // return checkout link for hosted flow
        return res.json({
            link: data.data.link,
            tx_ref,
            flw_ref: data.data.flw_ref,
            id: data.data.id,
        });
    } catch (err: any) {
        console.error(err.response?.data || err.message);
        return res.status(500).json({ error: "Server error" });
    }
}

export const verify = async (req: CustomRequest, res: Response) =>{
const { id } = req.params;
  try {
    const { data } = await flw.get(`/transactions/${id}/verify`);
    if (data?.status !== "success") return res.status(400).json({ error: "Verify failed", data });

    const tx = data.data;
    // Check chargecode/status == "successful" and currency/amount match your stored intent
    // Update order/payment status in DB if valid
    return res.json({ ok: true, tx });
  } catch (err: any) {
    console.error(err.response?.data || err.message);
    return res.status(500).json({ error: "Server error" });
  }
}