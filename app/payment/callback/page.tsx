import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { syncPayment } from "@/lib/payments/syncPayment";

export const metadata: Metadata = {
  title: "Payment status - De Crab Hotel & Suites",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PaymentCallbackPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const referenceParam = searchParams.reference;
  const reference = Array.isArray(referenceParam) ? referenceParam[0] : referenceParam;

  if (!reference) {
    redirect("/rooms");
  }

  const db = getDb();
  const [payment] = await db
    .select()
    .from(schema.bookingPayments)
    .where(eq(schema.bookingPayments.reference, reference));

  if (!payment) {
    // Not a booking payment (e.g. a legacy custom order); nothing to do here.
    redirect("/open-kitchen/orders");
  }

  // Never mark anything paid from URL parameters; sync from the source of truth.
  await syncPayment(reference);

  const [fresh] = await db
    .select()
    .from(schema.bookingPayments)
    .where(eq(schema.bookingPayments.id, payment.id));
  const [booking] = await db
    .select()
    .from(schema.bookingRequests)
    .where(eq(schema.bookingRequests.id, payment.bookingRequestId));

  const message = fresh?.localStatus === "paid" ? "paid" : fresh?.localStatus === "failed" ? "failed" : "processing";
  redirect(`/bookings/${booking?.publicToken ?? ""}?message=${message}`);
}
