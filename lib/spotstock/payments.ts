import "server-only";

/** POST /payments (capability: payments.verify) — kind: "order" | "booking", transaction_id */
export async function createPayment(
  input: unknown
): Promise<never> {
  void input;
  throw new Error("Not implemented yet");
}

/** GET /payments/{reference} (capability: payments.verify) */
export async function getPayment(reference: string): Promise<unknown> {
  void reference;
  throw new Error("Not implemented yet");
}

/** POST /payments/{reference}/verify (capability: payments.verify) */
export async function verifyPayment(reference: string): Promise<unknown> {
  void reference;
  throw new Error("Not implemented yet");
}
