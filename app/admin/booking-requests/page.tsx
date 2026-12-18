"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader as Loader2, Calendar, RefreshCw, ShieldCheck, Info, Ban } from "lucide-react";
import { toast } from "sonner";

interface BookingRow {
  id: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  roomTypeName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  numberOfRooms: number;
  adults: number;
  children: number;
  amount: string | null;
  estimatedAmount: string;
  currency: string;
  spotstockStatus: string | null;
  spotstockBookingId: number | null;
  externalReference: string;
  reservationState: string | null;
  reservationExpiresAt: string | null;
  localStatus: string;
  paymentStatus: string | null;
  verifyStatus: string | null;
  reference: string | null;
  channel: string | null;
  advanceStatus: string | null;
  automaticFailure: string | null;
  lastError: string | null;
  lastVerifyError: string | null;
  createdAt: string;
}

const statusFilters = [
  { value: "", label: "All" },
  { value: "creating", label: "Creating" },
  { value: "pending_payment", label: "Pending payment" },
  { value: "paid", label: "Paid" },
  { value: "cancelled", label: "Cancelled" },
  { value: "expired", label: "Expired" },
  { value: "failed", label: "Failed" },
];

const statusColors: Record<string, string> = {
  creating: "bg-gray-500/20 text-gray-300",
  pending_payment: "bg-yellow-500/20 text-yellow-300",
  paid: "bg-green-500/20 text-green-300",
  cancelled: "bg-red-500/20 text-red-300",
  expired: "bg-gray-500/20 text-gray-300",
  failed: "bg-red-500/20 text-red-300",
};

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

