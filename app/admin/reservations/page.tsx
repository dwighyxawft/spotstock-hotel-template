"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader as Loader2, Calendar, Plus } from "lucide-react";
import { toast } from "sonner";

interface Reservation {
  id: string;
  guestName: string;
  guestEmail: string;
  checkInDate: string;
  checkOutDate: string;
  totalPrice: number;
  status: string;
  paymentStatus: string;
}

const statusFilters = [
  { value: "all", label: "All" },
  { value: "checking_out", label: "Checking Out Today" },
  { value: "pending", label: "Pending" },
  { value: "paid_not_checked_in", label: "Paid (Not Checked In)" },
  { value: "checked_in", label: "Checked In" },
  { value: "checked_out", label: "Checked Out" },
  { value: "cancelled", label: "Cancelled" },
];

const statusColors: Record<string, string> = {
  pending: "bg-blue-500/20 text-blue-300",
  paid_not_checked_in: "bg-green-500/20 text-green-300",
  checked_in: "bg-gold-500/20 text-gold-300",
  checked_out: "bg-gray-500/20 text-gray-300",
  cancelled: "bg-red-500/20 text-red-300",
};

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    const fetchReservations = async () => {
      try {
        const response = await fetch("/api/reservation", { credentials: "include" });
        if (!response.ok) throw new Error("Failed to fetch");
        const data = await response.json();
        setReservations(data.reservations || []);
      } catch (error) {
        toast.error("Failed to load reservations");
      } finally {
        setLoading(false);
      }
    };
    fetchReservations();
  }, []);

  const today = new Date().toISOString().split("T")[0];

  const filtered = filter === "all"
    ? reservations
    : filter === "checking_out"
    ? reservations.filter((r) => r.checkOutDate?.split("T")[0] === today && r.status === "checked_in")
    : reservations.filter((r) => r.status === filter);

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
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl md:text-4xl font-bold text-cream-100">Reservations</h1>
            <p className="text-cream-300 mt-2 text-sm md:text-base">Manage all bookings</p>
          </div>
          <Link href="/admin/reservations/manual">
            <Button className="bg-gold-500 text-brown-950 hover:bg-gold-600 flex items-center gap-2">
              <Plus className="h-5 w-5" />Manual Booking
            </Button>
          </Link>
        </div>

        <div className="flex gap-2 flex-wrap">
          {statusFilters.map((s) => (
            <Button
              key={s.value}
              onClick={() => setFilter(s.value)}
              variant={filter === s.value ? "default" : "outline"}
              size="sm"
              className={filter === s.value ? "bg-gold-500 text-brown-950" : "border-brown-800 text-cream-300"}
            >
              {s.label}
            </Button>
          ))}
        </div>

        {filtered.length > 0 ? (
          <div className="grid gap-3 md:gap-4">
            {filtered.map((res) => (
              <Card key={res.id} className={`bg-brown-900 border-brown-800 ${filter === "checking_out" ? "border-l-4 border-l-gold-500" : ""}`}>
                <CardContent className="p-4 md:p-6">
                  <div className="flex items-start justify-between flex-wrap gap-3">
                    <div className="space-y-1">
                      <h3 className="text-lg font-semibold text-cream-100">{res.guestName}</h3>
                      <p className="text-sm text-cream-300">{res.guestEmail}</p>
                      <div className="flex items-center gap-2 text-sm text-cream-300">
                        <Calendar className="h-4 w-4" />
                        {res.checkInDate?.split("T")[0]} - {res.checkOutDate?.split("T")[0]}
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-lg font-bold text-cream-100">&#8358;{res.totalPrice?.toLocaleString() || 0}</p>
                      <div className="flex items-center gap-1 justify-end flex-wrap">
                        <span className={`text-xs px-2 py-1 rounded ${res.paymentStatus === "paid" ? "bg-green-500/20 text-green-300" : "bg-yellow-500/20 text-yellow-300"}`}>
                          {res.paymentStatus || "pending"}
                        </span>
                        <span className={`text-xs px-2 py-1 rounded ${statusColors[res.status] || "bg-gray-500/20 text-gray-300"}`}>
                          {res.status.replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4">
                    <Link href={`/admin/reservations/${res.id}`}>
                      <Button className="bg-gold-500 text-brown-950 hover:bg-gold-600">View Details</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12">
            <Calendar className="h-16 w-16 text-brown-800 mb-4" />
            <p className="text-cream-300 text-lg">No reservations found</p>
          </div>
        )}
      </div>
    </div>
  );
}
