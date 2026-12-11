export const runtime = "nodejs";
export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from "next/server";
import { getDb, schema } from "@/lib/db";
import { eq, and, lt, lte } from "drizzle-orm";
import { increaseRoomAvailableCount } from "@/lib/services/room.service";
import { sendHtmlEmail } from "@/lib/providers/mailer";
import { getCheckoutTime, CHECKOUT_TIME_LABEL } from "@/lib/db/enums/ReservationStatus";

function getBaseUrl(): string {
  return process.env.FRONTEND_URL || "http://localhost:3000";
}

async function sendCheckoutReminderEmail(
  email: string,
  name: string,
  reservationId: string,
  reminderMessage: string,
  detailedMessage: string,
  checkOutDate: Date
): Promise<void> {
  try {
    const baseUrl = getBaseUrl();
    await sendHtmlEmail(
      email,
      "Check-Out Reminder - De Crab Hotel & Suites",
      "checkout-reminder",
      {
        name,
        reference: reservationId.slice(0, 8).toUpperCase(),
        checkOutDate: checkOutDate.toLocaleDateString("en-NG", { year: "numeric", month: "long", day: "numeric" }),
        checkoutTime: CHECKOUT_TIME_LABEL,
        reminderMessage,
        detailedMessage,
        frontendUrl: baseUrl,
        id: reservationId,
        year: new Date().getFullYear(),
        logoUrl: `${baseUrl}/image.png`,
      }
    );
  } catch (error) {
    console.error("Failed to send checkout reminder email:", error);
  }
}

export async function GET(request: NextRequest) {
  try {
    const db = getDb();
    const now = new Date();

    // 1. Auto-checkout: reservations that are checked in and whose checkout time has passed
    const checkedIn = await db.select().from(schema.reservation).where(
      and(eq(schema.reservation.status, "checked_in"), lt(schema.reservation.checkOutDate, now))
    );
    for (const r of checkedIn) {
      await db.update(schema.reservation).set({ status: "checked_out" }).where(eq(schema.reservation.id, r.id));
      await increaseRoomAvailableCount(r.roomId);
    }

    // 2. Send reminder emails to checked-in guests
    // Find all checked-in reservations
    const allCheckedIn = await db.select().from(schema.reservation).where(
      eq(schema.reservation.status, "checked_in")
    );

    for (const r of allCheckedIn) {
      const checkoutTime = getCheckoutTime(r.checkOutDate);
      const diff = checkoutTime.getTime() - now.getTime();
      const hoursRemaining = diff / (1000 * 60 * 60);

      if (hoursRemaining > 0 && hoursRemaining <= 2) {
        // 2 hours or less remaining
        let reminderMessage = "";
        let detailedMessage = "";
        if (hoursRemaining > 1) {
          reminderMessage = "Your check-out time is in 2 hours";
          detailedMessage = `This is a friendly reminder that your check-out time is at ${CHECKOUT_TIME_LABEL} today. Please prepare to check out on time to avoid additional charges.`;
        } else {
          reminderMessage = "Your check-out time is in 1 hour";
          detailedMessage = `This is an urgent reminder that your check-out time is at ${CHECKOUT_TIME_LABEL} today, which is in less than 1 hour. Please prepare to check out immediately.`;
        }
        await sendCheckoutReminderEmail(
          r.clientEmail,
          r.clientName,
          r.id,
          reminderMessage,
          detailedMessage,
          r.checkOutDate
        );
      }
    }

    // 3. Cancel pending reservations whose check-in date has passed (older logic, kept for safety)
    const pending = await db.select().from(schema.reservation).where(
      and(eq(schema.reservation.status, "pending"), lte(schema.reservation.checkInDate, now))
    );
    for (const r of pending) {
      await db.update(schema.reservation).set({ status: "cancelled" }).where(eq(schema.reservation.id, r.id));
    }

    return NextResponse.json({
      success: true,
      message: "Cron job executed",
      checkedOut: checkedIn.length,
      cancelledPending: pending.length,
    }, { status: 200 });
  } catch (error) {
    console.error("Cron job error:", error);
    return NextResponse.json({ success: false, error: "Cron job failed" }, { status: 500 });
  }
}
