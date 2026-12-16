"use server";

import { z } from "zod";
import { randomBytes, randomUUID } from "crypto";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getDb, schema } from "@/lib/db";
import { eq, and } from "drizzle-orm";
import { getRoomType, getRoomTypeAvailability } from "@/lib/spotstock/hotel";
import { createBookingRequest } from "@/lib/spotstock/bookings";
import { isSpotStockError } from "@/lib/spotstock/errors";
import { resolveGuest, ensureGuestLinked, GUEST_CONFLICT_MESSAGE } from "@/lib/guests/resolveGuest";
import { nightsBetween, todayInLagos } from "@/lib/dates";
import { decimalToMinor } from "@/lib/money";
import { sendBookingCreatedEmails } from "@/lib/emails/booking-emails";

export interface BookingActionResult {
  error?: string;
  fieldErrors?: Record<string, string>;
  bookingUrl?: string;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_STAY_NIGHTS = 31;

const createBookingSchema = z.object({
  roomTypeId: z.coerce.number().int().positive(),
  name: z.string().min(2, "Please enter your full name").max(255),
  email: z.string().email("Please enter a valid email address").max(255),
  phone: z.string().min(7, "Please enter a valid phone number").max(40),
  checkIn: z.string().regex(DATE_PATTERN, "Choose a valid check-in date"),
  checkOut: z.string().regex(DATE_PATTERN, "Choose a valid check-out date"),
  numberOfRooms: z.coerce.number().int().min(1, "At least 1 room").max(50),
  adults: z.coerce.number().int().min(1, "At least 1 adult"),
  children: z.coerce.number().int().min(0).default(0),
  specialRequests: z.string().max(2000).optional(),
  // Honeypot: real guests never fill this; bots do.
  company: z.string().max(0).optional().or(z.literal("")),
});

// Simple in-memory IP rate limiter (per server instance).
const attemptLog = new Map<string, number[]>();
const RATE_LIMIT_MS = 60_000;
const RATE_LIMIT_MAX = 5;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const attempts = (attemptLog.get(ip) || []).filter((t) => now - t < RATE_LIMIT_MS);
  attempts.push(now);
  attemptLog.set(ip, attempts);
  return attempts.length > RATE_LIMIT_MAX;
}

