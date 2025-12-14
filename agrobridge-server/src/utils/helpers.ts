
import { randomBytes } from "crypto";
import axios from "axios";

/**
 * Generates a unique transaction reference number.
 * Format: AGRO-YYYYMMDD-XXXXXXXX
 * @returns A unique string for transaction reference.
 */
export const generateTransactionReference = (): string => {
  const date = new Date();
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  const randomPart = randomBytes(4).toString("hex").toUpperCase();

  return `AGRO-${year}${month}${day}-${randomPart}`;
};


export const flw = axios.create({
  baseURL: process.env.FLW_BASE_URL || "https://api.flutterwave.com/v3",
  headers: {
    Authorization: `Bearer ${process.env.FLW_SECRET_KEY}`,
    "Content-Type": "application/json",
  },
});


