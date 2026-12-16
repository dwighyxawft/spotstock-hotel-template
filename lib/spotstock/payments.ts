import "server-only";
import { spotstockClient } from "./client";
import type { SpotstockPaymentResponse } from "./types";

/**
 * POST /payments (capability: payments.verify)
 * 201 = new reference created; 200 = existing reference returned;
 * 422 = invalid input.
 */
export async function createPaymentReference(input: {
  kind: "order" | "booking";
  transactionId: number;
}): Promise<{ created: boolean; payment: SpotstockPaymentResponse["data"] }> {
  const res = await spotstockClient.post<SpotstockPaymentResponse>("/payments", {
    kind: input.kind,
    transaction_id: input.transactionId,
  });
  // 201 (created) and 200 (existing reference) both return the payment record.
  return { created: true, payment: res.data };
}

/** GET /payments/{reference} (capability: payments.verify) — always no-store. */
export async function getPayment(reference: string): Promise<SpotstockPaymentResponse["data"]> {
  const res = await spotstockClient.get<SpotstockPaymentResponse>(
    `/payments/${encodeURIComponent(reference)}`,
    { revalidate: "no-store" }
  );
  return res.data;
}

/**
 * POST /payments/{reference}/verify (capability: payments.verify)
 * A successful verify does NOT mean the booking was confirmed by staff:
 * always check advance_status and automatic_failure on the result.
 */
export async function verifyPayment(reference: string): Promise<SpotstockPaymentResponse["data"]> {
  const res = await spotstockClient.post<SpotstockPaymentResponse>(
    `/payments/${encodeURIComponent(reference)}/verify`
  );
  return res.data;
}
