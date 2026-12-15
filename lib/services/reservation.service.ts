import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import type { Reservation } from "@/lib/db/schema";
import { CreateReservationInput, CreateManualReservationInput } from "@/lib/dtos";
import { createTransaction, updateTransactionById, findTransactionsByReservationId } from "./transaction.service";
import { initializeTransaction, refundTransaction } from "@/lib/providers/paystack";
import { v4 as uuidv4 } from "uuid";
import { sendHtmlEmail } from "@/lib/providers/mailer";
import { getCheckoutTime, CHECKOUT_TIME_LABEL } from "@/lib/db/enums/ReservationStatus";
import bcrypt from "bcryptjs";

interface FrontendReservation {
  id: string;
  roomId: string | null;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  numberOfGuests: number;
  numAdults: number;
  numChildren: number;
  totalPrice: number;
  status: string;
  checkinToken: string | null;
  createdAt: string;
  room?: any;
  transactions?: any[];
  paymentStatus?: string;
}

async function transformReservationForFrontend(r: Reservation): Promise<FrontendReservation> {
  const result: FrontendReservation = {
    id: r.id,
    roomId: r.roomId,
    guestName: r.clientName,
    guestEmail: r.clientEmail,
    guestPhone: r.clientPhone,
    checkInDate: r.checkInDate.toISOString(),
    checkOutDate: r.checkOutDate.toISOString(),
    nights: r.nights,
    numberOfGuests: r.numGuests,
    numAdults: r.numAdults || r.numGuests,
    numChildren: r.numChildren || 0,
    totalPrice: r.amount,
    status: r.status,
    checkinToken: r.checkinToken || null,
    createdAt: r.createdAt.toISOString(),
  };
  try {
    const transactions = await findTransactionsByReservationId(r.id);
    if (transactions && transactions.length > 0) {
      result.transactions = transactions;
      const hasPaid = transactions.some((t: any) => t.status === "paid");
      result.paymentStatus = hasPaid ? "paid" : "pending";
    } else {
      result.paymentStatus = "pending";
    }
  } catch {
    result.paymentStatus = "pending";
  }
  return result;
}

function getBaseUrl(): string {
  return process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000";
}

function generateCheckinToken(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let token = "";
  for (let i = 0; i < 15; i++) {
    token += chars[Math.floor(Math.random() * chars.length)];
  }
  return `DECRAB-${token}`;
}

async function sendReservationConfirmationEmail(reservationId: string): Promise<void> {
  try {
    const reservation = await findReservationById(reservationId);
    if (!reservation) return;
    const baseUrl = getBaseUrl();
    await sendHtmlEmail(
      reservation.guestEmail,
      "Reservation Confirmation - De Crab Hotel & Suites",
      "reservation-confirmation",
      {
        name: reservation.guestName,
        room: reservation.room?.name || "Room",
        checkInDate: new Date(reservation.checkInDate).toLocaleDateString("en-NG", { year: "numeric", month: "long", day: "numeric" }),
        checkOutDate: new Date(reservation.checkOutDate).toLocaleDateString("en-NG", { year: "numeric", month: "long", day: "numeric" }),
        nights: reservation.nights,
        amount: reservation.totalPrice.toLocaleString(),
        reference: reservation.id.slice(0, 8).toUpperCase(),
        frontendUrl: baseUrl,
        id: reservation.id,
        year: new Date().getFullYear(),
        checkoutTime: CHECKOUT_TIME_LABEL,
        logoUrl: `${baseUrl}/image.png`,
      }
    );
  } catch (error) {
    console.error("Failed to send reservation confirmation email:", error);
  }
}

async function sendCheckinTokenEmail(reservationId: string, plainToken: string): Promise<void> {
  try {
    const reservation = await findReservationById(reservationId);
    if (!reservation) return;
    const baseUrl = getBaseUrl();
    await sendHtmlEmail(
      reservation.guestEmail,
      "Your Check-In Token - De Crab Hotel & Suites",
      "checkin-token",
      {
        name: reservation.guestName,
        token: plainToken,
        reference: reservation.id.slice(0, 8).toUpperCase(),
        checkInDate: new Date(reservation.checkInDate).toLocaleDateString("en-NG", { year: "numeric", month: "long", day: "numeric" }),
        checkOutDate: new Date(reservation.checkOutDate).toLocaleDateString("en-NG", { year: "numeric", month: "long", day: "numeric" }),
        checkoutTime: CHECKOUT_TIME_LABEL,
        frontendUrl: baseUrl,
        id: reservation.id,
        year: new Date().getFullYear(),
        logoUrl: `${baseUrl}/image.png`,
      }
    );
  } catch (error) {
    console.error("Failed to send checkin token email:", error);
  }
}