export default function BookingRequestsPage() {
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [details, setDetails] = useState<BookingRow | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<BookingRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter) params.set("status", filter);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (search) params.set("search", search);
      params.set("page", String(page));
      const res = await fetch(`/api/bookings?${params.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setBookings(data.bookings || []);
      setHasMore(data.hasMore ?? false);
      setTotal(data.total ?? 0);
    } catch {
      toast.error("Failed to load booking requests");
    } finally {
      setLoading(false);
    }
  }, [filter, from, to, search, page]);

  useEffect(() => {
    load();
  }, [load]);

  const rowAction = async (id: string, action: "refresh" | "retry-verify" | "cancel") => {
    setBusyId(id);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Action failed");
      }
      toast.success(
        action === "refresh"
          ? "Refreshed from the hotel system"
          : action === "cancel"
            ? "Booking cancelled"
            : "Verification retried"
      );
      setConfirmCancel(null);
      await load();
    } catch (e: any) {
      toast.error(e.message || "Action failed");
    } finally {
      setBusyId(null);
    }
  };

  const canCancel = (b: BookingRow) =>
    (b.localStatus === "pending_payment" || b.localStatus === "creating") && b.paymentStatus !== "paid";

  return (
    <div className="p-4 md:p-8">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-4xl font-bold text-cream-100">Booking requests</h1>
          <p className="text-cream-300 mt-2 text-sm md:text-base">Guest booking requests sent to the hotel system</p>
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          {statusFilters.map((s) => (
            <Button
              key={s.value}
              onClick={() => { setFilter(s.value); setPage(1); }}
              variant={filter === s.value ? "default" : "outline"}
              size="sm"
              className={filter === s.value ? "bg-gold-500 text-brown-950" : "border-brown-800 text-cream-300"}
            >
              {s.label}
            </Button>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          <Input
            placeholder="Search name, email, reference or SpotStock id"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="bg-brown-950 border-brown-800 text-cream-100 max-w-xs"
          />
          <div className="flex items-center gap-2 text-sm text-cream-300">
            <span>From</span>
            <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="bg-brown-950 border border-brown-800 rounded h-9 px-2 text-cream-100" />
            <span>To</span>
            <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="bg-brown-950 border border-brown-800 rounded h-9 px-2 text-cream-100" />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-10 w-10 text-gold-500 animate-spin" />
          </div>
        ) : bookings.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brown-800">
                  <th className="text-left text-cream-200 font-semibold p-3">Guest</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Room / Dates</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Amount</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Hotel system</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Reservation</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Local status</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Created</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id} className="border-b border-brown-800 hover:bg-brown-900 align-top">
                    <td className="p-3">
                      <p className="text-cream-100 font-medium">{b.guestName}</p>
                      <p className="text-cream-400 text-xs">{b.guestEmail}</p>
                      <p className="text-cream-400 text-xs">{b.guestPhone}</p>
                    </td>
                    <td className="p-3 text-cream-300">
                      <p>{b.roomTypeName}</p>
                      <p className="text-xs">{b.checkIn} to {b.checkOut}</p>
                      <p className="text-xs">{b.nights} night(s), {b.numberOfRooms} room(s), {b.adults}+{b.children}</p>
                    </td>
                    <td className="p-3 text-cream-100">{money(b.amount ?? b.estimatedAmount, b.currency)}</td>
                    <td className="p-3 text-cream-300 text-xs">
                      <p>{b.spotstockStatus ?? "-"}</p>
                      {b.spotstockBookingId && <p className="text-cream-500">id: {b.spotstockBookingId}</p>}
                    </td>
                    <td className="p-3 text-cream-300 text-xs">
                      <p>{b.reservationState || "-"}</p>
                      {b.reservationExpiresAt && (
                        <p className="text-cream-500">expires {new Date(b.reservationExpiresAt).toLocaleDateString()}</p>
                      )}
                    </td>
                    <td className="p-3">
                      <span className={`text-xs px-2 py-1 rounded ${statusColors[b.localStatus] || "bg-gray-500/20 text-gray-300"}`}>
                        {b.localStatus.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="p-3 text-cream-300 text-xs">{new Date(b.createdAt).toLocaleDateString()}</td>
                    <td className="p-3">
                      <div className="flex flex-col gap-1.5">
                        <Button
                          onClick={() => rowAction(b.id, "refresh")}
                          disabled={busyId === b.id || !b.spotstockBookingId}
                          size="sm"
                          variant="outline"
                          className="border-brown-800 text-gold-500 h-8"
                        >
                          <RefreshCw className="w-3 h-3 mr-1" /> Refresh
                        </Button>
                        <Button
                          onClick={() => setConfirmCancel(b)}
                          disabled={busyId === b.id || !canCancel(b) || !b.spotstockBookingId}
                          size="sm"
                          variant="outline"
                          className="border-brown-800 text-red-300 h-8"
                        >
                          <Ban className="w-3 h-3 mr-1" /> Cancel
                        </Button>
                        <Button
                          onClick={() => rowAction(b.id, "retry-verify")}
                          disabled={busyId === b.id || b.paymentStatus !== "paid" || b.verifyStatus === "verified"}
                          size="sm"
                          variant="outline"
                          className="border-brown-800 text-gold-500 h-8"
                        >
                          <ShieldCheck className="w-3 h-3 mr-1" /> Retry verify
                        </Button>
                        <Button
                          onClick={() => setDetails(b)}
                          size="sm"
                          variant="outline"
                          className="border-brown-800 text-cream-300 h-8"
                        >
                          <Info className="w-3 h-3 mr-1" /> Details
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-between items-center mt-4">
              <Button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} size="sm" className="bg-gold-500 text-brown-950 hover:bg-gold-600">Previous</Button>
              <span className="text-cream-300 text-sm">{total} total</span>
              <Button onClick={() => setPage((p) => (hasMore ? p + 1 : p))} disabled={!hasMore} size="sm" className="bg-gold-500 text-brown-950 hover:bg-gold-600">Next</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12">
            <Calendar className="h-16 w-16 text-brown-800 mb-4" />
            <p className="text-cream-300 text-lg">No booking requests found</p>
          </div>
        )}
      </div>

      {/* Cancel confirmation dialog */}
      {confirmCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setConfirmCancel(null)}>
          <div className="absolute inset-0 bg-black/70" />
          <div className="relative bg-brown-950 border border-brown-800 rounded-xl p-6 max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-cream-100 mb-2">Cancel this booking?</h2>
            <p className="text-cream-300 text-sm mb-1">
              {confirmCancel.guestName} &middot; {confirmCancel.roomTypeName} &middot; {confirmCancel.checkIn} to {confirmCancel.checkOut}
            </p>
            <p className="text-cream-400 text-sm mb-6">This asks the hotel system to cancel the booking. Only pending, unpaid bookings can be cancelled.</p>
            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setConfirmCancel(null)} className="border-brown-800 text-cream-300">Keep booking</Button>
              <Button
                onClick={() => rowAction(confirmCancel.id, "cancel")}
                disabled={busyId === confirmCancel.id}
                className="bg-red-600 text-white hover:bg-red-700"
              >
                {busyId === confirmCancel.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "Yes, cancel it"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Details drawer */}
      {details && (
        <div className="fixed inset-0 z-50 flex justify-end" onClick={() => setDetails(null)}>
          <div className="absolute inset-0 bg-black/60" />
          <div className="relative w-full max-w-md bg-brown-950 border-l border-brown-800 p-6 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-cream-100 mb-4">Booking request details</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-cream-400">Guest</span><span className="text-cream-100">{details.guestName}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Email</span><span className="text-cream-100">{details.guestEmail}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Phone</span><span className="text-cream-100">{details.guestPhone}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Room type</span><span className="text-cream-100">{details.roomTypeName}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Check-in / out</span><span className="text-cream-100">{details.checkIn} / {details.checkOut}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Nights / rooms</span><span className="text-cream-100">{details.nights} / {details.numberOfRooms}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Adults / children</span><span className="text-cream-100">{details.adults} / {details.children}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Amount (final)</span><span className="text-cream-100">{money(details.amount, details.currency)}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Amount (estimate)</span><span className="text-cream-100">{money(details.estimatedAmount, details.currency)}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Hotel system status</span><span className="text-cream-100">{details.spotstockStatus ?? "-"}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Hotel system booking id</span><span className="text-cream-100">{details.spotstockBookingId ?? "-"}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">External reference</span><span className="text-cream-100 break-all">{details.externalReference}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Reservation state</span><span className="text-cream-100">{details.reservationState || "-"}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Reservation expires</span><span className="text-cream-100">{details.reservationExpiresAt ? new Date(details.reservationExpiresAt).toLocaleString() : "-"}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Local status</span><span className="text-cream-100">{details.localStatus}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Payment status</span><span className="text-cream-100">{details.paymentStatus ?? "-"}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Paystack reference</span><span className="text-cream-100 break-all">{details.reference ?? "-"}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Channel</span><span className="text-cream-100">{details.channel ?? "-"}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Verify status</span><span className="text-cream-100">{details.verifyStatus ?? "-"}</span></div>
              <div className="flex justify-between"><span className="text-cream-400">Created</span><span className="text-cream-100">{new Date(details.createdAt).toLocaleString()}</span></div>
              <div className="pt-3 border-t border-brown-800">
                <p className="text-cream-400 mb-1">Booking error</p>
                <p className="text-cream-100 break-words">{details.lastError ?? "None"}</p>
              </div>
              <div>
                <p className="text-cream-400 mb-1">Verification error</p>
                <p className="text-cream-100 break-words">{details.lastVerifyError ?? "None"}</p>
              </div>
              {details.automaticFailure && (
                <div>
                  <p className="text-cream-400 mb-1">Automatic failure</p>
                  <p className="text-red-300 break-words">{details.automaticFailure}</p>
                </div>
              )}
              {details.advanceStatus && (
                <div>
                  <p className="text-cream-400 mb-1">Advance status</p>
                  <p className="text-cream-100 break-words">{details.advanceStatus}</p>
                  <p className="text-cream-500 text-xs mt-1">A successful verification does not mean staff confirmed the room.</p>
                </div>
              )}
            </div>
            <Button onClick={() => setDetails(null)} className="mt-6 w-full bg-gold-500 text-brown-950 hover:bg-gold-600">Close</Button>
          </div>
        </div>
      )}
    </div>
  );
}
