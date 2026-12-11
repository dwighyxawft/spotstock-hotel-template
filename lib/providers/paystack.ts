import { InitializeTransactionResponse, VerifyTransactionResponse, PaystackRefundResponse } from "@/lib/db/types/paystack.types";

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const BASE_URL = "https://api.paystack.co";

export async function initializeTransaction(
  email: string,
  amount: number,
  reference?: string,
  callbackUrl?: string
): Promise<InitializeTransactionResponse> {
  if (!PAYSTACK_SECRET_KEY) {
    throw new Error("PAYSTACK_SECRET_KEY is not set. Add it to your environment variables.");
  }
  const response = await fetch(`${BASE_URL}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: Math.round(amount * 100),
      reference,
      callback_url: callbackUrl || `${process.env.FRONTEND_URL}/reservation/verify`,
    }),
  });

  const data = await response.json();
  if (!response.ok || !data.status) {
    throw new Error(`Paystack initialization failed: ${data.message || response.statusText}`);
  }
  return data;
}

export async function verifyTransaction(
  reference: string
): Promise<VerifyTransactionResponse> {
  if (!PAYSTACK_SECRET_KEY) {
    throw new Error("PAYSTACK_SECRET_KEY is not set. Add it to your environment variables.");
  }
  const response = await fetch(`${BASE_URL}/transaction/verify/${reference}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
  });

  return response.json();
}

export async function refundTransaction(
  reference: string,
  amount?: number
): Promise<PaystackRefundResponse> {
  if (!PAYSTACK_SECRET_KEY) {
    throw new Error("PAYSTACK_SECRET_KEY is not set. Add it to your environment variables.");
  }
  const body: Record<string, any> = { transaction_reference: reference };
  if (amount) body.amount = amount * 100;

  const response = await fetch(`${BASE_URL}/refund`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  return response.json();
}

export function verifyWebhookSignature(payload: string, signature: string): boolean {
  const crypto = require("crypto");
  const hash = crypto
    .createHmac("sha512", PAYSTACK_SECRET_KEY!)
    .update(payload)
    .digest("hex");
  return hash === signature;
}