async function sendCheckedInEmail(reservationId: string): Promise<void> {
  try {
    const reservation = await findReservationById(reservationId);
    if (!reservation) return;
    const baseUrl = getBaseUrl();
    await sendHtmlEmail(
      reservation.guestEmail,
      "Check-In Confirmed - De Crab Hotel & Suites",
      "checked-in",
      {
        name: reservation.guestName,
        reference: reservation.id.slice(0, 8).toUpperCase(),
        checkOutDate: new Date(reservation.checkOutDate).toLocaleDateString("en-NG", { year: "numeric", month: "long", day: "numeric" }),
        checkoutTime: CHECKOUT_TIME_LABEL,
        frontendUrl: baseUrl,
        id: reservation.id,
        year: new Date().getFullYear(),
        logoUrl: `${baseUrl}/image.png`,
      }
    );
  } catch (error) {
    console.error("Failed to send checked-in email:", error);
  }
}

export async function createReservation(data: CreateReservationInput): Promise<{ reservation: FrontendReservation; authUrl: string }> {
  // Rooms moved to SpotStock; new bookings are built in the next phase.
  throw new Error("Online booking is coming soon. Please contact the hotel to book your stay.");
}

export async function createBankTransferReservation(data: CreateReservationInput): Promise<{ reservation: FrontendReservation }> {
  // Rooms moved to SpotStock; new bookings are built in the next phase.
  throw new Error("Online booking is coming soon. Please contact the hotel to book your stay.");
}

export async function createManualReservation(data: CreateManualReservationInput): Promise<FrontendReservation> {
  // Rooms moved to SpotStock; new bookings are built in the next phase.
  throw new Error("Manual reservations are paused while room management moves to the new system.");
}

export async function findAllReservations(): Promise<FrontendReservation[]> {
  const db = getDb();
  const reservations = await db.select().from(schema.reservation);
  return Promise.all(reservations.map(transformReservationForFrontend));
}

export async function findReservationById(id: string): Promise<FrontendReservation | null> {
  const db = getDb();
  const [reservation] = await db.select().from(schema.reservation).where(eq(schema.reservation.id, id));
  if (!reservation) return null;
  return transformReservationForFrontend(reservation);
}

export async function findReservationsByRoom(roomId: string): Promise<FrontendReservation[]> {
  const db = getDb();
  const reservations = await db.select().from(schema.reservation).where(eq(schema.reservation.roomId, roomId));
  return Promise.all(reservations.map(transformReservationForFrontend));
}

export async function updateReservationStatus(id: string, status: string): Promise<FrontendReservation | null> {
  const db = getDb();
  const reservation = await findReservationById(id);
  if (!reservation) throw new Error("Reservation not found");

  // Only paid reservations can be checked out
  if (status === "checked_out") {
    if (reservation.paymentStatus !== "paid") {
      throw new Error("Only reservations with paid transactions can be checked out");
    }
    if (reservation.status !== "checked_in") {
      throw new Error("Only checked-in reservations can be checked out");
    }
  }

  // On cancellation, refund the transaction
  if (status === "cancelled" && reservation.status !== "cancelled") {
    const tx = reservation.transactions?.[0];
    if (tx && tx.status === "paid") {
      if (tx.paymentMethod === "paystack" && tx.transactionReference) {
        try {
          const refundResult = await refundTransaction(tx.transactionReference, tx.amount);
          if (!refundResult?.status) {
            throw new Error("Paystack refund failed");
          }
        } catch (err: any) {
          throw new Error(`Refund failed: ${err.message}`);
        }
      }
      await updateTransactionById(Number(tx.id), { status: "refunded" });
    }
  }

  await db.update(schema.reservation).set({ status }).where(eq(schema.reservation.id, id));
  return findReservationById(id);
}

