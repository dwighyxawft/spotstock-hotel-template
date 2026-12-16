"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader as Loader2, UtensilsCrossed, ShoppingBag, Calendar } from "lucide-react";
import { toast } from "sonner";

interface SummaryData {
  totalBookings: number;
  pendingPayment: number;
  paid: number;
}

interface BookingRow {
  id: string;
  guestName: string;
  roomTypeName: string;
  checkIn: string;
  checkOut: string;
  amount: string | null;
  currency: string;
  localStatus: string;
  createdAt: string;
}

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

export default function DashboardPage() {
  const [summary, setSummary] = useState<SummaryData>({ totalBookings: 0, pendingPayment: 0, paid: 0 });
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch("/api/bookings?limit=10", { credentials: "include" });
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        const rows: BookingRow[] = data.bookings || [];
        setBookings(rows);
        setSummary({
          totalBookings: data.total ?? rows.length,
          pendingPayment: rows.filter((b) => b.localStatus === "pending_payment").length,
          paid: rows.filter((b) => b.localStatus === "paid").length,
        });
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-brown-950">
        <Loader2 className="h-12 w-12 text-gold-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-gold-600 to-gold-500 rounded-lg p-6 md:p-8 text-brown-950">
          <h1 className="text-2xl md:text-4xl font-bold">Welcome to Admin Dashboard</h1>
          <p className="text-brown-900 mt-2 text-sm md:text-base">Manage your property, bookings, and operations</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader className="pb-2"><CardTitle className="text-cream-100 text-xs md:text-sm font-medium">Booking requests</CardTitle></CardHeader>
            <CardContent><div className="text-xl md:text-2xl font-bold text-cream-100">{summary.totalBookings}</div><p className="text-xs text-cream-300 mt-1">All time</p></CardContent>
          </Card>
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader className="pb-2"><CardTitle className="text-cream-100 text-xs md:text-sm font-medium">Awaiting payment</CardTitle></CardHeader>
            <CardContent><div className="text-xl md:text-2xl font-bold text-cream-100">{summary.pendingPayment}</div><p className="text-xs text-cream-300 mt-1">Recent bookings</p></CardContent>
          </Card>
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader className="pb-2"><CardTitle className="text-cream-100 text-xs md:text-sm font-medium">Paid</CardTitle></CardHeader>
            <CardContent><div className="text-xl md:text-2xl font-bold text-cream-100">{summary.paid}</div><p className="text-xs text-cream-300 mt-1">Recent bookings</p></CardContent>
          </Card>
        </div>

        {/* Open Kitchen Quick Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link href="/admin/open-kitchen">
            <Card className="bg-brown-900 border-brown-800 hover:border-gold-500/40 transition-all cursor-pointer">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="p-3 bg-gold-500/10 rounded-lg"><UtensilsCrossed className="w-6 h-6 text-gold-500" /></div>
                <div>
                  <p className="text-cream-100 font-semibold">Open Kitchen Items</p>
                  <p className="text-cream-400 text-sm">Manage eatables, soups, proteins, and ingredients</p>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/admin/custom-orders">
            <Card className="bg-brown-900 border-brown-800 hover:border-gold-500/40 transition-all cursor-pointer">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="p-3 bg-gold-500/10 rounded-lg"><ShoppingBag className="w-6 h-6 text-gold-500" /></div>
                <div>
                  <p className="text-cream-100 font-semibold">Custom Orders</p>
                  <p className="text-cream-400 text-sm">View and manage custom food orders</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Recent booking requests */}
        <Card className="bg-brown-900 border-brown-800">
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <CardTitle className="text-cream-100 flex items-center gap-2"><Calendar className="w-5 h-5 text-gold-500" />Recent booking requests</CardTitle>
                <CardDescription className="text-cream-300">Latest room bookings from the website</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {bookings.length > 0 ? (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div key={b.id} className="flex items-center justify-between bg-brown-950 border border-brown-800 rounded-lg p-3 flex-wrap gap-2">
                    <div>
                      <p className="text-cream-100 font-medium">{b.guestName}</p>
                      <p className="text-cream-300 text-xs">{b.roomTypeName} &middot; {b.checkIn} to {b.checkOut}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-1 rounded ${statusColors[b.localStatus] || "bg-gray-500/20 text-gray-300"}`}>
                        {b.localStatus.replace(/_/g, " ")}
                      </span>
                      <span className="text-gold-500 font-bold text-sm">{money(b.amount, b.currency)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-cream-300">No booking requests yet</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
