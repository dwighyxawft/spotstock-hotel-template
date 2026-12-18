import "server-only";
import { sendHtmlEmail } from "@/lib/providers/mailer";
import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { minorToDecimal } from "@/lib/money";
import type { BookingRequest, BookingPayment, Guest } from "@/lib/db/schema";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
}

function notificationEmail(): string | null {
  return process.env.HOTEL_NOTIFICATION_EMAIL || null;
}

function wrapHtml(title: string, bodyRows: [string, string][], note?: string, cta?: { href: string; label: string }): string {
  const rows = bodyRows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 0;color:#8a7f6f;font-size:14px;">${escapeHtml(label)}</td><td style="padding:8px 0;color:#1f1a14;font-size:14px;font-weight:600;text-align:right;">${value}</td></tr>`
    )
    .join("");
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f6f3ee;font-family:Georgia,serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f3ee;padding:32px 16px;"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e8e2d8;">
<tr><td style="padding:24px 32px;background:#1f1a14;text-align:center;">
<h1 style="color:#d4af37;font-size:18px;margin:0;letter-spacing:2px;">DE CRAB HOTEL &amp; SUITES</h1>
</td></tr>
<tr><td style="padding:32px;">
<h2 style="color:#1f1a14;font-size:22px;margin:0 0 16px;">${escapeHtml(title)}</h2>
<table role="presentation" width="100%">${rows}</table>
${note ? `<p style="color:#6b6255;font-size:13px;line-height:1.5;margin:16px 0 0;">${escapeHtml(note)}</p>` : ""}
${cta ? `<p style="text-align:center;margin:28px 0 8px;"><a href="${cta.href}" style="background:#d4af37;color:#1f1a14;padding:12px 28px;border-radius:6px;text-decoration:none;font-weight:bold;font-size:15px;">${escapeHtml(cta.label)}</a></p>` : ""}
</td></tr>
<tr><td style="padding:20px 32px;background:#f6f3ee;text-align:center;">
<p style="color:#8a7f6f;font-size:12px;margin:0;">De Crab Hotel &amp; Suites &middot; No 2 Dan Amadi Street, Stream View, Atali Town, Rivers State &middot; 07078000030</p>
</td></tr>
</table></td></tr></table></body></html>`;
}

function textEmail(title: string, rows: [string, string][], note?: string, cta?: { href: string; label: string }): string {
  const lines = rows.map(([l, v]) => `${l}: ${v}`);
  return [title, "", ...lines, note ? `\n${note}` : "", cta ? `\n${cta.label}: ${cta.href}` : "", "", "De Crab Hotel & Suites", "07078000030"].join("\n");
}

async function markEmailSent(
  bookingId: string,
  column: "confirmationEmailSentAt" | "staffEmailSentAt" | "paymentEmailSentAt" | "staffPaymentEmailSentAt"
): Promise<void> {
  const db = getDb();
  await db
    .update(schema.bookingRequests)
    .set({ [column]: new Date(), updatedAt: new Date() })
    .where(eq(schema.bookingRequests.id, bookingId));
}

interface BookingEmailData {
  booking: BookingRequest;
  guest: Guest;
}

function bookingRows(booking: BookingRequest): [string, string][] {
  return [
    ["Room type", escapeHtml(booking.roomTypeName)],
    ["Check-in", booking.checkIn],
    ["Check-out", booking.checkOut],
    ["Nights", String(booking.nights)],
    ["Rooms", String(booking.numberOfRooms)],
    [
      "Amount",
      booking.amount
        ? `${booking.currency} ${booking.amount}`
        : `${booking.currency} ${booking.estimatedAmount} (estimate)`,
    ],
    ["Reference", escapeHtml(booking.externalReference)],
  ];
}

/** Send the post-creation guest + staff emails; never throws. */
export async function sendBookingCreatedEmails(data: BookingEmailData): Promise<void> {
  const { booking, guest } = data;
  const payUrl = `${siteUrl()}/bookings/${booking.publicToken}`;
  const holdNote = booking.reservationExpiresAt
    ? `Your room is held until ${new Date(booking.reservationExpiresAt).toLocaleString("en-NG", { timeZone: "Africa/Lagos" })}. The room is confirmed by the hotel after payment.`
    : "The room is confirmed by the hotel after payment.";

  try {
    if (!booking.confirmationEmailSentAt) {
      await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-key": process.env.BREVO_API_KEY || "",
        },
        body: JSON.stringify({
          sender: { name: process.env.BREVO_SENDER_NAME || "De Crab Hotel & Suites", email: process.env.BREVO_SENDER_EMAIL || "decrab.empire@gmail.com" },
          to: [{ email: guest.email }],
          subject: "We received your booking request - De Crab Hotel & Suites",
          htmlContent: wrapHtml(
            "We received your booking request",
            bookingRows(booking),
            holdNote,
            { href: payUrl, label: "Pay now" }
          ),
          textContent: textEmail("We received your booking request", bookingRows(booking), holdNote, {
            href: payUrl,
            label: "Pay now",
          }),
        }),
      });
      await markEmailSent(booking.id, "confirmationEmailSentAt");
    }
  } catch (error) {
    console.error("Booking confirmation email failed:", error);
  }

  const staff = notificationEmail();
  if (staff) {
    try {
      if (!booking.staffEmailSentAt) {
        await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "api-key": process.env.BREVO_API_KEY || "",
          },
          body: JSON.stringify({
            sender: { name: process.env.BREVO_SENDER_NAME || "De Crab Hotel & Suites", email: process.env.BREVO_SENDER_EMAIL || "decrab.empire@gmail.com" },
            to: [{ email: staff }],
            subject: `New booking request ${booking.externalReference} - De Crab Hotel & Suites`,
            htmlContent: wrapHtml(
              "New booking request",
              [
                ...bookingRows(booking),
                ["Guest", escapeHtml(guest.name)],
                ["Guest email", escapeHtml(guest.email)],
                ["Guest phone", escapeHtml(guest.phone)],
              ],
              booking.specialRequests ? `Special requests: ${booking.specialRequests}` : undefined
            ),
            textContent: textEmail(
              "New booking request",
              [
                ...bookingRows(booking),
                ["Guest", guest.name],
                ["Guest email", guest.email],
                ["Guest phone", guest.phone],
              ],
              booking.specialRequests ? `Special requests: ${booking.specialRequests}` : undefined
            ),
          }),
        });
        await markEmailSent(booking.id, "staffEmailSentAt");
      }
    } catch (error) {
      console.error("Staff booking email failed:", error);
    }
  }
}

/** Send the payment-received email once; never throws. */
export async function sendPaymentReceivedEmail(data: BookingEmailData & { payment: BookingPayment }): Promise<void> {
  const { booking, guest, payment } = data;
  const bookingUrl = `${siteUrl()}/bookings/${booking.publicToken}`;
  try {
    if (booking.paymentEmailSentAt) return;
    await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": process.env.BREVO_API_KEY || "",
      },
      body: JSON.stringify({
        sender: { name: process.env.BREVO_SENDER_NAME || "De Crab Hotel & Suites", email: process.env.BREVO_SENDER_EMAIL || "decrab.empire@gmail.com" },
        to: [{ email: guest.email }],
        subject: "Payment received - De Crab Hotel & Suites",
        htmlContent: wrapHtml(
          "Payment received",
          [
            ["Amount", `${payment.currency} ${minorToDecimal(BigInt(payment.amountMinor))}`],
            ["Reference", escapeHtml(payment.reference)],
          ],
          "Thank you for your payment. The hotel will confirm your reservation shortly.",
          { href: bookingUrl, label: "View your booking" }
        ),
        textContent: textEmail(
          "Payment received",
          [
            ["Amount", `${payment.currency} ${minorToDecimal(BigInt(payment.amountMinor))}`],
            ["Reference", payment.reference],
          ],
          "Thank you for your payment. The hotel will confirm your reservation shortly.",
          { href: bookingUrl, label: "View your booking" }
        ),
      }),
    });
    await markEmailSent(booking.id, "paymentEmailSentAt");
  } catch (error) {
    console.error("Payment received email failed:", error);
  }
}

/** Send the hotel's payment-received notification once; never throws. */
export async function sendStaffPaymentReceivedEmail(data: BookingEmailData & { payment: BookingPayment }): Promise<void> {
  const { booking, guest, payment } = data;
  const staff = notificationEmail();
  if (!staff || booking.staffPaymentEmailSentAt) return;

  const amount = minorToDecimal(BigInt(payment.amountMinor));
  try {
    await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-key": process.env.BREVO_API_KEY || "",
      },
      body: JSON.stringify({
        sender: { name: process.env.BREVO_SENDER_NAME || "De Crab Hotel & Suites", email: process.env.BREVO_SENDER_EMAIL || "decrab.empire@gmail.com" },
        to: [{ email: staff }],
        subject: `Payment received for ${booking.externalReference} - De Crab Hotel & Suites`,
        htmlContent: wrapHtml(
          "Payment received",
          [
            ...bookingRows(booking),
            ["Guest", escapeHtml(guest.name)],
            ["Guest email", escapeHtml(guest.email)],
            ["Amount paid", `${escapeHtml(payment.currency)} ${escapeHtml(amount)}`],
            ["Paystack reference", escapeHtml(payment.reference)],
          ],
          "Verify the payment in the admin area before confirming the reservation in SpotStock."
        ),
        textContent: textEmail(
          "Payment received",
          [
            ...bookingRows(booking),
            ["Guest", guest.name],
            ["Guest email", guest.email],
            ["Amount paid", `${payment.currency} ${amount}`],
            ["Paystack reference", payment.reference],
          ],
          "Verify the payment in the admin area before confirming the reservation in SpotStock."
        ),
      }),
    });
    await markEmailSent(booking.id, "staffPaymentEmailSentAt");
  } catch (error) {
    console.error("Staff payment email failed:", error);
  }
}
