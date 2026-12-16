import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getDb, schema } from "@/lib/db";
import { eq, and } from "drizzle-orm";
import { spotstock } from "@/lib/spotstock";
import { formatMoney } from "@/lib/money";
import { payNow, cancelBooking } from "../actions";

export const metadata: Metadata = {
  title: "Your booking - De Crab Hotel & Suites",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface PageProps {
  params: { publicToken: string };
  searchParams: Record<string, string | string[] | undefined>;
}

function firstParam(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function StatusBadge({ label, tone }: { label: string; tone: "good" | "warn" | "bad" | "neutral" }) {
  const tones = {
    good: "bg-green-500/15 text-green-300 border-green-500/30",
    warn: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
    bad: "bg-red-500/15 text-red-300 border-red-500/30",
    neutral: "bg-charcoal-800 text-cream-300 border-charcoal-700",
  };
  return <span className={`text-xs px-3 py-1 rounded-full border ${tones[tone]}`}>{label}</span>;
}

function statusTone(status: string): "good" | "warn" | "bad" | "neutral" {
  if (status === "paid") return "good";
  if (status === "pending_payment" || status === "creating") return "warn";
  if (status === "failed" || status === "cancelled" || status === "expired") return "bad";
  return "neutral";
}

export default async function BookingPage({ params, searchParams }: PageProps) {
  const db = getDb();
  const [booking] = await db
    .select()
    .from(schema.bookingRequests)
    .where(eq(schema.bookingRequests.publicToken, params.publicToken));
  if (!booking) notFound();

  const [guest] = await db.select().from(schema.guests).where(eq(schema.guests.id, booking.guestId));
  const [payment] = await db
    .select()
    .from(schema.bookingPayments)
    .where(eq(schema.bookingPayments.bookingRequestId, booking.id));

  // Refresh from SpotStock at most once per 15s per booking (rate limit).
  if (booking.spotstockBookingId && booking.localStatus !== "cancelled") {
    const last = booking.lastRefreshedAt?.getTime() ?? 0;
    if (Date.now() - last > 15_000) {
      try {
        const remote = await spotstock.bookings.getBookingRequest(booking.spotstockBookingId);
        await db
          .update(schema.bookingRequests)
          .set({
            spotstockStatus: remote.status,
            amount: remote.amount,
            currency: remote.currency,
            reservationState: remote.reservation?.state ?? null,
            reservationExpiresAt: remote.reservation?.expires_at ? new Date(remote.reservation.expires_at) : null,
            lastRefreshedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(schema.bookingRequests.id, booking.id));
      } catch {
        // Refresh failure is non-fatal; show what we have locally.
      }
    }
  }

  // Expire unpaid holds past their expiry time.
  const unpaid = booking.localStatus === "pending_payment" || booking.localStatus === "creating";
  const expiredByHold = unpaid && booking.reservationExpiresAt && new Date() > new Date(booking.reservationExpiresAt);
  if (expiredByHold && booking.localStatus !== "expired") {
    await db
      .update(schema.bookingRequests)
      .set({ localStatus: "expired", updatedAt: new Date() })
      .where(and(eq(schema.bookingRequests.id, booking.id), eq(schema.bookingRequests.localStatus, booking.localStatus)));
    booking.localStatus = "expired";
  }

  const message = firstParam(searchParams.message);
  const amountForDisplay = booking.amount ?? booking.estimatedAmount;
  const amountDiffers = booking.amount !== null && booking.amount !== booking.estimatedAmount;
  const canPay = booking.localStatus === "pending_payment" && payment?.localStatus !== "paid";
  const canCancel = booking.localStatus === "pending_payment" && payment?.localStatus !== "paid";

  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />
      <section className="pt-32 pb-20">
        <div className="max-w-2xl mx-auto px-4 md:px-8">
          <h1 className="text-3xl md:text-4xl font-bold text-cream-100 mb-2">Your booking request</h1>
          <p className="text-cream-400 mb-8">Reference {booking.externalReference.slice(0, 12)}</p>

          {message === "paid" && (
            <div className="mb-6 p-4 rounded-lg bg-green-500/10 border border-green-500/30 text-green-300 text-sm">Your payment was received.</div>
          )}
          {message === "processing" && (
            <div className="mb-6 p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 text-sm">Your payment is still processing. This page updates automatically.</div>
          )}
          {message === "failed" && (
            <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">We couldn't confirm your payment. Please try again or contact the hotel.</div>
          )}
          {message === "paystack_error" && (
            <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">We couldn't start the payment. Please try again shortly.</div>
          )}

          <div className="bg-charcoal-900 border border-charcoal-800 rounded-2xl p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex gap-2">
                <StatusBadge label={booking.localStatus.replace(/_/g, " ")} tone={statusTone(booking.localStatus)} />
                {payment && <StatusBadge label={`payment: ${payment.localStatus.replace(/_/g, " ")}`} tone={statusTone(payment.localStatus)} />}
              </div>
            </div>

            <dl className="space-y-3 text-sm">
              {[
                ["Guest", guest?.name ?? "-"],
                ["Room type", booking.roomTypeName],
                ["Check-in", booking.checkIn],
                ["Check-out", booking.checkOut],
                ["Nights", String(booking.nights)],
                ["Rooms", String(booking.numberOfRooms)],
                ["Adults", String(booking.adults)],
                ["Children", String(booking.children)],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-cream-400">{label}</dt>
                  <dd className="text-cream-100 font-medium text-right">{value}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 pt-3 border-t border-charcoal-800">
                <dt className="text-cream-300 font-semibold">Total</dt>
                <dd className="text-gold-400 font-bold text-lg">
                  {formatMoney(amountForDisplay, booking.currency)}
                </dd>
              </div>
            </dl>

            {amountDiffers && (
              <p className="text-xs text-cream-400">
                The final amount from the hotel system differs slightly from the original estimate and is shown above.
              </p>
            )}

            {booking.localStatus === "expired" ? (
              <div className="text-center py-4 space-y-4">
                <p className="text-red-300 font-semibold">This request has expired</p>
                <Link href={`/rooms/${booking.roomTypeId ?? ""}`} className="btn-gold inline-block px-6 py-3 rounded-md font-semibold">
                  Start a new booking
                </Link>
              </div>
            ) : booking.localStatus === "cancelled" ? (
              <p className="text-cream-400 text-sm">This request was cancelled. To book again, choose your room on the rooms page.</p>
            ) : booking.localStatus === "failed" ? (
              <p className="text-cream-400 text-sm">We couldn't submit this booking. Please contact the hotel for help.</p>
            ) : (
              <>
                {booking.reservationExpiresAt && canPay && (
                  <p className="text-xs text-cream-400">
                    Your room is held until {new Date(booking.reservationExpiresAt).toLocaleString("en-NG", { timeZone: "Africa/Lagos" })}.
                  </p>
                )}
                {canPay && (
                  <form action={payNow.bind(null, booking.publicToken)}>
                    <button type="submit" className="btn-gold w-full py-4 rounded-md font-semibold">
                      Pay now
                    </button>
                  </form>
                )}
                {payment?.localStatus === "paid" && (
                  <p className="text-green-300 text-sm font-semibold">
                    Payment received. The hotel will confirm your reservation shortly.
                  </p>
                )}
                {canCancel && (
                  <form action={cancelBooking.bind(null, booking.publicToken)} className="pt-2">
                    <button type="submit" className="w-full py-3 rounded-md text-sm text-cream-400 border border-charcoal-700 hover:border-red-500/40 hover:text-red-300 transition-colors">
                      Cancel request
                    </button>
                  </form>
                )}
              </>
            )}
          </div>

          <p className="text-cream-500 text-xs mt-6 text-center">
            Keep this page link private; it gives access to your booking.
          </p>
        </div>
      </section>
      <Footer />
    </main>
  );
}