export async function createBooking(_prev: unknown, formData: FormData): Promise<BookingActionResult> {
  const honeypot = String(formData.get("company") ?? "");
  if (honeypot) return {}; // silently ignore bots

  const headerList = await headers();
  const ip = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip)) {
    return { error: "Too many attempts. Please wait a minute and try again." };
  }

  const parsed = createBookingSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] = issue.message;
    }
    return { error: "Please correct the highlighted fields.", fieldErrors };
  }
  const input = parsed.data;

  if (input.checkOut <= input.checkIn) {
    return { error: "Check-out must be after check-in.", fieldErrors: { checkOut: "Check-out must be after check-in." } };
  }
  const nights = nightsBetween(input.checkIn, input.checkOut);
  if (nights > MAX_STAY_NIGHTS) {
    return { error: `Stays are limited to ${MAX_STAY_NIGHTS} nights.` };
  }
  if (input.checkIn < todayInLagos()) {
    return { error: "Check-in cannot be in the past.", fieldErrors: { checkIn: "Check-in cannot be in the past." } };
  }

  try {
    const db = getDb();

    const room = await getRoomType(input.roomTypeId);
    if (!room) return { error: "This room type is no longer available." };
    if (room.base_nightly_rate === null) {
      return { error: "This room type cannot be booked online. Please contact the hotel." };
    }
    const capacity = room.capacity?.adults ?? 0;
    const capacityChildren = room.capacity?.children ?? 0;
    if (input.adults + input.children > (capacity + capacityChildren) * input.numberOfRooms) {
      return { error: "Too many guests for the number of rooms selected." };
    }

    // Re-check availability on the server; never trust the browser.
    let availability: Awaited<ReturnType<typeof getRoomTypeAvailability>> = null;
    try {
      availability = await getRoomTypeAvailability(input.roomTypeId, {
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        adults: input.adults,
        children: input.children,
      });
    } catch (error) {
      if (error instanceof Error && error.name === "AvailabilityValidationError") {
        return { error: error.message };
      }
      return { error: "We couldn't confirm availability right now. Please try again shortly." };
    }
    const availableRooms = availability?.available_rooms;
    if (availableRooms === null || availableRooms === undefined || availableRooms < input.numberOfRooms) {
      return { error: "Not available for these dates. Please adjust your dates or contact the hotel." };
    }

    // Guest identity + SpotStock linking.
    const guest = await resolveGuest({ name: input.name, email: input.email, phone: input.phone });
    const linked = await ensureGuestLinked(guest);
    if (linked.spotstockStatus === "conflict") {
      return { error: GUEST_CONFLICT_MESSAGE };
    }
    if (linked.spotstockStatus !== "linked") {
      return { error: "We couldn't process your booking automatically. Please try again shortly." };
    }

    // Generate identifiers FIRST and save them before any SpotStock call.
    const externalReference = `BK-${randomBytes(12).toString("base64url")}`;
    const idempotencyKey = `idem-${randomUUID()}`;
    const publicToken = randomBytes(32).toString("base64url");
    const estimatedMinor = decimalToMinor(room.base_nightly_rate) * BigInt(nights) * BigInt(input.numberOfRooms);
    const estimatedAmount = `${Number(estimatedMinor) / 100}`;

    const [bookingRow] = await db
      .insert(schema.bookingRequests)
      .values({
        publicToken,
        guestId: guest.id,
        roomTypeId: room.id,
        roomTypeName: room.name,
        numberOfRooms: input.numberOfRooms,
        adults: input.adults,
        children: input.children,
        specialRequests: input.specialRequests?.trim() || null,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        nights,
        estimatedAmount,
        currency: room.currency,
        externalReference,
        idempotencyKey,
        localStatus: "creating",
      })
      .returning();

    // Submit to SpotStock; retry once on network failure with the SAME key.
    let remote: Awaited<ReturnType<typeof createBookingRequest>> | null = null;
    let lastErrorMsg: string | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        remote = await createBookingRequest(
          {
            external_reference: externalReference,
            customer_subject: guest.spotstockSubject,
            room_type_id: room.id,
            number_of_rooms: input.numberOfRooms,
            check_in: input.checkIn,
            check_out: input.checkOut,
          },
          idempotencyKey
        );
        break;
      } catch (error) {
        const networkFailure = isSpotStockError(error) && error.status === 0;
        if (networkFailure && attempt === 0) continue;
        if (isSpotStockError(error) && (error.status === 409 || error.status === 422)) {
          lastErrorMsg = "We couldn't submit your booking. Please check your details and try again.";
        } else {
          lastErrorMsg = "We couldn't submit your booking right now. Please try again shortly.";
        }
        console.error(`Booking submit failed (${externalReference}): status ${(error as any)?.status ?? "unknown"}`);
        break;
      }
    }

    if (!remote) {
      await db
        .update(schema.bookingRequests)
        .set({ localStatus: "failed", lastError: lastErrorMsg, updatedAt: new Date() })
        .where(eq(schema.bookingRequests.id, bookingRow.id));
      return { error: lastErrorMsg ?? "We couldn't submit your booking. Please try again." };
    }

    const expiresAt = remote.booking.reservation?.expires_at ? new Date(remote.booking.reservation.expires_at) : null;
    await db
      .update(schema.bookingRequests)
      .set({
        spotstockBookingId: remote.booking.id,
        spotstockStatus: remote.booking.status,
        amount: remote.booking.amount,
        currency: remote.booking.currency,
        reservationState: remote.booking.reservation?.state ?? null,
        reservationExpiresAt: expiresAt,
        submittedAt: remote.booking.submitted_at ? new Date(remote.booking.submitted_at) : new Date(),
        localStatus: "pending_payment",
        updatedAt: new Date(),
      })
      .where(eq(schema.bookingRequests.id, bookingRow.id));

    const savedBooking: typeof schema.bookingRequests.$inferSelect = { ...bookingRow, localStatus: "pending_payment" };
    await sendBookingCreatedEmails({ booking: savedBooking, guest: linked });

    redirect(`/bookings/${publicToken}`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error; // NEXT_REDIRECT
    console.error("createBooking failed unexpectedly");
    return { error: "Something went wrong. Please try again shortly." };
  }
}

