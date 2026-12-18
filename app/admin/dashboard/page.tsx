"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader as Loader2, UtensilsCrossed, ShoppingBag, Calendar, Users, CreditCard, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

interface SummaryData {
  totalBookings: number;
  byStatus: Record<string, number>;
  paidPayments: number;
  unverifiedPayments: number;
  customers: number;
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin-summary", { credentials: "include" });
        if (!res.ok) throw new Error("Failed");
        setSummary(await res.json());
      } catch {
        toast.error("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-brown-950">
        <Loader2 className="h-12 w-12 text-gold-500 animate-spin" />
      </div>
    );
  }

  const statusEntries = Object.entries(summary?.byStatus ?? {}).sort((a, b) => b[1] - a[1]);

  return (
    <div className="p-4 md:p-8">
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-gold-600 to-gold-500 rounded-lg p-6 md:p-8 text-brown-950">
          <h1 className="text-2xl md:text-4xl font-bold">Welcome to Admin Dashboard</h1>
          <p className="text-brown-900 mt-2 text-sm md:text-base">Bookings, payments and customers at a glance</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 md:gap-4">
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-cream-100 text-xs md:text-sm font-medium flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gold-500" /> Booking requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl md:text-2xl font-bold text-cream-100">{summary?.totalBookings ?? 0}</div>
              <div className="mt-2 space-y-0.5">
                {statusEntries.length === 0 && <p className="text-xs text-cream-400">None yet</p>}
                {statusEntries.map(([status, count]) => (
                  <p key={status} className="text-xs text-cream-300">
                    {status.replace(/_/g, " ")}: {count}
                  </p>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-cream-100 text-xs md:text-sm font-medium flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-gold-500" /> Paid reservations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl md:text-2xl font-bold text-cream-100">{summary?.paidPayments ?? 0}</div>
              <p className="text-xs text-cream-300 mt-1">Payments marked paid</p>
            </CardContent>
          </Card>
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-cream-100 text-xs md:text-sm font-medium flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-gold-500" /> Unverified payments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl md:text-2xl font-bold text-cream-100">{summary?.unverifiedPayments ?? 0}</div>
              <p className="text-xs text-cream-300 mt-1">Paid but not verified with the hotel system</p>
            </CardContent>
          </Card>
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-cream-100 text-xs md:text-sm font-medium flex items-center gap-2">
                <Users className="w-4 h-4 text-gold-500" /> Customers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl md:text-2xl font-bold text-cream-100">{summary?.customers ?? 0}</div>
              <p className="text-xs text-cream-300 mt-1">Guest records</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link href="/admin/booking-requests">
            <Card className="bg-brown-900 border-brown-800 hover:border-gold-500/40 transition-all cursor-pointer">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="p-3 bg-gold-500/10 rounded-lg"><Calendar className="w-6 h-6 text-gold-500" /></div>
                <div>
                  <p className="text-cream-100 font-semibold">Booking requests</p>
                  <p className="text-cream-400 text-sm">Review, refresh and cancel guest bookings</p>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/admin/reservations">
            <Card className="bg-brown-900 border-brown-800 hover:border-gold-500/40 transition-all cursor-pointer">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="p-3 bg-gold-500/10 rounded-lg"><CreditCard className="w-6 h-6 text-gold-500" /></div>
                <div>
                  <p className="text-cream-100 font-semibold">Reservations</p>
                  <p className="text-cream-400 text-sm">Reservation payments and verification</p>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/admin/customers">
            <Card className="bg-brown-900 border-brown-800 hover:border-gold-500/40 transition-all cursor-pointer">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="p-3 bg-gold-500/10 rounded-lg"><Users className="w-6 h-6 text-gold-500" /></div>
                <div>
                  <p className="text-cream-100 font-semibold">Customers</p>
                  <p className="text-cream-400 text-sm">Guests and their SpotStock link status</p>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/admin/system-check">
            <Card className="bg-brown-900 border-brown-800 hover:border-gold-500/40 transition-all cursor-pointer">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="p-3 bg-gold-500/10 rounded-lg"><ShieldCheck className="w-6 h-6 text-gold-500" /></div>
                <div>
                  <p className="text-cream-100 font-semibold">System check</p>
                  <p className="text-cream-400 text-sm">Environment, database and provider health</p>
                </div>
              </CardContent>
            </Card>
          </Link>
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
      </div>
    </div>
  );
}