export async function checkinReservation(id: string, plainToken: string): Promise<FrontendReservation | null> {
  const db = getDb();
  const [reservation] = await db.select().from(schema.reservation).where(eq(schema.reservation.id, id));
  if (!reservation) throw new Error("Reservation not found");

  if (reservation.status !== "paid_not_checked_in") {
    throw new Error("Reservation is not in a paid (not checked-in) state");
  }

  if (!reservation.checkinToken) {
    throw new Error("No check-in token found for this reservation");
  }

  const tokenValid = await bcrypt.compare(plainToken, reservation.checkinToken);
  if (!tokenValid) {
    throw new Error("Invalid check-in token");
  }

  // Check that checkout date+time has not passed
  const checkoutTime = getCheckoutTime(reservation.checkOutDate);
  if (new Date() > checkoutTime) {
    throw new Error("Check-out time has already passed. Cannot check in.");
  }

  await db.update(schema.reservation).set({ status: "checked_in" }).where(eq(schema.reservation.id, id));
  await sendCheckedInEmail(id);
  return findReservationById(id);
}

export async function checkoutReservation(id: string): Promise<FrontendReservation | null> {
  const db = getDb();
  const reservation = await findReservationById(id);
  if (!reservation) throw new Error("Reservation not found");
  if (reservation.status !== "checked_in") {
    throw new Error("Only checked-in reservations can be checked out");
  }
  await db.update(schema.reservation).set({ status: "checked_out" }).where(eq(schema.reservation.id, id));
  return findReservationById(id);
}

export async function cancelReservation(id: string): Promise<FrontendReservation | null> {
  const db = getDb();
  const reservation = await findReservationById(id);
  if (!reservation) throw new Error("Reservation not found");

  const now = new Date();
  const checkInDate = new Date(reservation.checkInDate);
  checkInDate.setHours(12, 0, 0, 0);
  if (now > checkInDate) throw new Error("Cannot cancel after 12pm on check-in day. No refunds once check-in date starts.");

  // Refund the transaction if paid
  const tx = reservation.transactions?.[0];
  if (tx && tx.status === "paid") {
    if (tx.paymentMethod === "paystack" && tx.transactionReference) {
      try {
        const refundResult = await refundTransaction(tx.transactionReference, tx.amount);
        if (!refundResult?.status) {
          throw new Error("Paystack refund failed");
        }
      } catch (err: any) {
        throw new Error(`Refund failed: ${err.message}`);
      }
    }
    await updateTransactionById(Number(tx.id), { status: "refunded" });
  }

  await db.update(schema.reservation).set({ status: "cancelled" }).where(eq(schema.reservation.id, id));
  return findReservationById(id);
}

export async function cancelReservationManually(id: string): Promise<FrontendReservation | null> {
  const db = getDb();
  const reservation = await findReservationById(id);
  if (!reservation) throw new Error("Reservation not found");

  // Refund the transaction if paid
  const tx = reservation.transactions?.[0];
  if (tx && tx.status === "paid") {
    if (tx.paymentMethod === "paystack" && tx.transactionReference) {
      try {
        const refundResult = await refundTransaction(tx.transactionReference, tx.amount);
        if (!refundResult?.status) {
          throw new Error("Paystack refund failed");
        }
      } catch (err: any) {
        throw new Error(`Refund failed: ${err.message}`);
      }
    }
    await updateTransactionById(Number(tx.id), { status: "refunded" });
  }

  await db.update(schema.reservation).set({ status: "cancelled" }).where(eq(schema.reservation.id, id));
  return findReservationById(id);
}

export async function deleteReservation(id: string): Promise<boolean> {
  const db = getDb();
  const result = await db.delete(schema.reservation).where(eq(schema.reservation.id, id)).returning();
  return result.length > 0;
}

// Cascade helper: when a transaction status changes, update the linked reservation
export async function cascadeReservationFromTransaction(transactionId: number, transactionStatus: string): Promise<void> {
  const db = getDb();
  const [reservation] = await db.select().from(schema.reservation).where(eq(schema.reservation.transactionId, transactionId));
  if (!reservation) return;

  let newStatus: string | null = null;
  if (transactionStatus === "paid") {
    if (reservation.status === "pending") {
      newStatus = "paid_not_checked_in";
      await sendReservationConfirmationEmail(reservation.id);
      // Generate and send checkin token
      const plainToken = generateCheckinToken();
      const hashedToken = await bcrypt.hash(plainToken, 10);
      await db.update(schema.reservation).set({ checkinToken: hashedToken }).where(eq(schema.reservation.id, reservation.id));
      await sendCheckinTokenEmail(reservation.id, plainToken);
    }
  } else if (transactionStatus === "refunded" || transactionStatus === "failed") {
    if (reservation.status !== "checked_out" && reservation.status !== "cancelled") {
      newStatus = "cancelled";
    }
  }

  if (newStatus) {
    await db.update(schema.reservation).set({ status: newStatus }).where(eq(schema.reservation.id, reservation.id));
  }
}