export async function payNow(publicToken: string): Promise<void> {
  const db = getDb();
  const [booking] = await db
    .select()
    .from(schema.bookingRequests)
    .where(eq(schema.bookingRequests.publicToken, publicToken));
  if (!booking) redirect("/rooms");

  const [guest] = await db.select().from(schema.guests).where(eq(schema.guests.id, booking.guestId));
  if (!guest || !booking.spotstockBookingId) redirect(`/bookings/${publicToken}`);

  // Only pending, unpaid bookings can be paid.
  if (booking.localStatus !== "pending_payment") redirect(`/bookings/${publicToken}?message=unpaidable`);

  // Hold expired -> mark expired and stop.
  if (booking.reservationExpiresAt && new Date() > new Date(booking.reservationExpiresAt)) {
    await db
      .update(schema.bookingRequests)
      .set({ localStatus: "expired", updatedAt: new Date() })
      .where(eq(schema.bookingRequests.id, booking.id));
    redirect(`/bookings/${publicToken}?message=expired`);
  }

  let [payment] = await db
    .select()
    .from(schema.bookingPayments)
    .where(eq(schema.bookingPayments.bookingRequestId, booking.id));

  if (!payment) {
    // One reference per SpotStock booking; create it through SpotStock first.
    const { createPaymentReference } = await import("@/lib/spotstock/payments");
    const { getPayment } = await import("@/lib/spotstock/payments");
    const result = await createPaymentReference({ kind: "booking", transactionId: booking.spotstockBookingId });
    payment = await db
      .insert(schema.bookingPayments)
      .values({
        bookingRequestId: booking.id,
        reference: result.payment.reference,
        amountMinor: result.payment.amount_minor,
        currency: result.payment.currency,
        localStatus: "pending",
      })
      .returning()
      .then((rows) => rows[0]);
    void getPayment;
  }

  if (payment.localStatus === "paid") redirect(`/bookings/${publicToken}?message=paid`);

  if (payment.paystackAuthorizationUrl) {
    redirect(payment.paystackAuthorizationUrl);
  }

  // Initialize Paystack with the SpotStock amount/currency exactly as returned.
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
  const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: guest.email,
      amount: payment.amountMinor,
      currency: payment.currency,
      reference: payment.reference,
      callback_url: `${siteUrl}/payment/callback`,
      metadata: { bookingToken: publicToken },
    }),
  });
  const paystackData = await paystackRes.json().catch(() => null);

  if (!paystackRes.ok || !paystackData?.status) {
    // Duplicate reference: reuse the saved payment rather than new references.
    console.error(`Paystack init failed for ${payment.reference}: ${paystackData?.message ?? "error"}`);
    redirect(`/bookings/${publicToken}?message=paystack_error`);
  }

  await db
    .update(schema.bookingPayments)
    .set({
      paystackAuthorizationUrl: paystackData.data.authorization_url,
      paystackAccessCode: paystackData.data.access_code,
      updatedAt: new Date(),
    })
    .where(eq(schema.bookingPayments.id, payment.id));

  redirect(paystackData.data.authorization_url);
}

export async function cancelBooking(publicToken: string): Promise<BookingActionResult> {
  const db = getDb();
  const [booking] = await db
    .select()
    .from(schema.bookingRequests)
    .where(eq(schema.bookingRequests.publicToken, publicToken));
  if (!booking || booking.localStatus !== "pending_payment") {
    return { error: "This request can no longer be cancelled online." };
  }

  const [payment] = await db
    .select()
    .from(schema.bookingPayments)
    .where(eq(schema.bookingPayments.bookingRequestId, booking.id));
  if (payment?.localStatus === "paid") {
    return { error: "This request can no longer be cancelled online." };
  }

  try {
    if (booking.spotstockBookingId) {
      const { cancelBookingRequest } = await import("@/lib/spotstock/bookings");
      await cancelBookingRequest(booking.spotstockBookingId);
    }
    await db
      .update(schema.bookingRequests)
      .set({ localStatus: "cancelled", updatedAt: new Date() })
      .where(eq(schema.bookingRequests.id, booking.id));
    return { bookingUrl: `/bookings/${publicToken}` };
  } catch (error) {
    const status = (error as any)?.status;
    if (status === 422 || status === 409) {
      return { error: "This request can no longer be cancelled online. Please contact the hotel." };
    }
    console.error(`Cancel failed: status ${status ?? "unknown"}`);
    return { error: "We couldn't cancel your request right now. Please try again shortly." };
  }
}
