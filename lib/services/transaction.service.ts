import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import type { Transaction } from "@/lib/db/schema";
import { cascadeReservationFromTransaction } from "./reservation.service";

async function lazyCascadeCustomOrder(transactionId: number, status: string): Promise<void> {
  const { cascadeCustomOrderFromTransaction } = await import("./custom-order.service");
  await cascadeCustomOrderFromTransaction(transactionId, status);
}

interface FrontendTransaction {
  id: string;
  reservationId: string;
  amount: number;
  paymentMethod: string;
  transactionReference: string;
  status: string;
  createdAt: string;
  acctNumber?: string;
  acctName?: string;
  bankName?: string;
}

function transformTransactionForFrontend(t: Transaction): FrontendTransaction {
  return {
    id: String(t.id),
    reservationId: "",
    amount: t.amount,
    paymentMethod: t.channel,
    transactionReference: t.reference,
    status: t.status,
    createdAt: t.createdAt.toISOString(),
    acctNumber: t.acctNumber || "",
    acctName: t.acctName || "",
    bankName: t.bankName || "",
  };
}

async function enrichWithReservationId(t: Transaction, db: ReturnType<typeof getDb>): Promise<FrontendTransaction> {
  const [reservation] = await db.select().from(schema.reservation).where(eq(schema.reservation.transactionId, t.id));
  const transformed = transformTransactionForFrontend(t);
  transformed.reservationId = reservation?.id || "";
  return transformed;
}

export async function createTransaction(data: {
  reservationId: string;
  amount: number;
  paymentMethod: string;
  status: string;
  transactionReference?: string;
  customerEmail?: string;
  acctNumber?: string;
  acctName?: string;
  bankName?: string;
}): Promise<{ transaction: Transaction; authUrl: string }> {
  const db = getDb();
  const [transaction] = await db.insert(schema.transactions).values({
    reference: data.transactionReference || "",
    amount: data.amount,
    currency: "NGN",
    status: data.status,
    channel: data.paymentMethod,
    paidAt: new Date(),
    customerEmail: data.customerEmail || "",
    acctNumber: data.acctNumber || "",
    acctName: data.acctName || "",
    bankName: data.bankName || "",
    refunded: false,
  }).returning();

  return { transaction, authUrl: "" };
}

export async function findAllTransactions(): Promise<FrontendTransaction[]> {
  const db = getDb();
  const transactions = await db.select().from(schema.transactions);
  return Promise.all(transactions.map(t => enrichWithReservationId(t, db)));
}

export async function findTransactionById(id: string): Promise<FrontendTransaction | null> {
  const db = getDb();
  const [transaction] = await db.select().from(schema.transactions).where(eq(schema.transactions.id, Number(id)));
  if (!transaction) return null;
  return enrichWithReservationId(transaction, db);
}

export async function findTransactionsByReservationId(reservationId: string): Promise<FrontendTransaction[]> {
  const db = getDb();
  const [reservation] = await db.select().from(schema.reservation).where(eq(schema.reservation.id, reservationId));
  if (!reservation) return [];
  const [transaction] = await db.select().from(schema.transactions).where(eq(schema.transactions.id, reservation.transactionId));
  if (!transaction) return [];
  const transformed = transformTransactionForFrontend(transaction);
  transformed.reservationId = reservationId;
  return [transformed];
}

export async function findTransactionByReference(reference: string): Promise<FrontendTransaction | null> {
  const db = getDb();
  const [transaction] = await db.select().from(schema.transactions).where(eq(schema.transactions.reference, reference));
  if (!transaction) return null;
  return enrichWithReservationId(transaction, db);
}

export async function updateTransactionById(id: number, data: { reservationId?: string; customerEmail?: string; status?: string; reference?: string; acctNumber?: string; acctName?: string; bankName?: string }): Promise<void> {
  const db = getDb();
  const updateData: Record<string, unknown> = {};
  if (data.reference !== undefined) updateData.reference = data.reference;
  if (data.customerEmail !== undefined) updateData.customerEmail = data.customerEmail;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.acctNumber !== undefined) updateData.acctNumber = data.acctNumber;
  if (data.acctName !== undefined) updateData.acctName = data.acctName;
  if (data.bankName !== undefined) updateData.bankName = data.bankName;
  if (Object.keys(updateData).length > 0) {
    await db.update(schema.transactions).set(updateData).where(eq(schema.transactions.id, id));
  }
}

export async function updateTransactionStatus(id: string, status: string): Promise<FrontendTransaction | null> {
  const db = getDb();
  await db.update(schema.transactions).set({ status }).where(eq(schema.transactions.id, Number(id)));
  await cascadeReservationFromTransaction(Number(id), status);
  await lazyCascadeCustomOrder(Number(id), status);
  return findTransactionById(id);
}

export async function updateTransactionByReference(reference: string, status: string): Promise<FrontendTransaction | null> {
  const db = getDb();
  const transaction = await findTransactionByReference(reference);
  if (!transaction) return null;
  await db.update(schema.transactions).set({ status }).where(eq(schema.transactions.id, Number(transaction.id)));
  await cascadeReservationFromTransaction(Number(transaction.id), status);
  await lazyCascadeCustomOrder(Number(transaction.id), status);
  return findTransactionById(String(transaction.id));
}

export async function deleteTransaction(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.transactions).where(eq(schema.transactions.id, Number(id))).returning();
  return result.length > 0;
}

export async function handleChargeSuccess(data: { reference: string }): Promise<void> {
  const db = getDb();
  const [transaction] = await db.select().from(schema.transactions).where(eq(schema.transactions.reference, data.reference));
  if (!transaction) throw new Error("Transaction not found");
  if (transaction.status === "paid") return; // idempotent
  await db.update(schema.transactions)
    .set({ status: "paid", reference: data.reference })
    .where(eq(schema.transactions.id, transaction.id));
  await cascadeReservationFromTransaction(transaction.id, "paid");
  await lazyCascadeCustomOrder(transaction.id, "paid");
}

export async function handleRefundProcessed(data: { transaction_reference: string }): Promise<void> {
  const db = getDb();
  const [transaction] = await db.select().from(schema.transactions).where(eq(schema.transactions.reference, data.transaction_reference));
  if (!transaction) throw new Error("Transaction not found");
  await db.update(schema.transactions)
    .set({ status: "refunded", refunded: true, refundedAt: new Date() })
    .where(eq(schema.transactions.id, transaction.id));
  await cascadeReservationFromTransaction(transaction.id, "refunded");
  await lazyCascadeCustomOrder(transaction.id, "refunded");
}

export async function confirmTransactionPaid(transactionId: string): Promise<FrontendTransaction | null> {
  const db = getDb();
  const [transaction] = await db.select().from(schema.transactions).where(eq(schema.transactions.id, Number(transactionId)));
  if (!transaction) throw new Error("Transaction not found");
  if (transaction.status === "paid") {
    // Already paid — treat as success, don't throw
    return findTransactionById(transactionId);
  }
  await db.update(schema.transactions)
    .set({ status: "paid" })
    .where(eq(schema.transactions.id, transaction.id));
  await cascadeReservationFromTransaction(transaction.id, "paid");
  await lazyCascadeCustomOrder(transaction.id, "paid");
  return findTransactionById(transactionId);
}
