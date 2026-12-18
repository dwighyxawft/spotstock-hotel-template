"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Loader as Loader2, ArrowLeft } from "lucide-react";

interface Customer {
  id: string;
  name: string;
  nameKey: string;
  email: string;
  phone: string;
  spotstockSubject: string;
  spotstockStatus: string;
  spotstockLinkedAt: string | null;
  spotstockLastError: string | null;
  createdAt: string;
}

interface CustomerBooking {
  id: string;
  publicToken: string;
  roomTypeName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  numberOfRooms: number;
  amount: string | null;
  estimatedAmount: string;
  currency: string;
  localStatus: string;
  spotstockStatus: string | null;
  externalReference: string;
  paymentStatus: string | null;
  paymentReference: string | null;
  verifyStatus: string | null;
  createdAt: string;
}

function money(amount: string | null, currency: string): string {
  if (!amount) return "-";
  const n = Number(amount);
  if (!Number.isFinite(n)) return "-";
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency: currency || "NGN" }).format(n);
  } catch {
    return `${currency} ${n.toLocaleString()}`;
  }
}

export default function CustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [bookings, setBookings] = useState<CustomerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/customers/${params.id}`, { credentials: "include" });
        if (!res.ok) throw new Error("Failed");
        const data = await res.json();
        setCustomer(data.customer);
        setBookings(data.bookings || []);
      } catch {
        setError("Failed to load this customer");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-10 w-10 text-gold-500 animate-spin" />
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="p-4 md:p-8">
        <p className="text-cream-300">{error || "Customer not found"}</p>
        <Link href="/admin/customers" className="text-gold-400 text-sm mt-4 inline-block">&larr; Back to customers</Link>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="space-y-6">
        <Link href="/admin/customers" className="inline-flex items-center gap-2 text-gold-400 hover:text-gold-500 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back to customers
        </Link>

        <div>
          <h1 className="text-2xl md:text-4xl font-bold text-cream-100">{customer.name}</h1>
          <p className="text-cream-300 mt-2 text-sm">
            Local copy. The master record lives in SpotStock.
          </p>
        </div>

        <div className="bg-brown-900 border border-brown-800 rounded-xl p-6 space-y-3 text-sm">
          <div className="flex justify-between gap-4"><span className="text-cream-400">Name (read-only)</span><span className="text-cream-100 text-right">{customer.name}</span></div>
          <div className="flex justify-between gap-4"><span className="text-cream-400">Email (read-only)</span><span className="text-cream-100 text-right break-all">{customer.email}</span></div>
          <div className="flex justify-between gap-4"><span className="text-cream-400">Phone (read-only)</span><span className="text-cream-100 text-right">{customer.phone}</span></div>
          <div className="flex justify-between gap-4"><span className="text-cream-400">SpotStock subject (read-only)</span><span className="text-cream-100 text-right break-all">{customer.spotstockSubject}</span></div>
          <div className="flex justify-between gap-4"><span className="text-cream-400">Link status</span><span className="text-cream-100">{customer.spotstockStatus.replace(/_/g, " ")}</span></div>
          <div className="flex justify-between gap-4"><span className="text-cream-400">Linked at</span><span className="text-cream-100">{customer.spotstockLinkedAt ? new Date(customer.spotstockLinkedAt).toLocaleString() : "-"}</span></div>
          {customer.spotstockLastError && (
            <div><p className="text-cream-400 mb-1">Last link error</p><p className="text-yellow-300 break-words">{customer.spotstockLastError}</p></div>
          )}
          <div className="flex justify-between gap-4"><span className="text-cream-400">Created</span><span className="text-cream-100">{new Date(customer.createdAt).toLocaleString()}</span></div>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-cream-100 mb-3">Booking requests &amp; payments</h2>
          {bookings.length === 0 ? (
            <p className="text-cream-300 text-sm">No booking requests yet.</p>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => (
                <div key={b.id} className="bg-brown-900 border border-brown-800 rounded-lg p-4 flex flex-wrap gap-2 justify-between items-center">
                  <div>
                    <p className="text-cream-100 font-medium">{b.roomTypeName}</p>
                    <p className="text-cream-400 text-xs">{b.checkIn} to {b.checkOut} &middot; {b.nights} night(s) &middot; {b.numberOfRooms} room(s)</p>
                    <p className="text-cream-500 text-xs">booking {b.localStatus.replace(/_/g, " ")} &middot; hotel system {b.spotstockStatus ?? "-"} &middot; payment {b.paymentStatus ?? "-"}</p>
                    {b.paymentReference && <p className="text-cream-500 text-xs break-all">ref: {b.paymentReference}</p>}
                  </div>
                  <div className="text-right">
                    <p className="text-gold-400 font-bold">{money(b.amount ?? b.estimatedAmount, b.currency)}</p>
                    <Link href={`/bookings/${b.publicToken}`} target="_blank" className="text-gold-400 hover:text-gold-500 text-xs">Open booking page</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
