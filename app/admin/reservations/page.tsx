"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader as Loader2, CreditCard, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

interface PaymentRow {
  id: string;
  reference: string;
  guestName: string;
  guestEmail: string;
  roomTypeName: string;
  checkIn: string;
  checkOut: string;
  amountMinor: number;
  currency: string;
  localStatus: string;
  paidAt: string | null;
  channel: string | null;
  verifyStatus: string;
  receiptStatus: string | null;
  advanceStatus: string | null;
  automaticFailure: string | null;
  settlementStatus: string | null;
  verifyAttempts: number;
  lastVerifyError: string | null;
  createdAt: string;
}

const paymentStatusFilters = [
  { value: "", label: "All payments" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "amount_mismatch", label: "Amount mismatch" },
];

const verifyStatusFilters = [
  { value: "", label: "All verify" },
  { value: "not_verified", label: "Not verified" },
  { value: "verified", label: "Verified" },
  { value: "failed", label: "Verify failed" },
];

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500/20 text-yellow-300",
  paid: "bg-green-500/20 text-green-300",
  failed: "bg-red-500/20 text-red-300",
  amount_mismatch: "bg-red-500/20 text-red-300",
};

function money(amountMinor: number, currency: string): string {
  const n = amountMinor / 100;
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency: currency || "NGN" }).format(n);
  } catch {
    return `${currency} ${n.toLocaleString()}`;
  }
}

export default function ReservationsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [paymentStatus, setPaymentStatus] = useState("");
  const [verifyStatus, setVerifyStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (paymentStatus) params.set("paymentStatus", paymentStatus);
      if (verifyStatus) params.set("verifyStatus", verifyStatus);
      if (search) params.set("search", search);
      params.set("page", String(page));
      const res = await fetch(`/api/booking-payments?${params.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setPayments(data.payments || []);
      setHasMore(data.hasMore ?? false);
      setTotal(data.total ?? 0);
    } catch {
      toast.error("Failed to load reservation payments");
    } finally {
      setLoading(false);
    }
  }, [paymentStatus, verifyStatus, search, page]);

  useEffect(() => {
    load();
  }, [load]);

  const retryVerify = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch("/api/booking-payments", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "retry-verify" }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Action failed");
      }
      toast.success("Verification retried");
      await load();
    } catch (e: any) {
      toast.error(e.message || "Action failed");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="p-4 md:p-8">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-4xl font-bold text-cream-100">Reservations</h1>
          <p className="text-cream-300 mt-2 text-sm md:text-base">Reservation payments and their verification with the hotel system</p>
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          {paymentStatusFilters.map((s) => (
            <Button
              key={s.value}
              onClick={() => { setPaymentStatus(s.value); setPage(1); }}
              variant={paymentStatus === s.value ? "default" : "outline"}
              size="sm"
              className={paymentStatus === s.value ? "bg-gold-500 text-brown-950" : "border-brown-800 text-cream-300"}
            >
              {s.label}
            </Button>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          {verifyStatusFilters.map((s) => (
            <Button
              key={s.value}
              onClick={() => { setVerifyStatus(s.value); setPage(1); }}
              variant={verifyStatus === s.value ? "default" : "outline"}
              size="sm"
              className={verifyStatus === s.value ? "bg-gold-500 text-brown-950" : "border-brown-800 text-cream-300"}
            >
              {s.label}
            </Button>
          ))}
          <Input
            placeholder="Search reference or guest"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="bg-brown-950 border-brown-800 text-cream-100 max-w-xs"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-10 w-10 text-gold-500 animate-spin" />
          </div>
        ) : payments.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brown-800">
                  <th className="text-left text-cream-200 font-semibold p-3">Guest / Room</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Reference</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Amount</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Payment</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Paid at / Channel</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Verify</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b border-brown-800 hover:bg-brown-900 align-top">
                    <td className="p-3">
                      <p className="text-cream-100 font-medium">{p.guestName}</p>
                      <p className="text-cream-400 text-xs">{p.guestEmail}</p>
                      <p className="text-cream-400 text-xs">{p.roomTypeName} &middot; {p.checkIn} to {p.checkOut}</p>
                    </td>
                    <td className="p-3 text-cream-300 text-xs break-all">{p.reference}</td>
                    <td className="p-3 text-cream-100">{money(p.amountMinor, p.currency)}</td>
                    <td className="p-3">
                      <span className={`text-xs px-2 py-1 rounded ${statusColors[p.localStatus] || "bg-gray-500/20 text-gray-300"}`}>
                        {p.localStatus.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="p-3 text-cream-300 text-xs">
                      <p>{p.paidAt ? new Date(p.paidAt).toLocaleString() : "-"}</p>
                      <p className="text-cream-500">{p.channel ?? "-"}</p>
                    </td>
                    <td className="p-3 text-cream-300 text-xs">
                      <p>{p.verifyStatus.replace(/_/g, " ")}</p>
                      <p className="text-cream-500">attempts: {p.verifyAttempts}</p>
                      {p.advanceStatus && <p className="text-xs text-cream-500">advance: {p.advanceStatus}</p>}
                      {p.automaticFailure && <p className="text-xs text-red-300">failure: {p.automaticFailure}</p>}
                      {p.receiptStatus && <p className="text-xs text-cream-500">receipt: {p.receiptStatus}</p>}
                      {p.settlementStatus && <p className="text-xs text-cream-500">settlement: {p.settlementStatus}</p>}
                    </td>
                    <td className="p-3">
                      <Button
                        onClick={() => retryVerify(p.id)}
                        disabled={busyId === p.id || p.localStatus !== "paid" || p.verifyStatus === "verified"}
                        size="sm"
                        variant="outline"
                        className="border-brown-800 text-gold-500 h-8"
                      >
                        <ShieldCheck className="w-3 h-3 mr-1" /> Retry verify
                      </Button>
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
            <CreditCard className="h-16 w-16 text-brown-800 mb-4" />
            <p className="text-cream-300 text-lg">No reservation payments found</p>
          </div>
        )}
      </div>
    </div>
  );
}
