"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader as Loader2, LogOut, UtensilsCrossed, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

interface SummaryData {
  totalRooms: number;
  totalFacilities: number;
  totalServices: number;
  todayCheckIns: number;
  todayCheckOuts: number;
  revenueToday: number;
}

interface Reservation {
  id: string;
  guestName: string;
  guestEmail: string;
  checkInDate: string;
  checkOutDate: string;
  totalPrice: number;
  status: string;
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<SummaryData>({
    totalRooms: 0,
    totalFacilities: 0,
    totalServices: 0,
    todayCheckIns: 0,
    todayCheckOuts: 0,
    revenueToday: 0,
  });
  const [checkInReservations, setCheckInReservations] = useState<Reservation[]>([]);
  const [checkOutReservations, setCheckOutReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [roomsRes, facilitiesRes, servicesRes, reservationsRes] = await Promise.all([
          fetch("/api/rooms", { credentials: "include" }),
          fetch("/api/facilities", { credentials: "include" }),
          fetch("/api/service", { credentials: "include" }),
          fetch("/api/reservation", { credentials: "include" }),
        ]);

        if (!roomsRes.ok || !facilitiesRes.ok || !servicesRes.ok || !reservationsRes.ok) {
          throw new Error("Failed to fetch data");
        }

        const roomsData = await roomsRes.json();
        const facilitiesData = await facilitiesRes.json();
        const servicesData = await servicesRes.json();
        const reservationsData = await reservationsRes.json();

        const rooms = roomsData.rooms || [];
        const allFacilities = facilitiesData.facilities || [];
        const services = servicesData.services || [];
        const allReservations = reservationsData.reservations || [];

        const today = new Date().toISOString().split("T")[0];
        const todayCheckInsList = allReservations.filter(
          (res: Reservation) => res.checkInDate?.split("T")[0] === today
        );
        const todayCheckOutsList = allReservations.filter(
          (res: Reservation) => res.checkOutDate?.split("T")[0] === today && res.status === "checked_in"
        );

        const todayCheckIns = todayCheckInsList.length;
        const todayCheckOuts = todayCheckOutsList.length;
        const revenueToday = todayCheckInsList.reduce(
          (sum: number, res: Reservation) => sum + (res.totalPrice || 0), 0
        );

        setSummary({
          totalRooms: rooms.length,
          totalFacilities: allFacilities.length,
          totalServices: services.length,
          todayCheckIns,
          todayCheckOuts,
          revenueToday,
        });

        setCheckInReservations(todayCheckInsList);
        setCheckOutReservations(todayCheckOutsList);
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const paginatedReservations = checkInReservations.slice(
    (currentPage - 1) * itemsPerPage, currentPage * itemsPerPage
  );
  const totalPages = Math.ceil(checkInReservations.length / itemsPerPage);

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
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader className="pb-2"><CardTitle className="text-cream-100 text-xs md:text-sm font-medium">Total Rooms</CardTitle></CardHeader>
            <CardContent><div className="text-xl md:text-2xl font-bold text-cream-100">{summary.totalRooms}</div><p className="text-xs text-cream-300 mt-1">Active</p></CardContent>
          </Card>
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader className="pb-2"><CardTitle className="text-cream-100 text-xs md:text-sm font-medium">Facilities</CardTitle></CardHeader>
            <CardContent><div className="text-xl md:text-2xl font-bold text-cream-100">{summary.totalFacilities}</div><p className="text-xs text-cream-300 mt-1">Available</p></CardContent>
          </Card>
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader className="pb-2"><CardTitle className="text-cream-100 text-xs md:text-sm font-medium">Services</CardTitle></CardHeader>
            <CardContent><div className="text-xl md:text-2xl font-bold text-cream-100">{summary.totalServices}</div><p className="text-xs text-cream-300 mt-1">Total</p></CardContent>
          </Card>
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader className="pb-2"><CardTitle className="text-cream-100 text-xs md:text-sm font-medium">Check-ins</CardTitle></CardHeader>
            <CardContent><div className="text-xl md:text-2xl font-bold text-cream-100">{summary.todayCheckIns}</div><p className="text-xs text-cream-300 mt-1">Today</p></CardContent>
          </Card>
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader className="pb-2"><CardTitle className="text-cream-100 text-xs md:text-sm font-medium">Check-outs</CardTitle></CardHeader>
            <CardContent><div className="text-xl md:text-2xl font-bold text-cream-100">{summary.todayCheckOuts}</div><p className="text-xs text-cream-300 mt-1">Today</p></CardContent>
          </Card>
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader className="pb-2"><CardTitle className="text-cream-100 text-xs md:text-sm font-medium">Revenue</CardTitle></CardHeader>
            <CardContent><div className="text-xl md:text-2xl font-bold text-cream-100">&#8358;{summary.revenueToday.toLocaleString()}</div><p className="text-xs text-cream-300 mt-1">Today</p></CardContent>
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

        {/* Checkout Today */}
        {checkOutReservations.length > 0 && (
          <Card className="bg-brown-900 border-brown-800 border-l-4 border-l-gold-500">
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <CardTitle className="text-cream-100 flex items-center gap-2"><LogOut className="w-5 h-5 text-gold-500" />Checking Out Today</CardTitle>
                  <CardDescription className="text-cream-300">{checkOutReservations.length} guest(s) to check out today</CardDescription>
                </div>
                <Link href="/admin/reservations?filter=checking_out">
                  <Button variant="outline" size="sm" className="border-brown-800 text-gold-500">View All</Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {checkOutReservations.slice(0, 5).map((res) => (
                  <div key={res.id} className="flex items-center justify-between bg-brown-950 border border-brown-800 rounded-lg p-3 flex-wrap gap-2">
                    <div>
                      <p className="text-cream-100 font-medium">{res.guestName}</p>
                      <p className="text-cream-300 text-xs">{res.checkOutDate?.split("T")[0]}</p>
                    </div>
                    <Link href={`/admin/reservations/${res.id}`}>
                      <Button size="sm" className="bg-gold-500 text-brown-950 hover:bg-gold-600">Check Out</Button>
                    </Link>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Today's Check-ins Table */}
        <Card className="bg-brown-900 border-brown-800">
          <CardHeader>
            <CardTitle className="text-cream-100">Today's Check-ins</CardTitle>
            <CardDescription className="text-cream-300">{checkInReservations.length} total check-ins</CardDescription>
          </CardHeader>
          <CardContent>
            {paginatedReservations.length > 0 ? (
              <div className="space-y-4">
                {/* Desktop table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-brown-800">
                      <th className="text-left text-cream-200 font-semibold p-2">Guest</th>
                      <th className="text-left text-cream-200 font-semibold p-2">Check-in</th>
                      <th className="text-left text-cream-200 font-semibold p-2">Check-out</th>
                      <th className="text-left text-cream-200 font-semibold p-2">Amount</th>
                      <th className="text-left text-cream-200 font-semibold p-2">Status</th>
                    </tr></thead>
                    <tbody>
                      {paginatedReservations.map((res) => (
                        <tr key={res.id} className="border-b border-brown-800 hover:bg-brown-800">
                          <td className="text-cream-100 p-2">{res.guestName}</td>
                          <td className="text-cream-300 p-2">{res.checkInDate?.split("T")[0]}</td>
                          <td className="text-cream-300 p-2">{res.checkOutDate?.split("T")[0]}</td>
                          <td className="text-cream-100 p-2">&#8358;{res.totalPrice?.toLocaleString() || 0}</td>
                          <td className="p-2">
                            <span className={`text-xs px-2 py-1 rounded ${res.status === "pending" ? "bg-blue-500/20 text-blue-300" : res.status === "checked_in" ? "bg-gold-500/20 text-gold-300" : "bg-green-500/20 text-green-300"}`}>
                              {res.status.replace("_", " ")}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* Mobile cards */}
                <div className="md:hidden space-y-3">
                  {paginatedReservations.map((res) => (
                    <div key={res.id} className="bg-brown-950 border border-brown-800 rounded-lg p-3 space-y-1">
                      <div className="flex justify-between">
                        <p className="text-cream-100 font-medium">{res.guestName}</p>
                        <span className={`text-xs px-2 py-0.5 rounded ${res.status === "pending" ? "bg-blue-500/20 text-blue-300" : res.status === "checked_in" ? "bg-gold-500/20 text-gold-300" : "bg-green-500/20 text-green-300"}`}>
                          {res.status.replace("_", " ")}
                        </span>
                      </div>
                      <p className="text-cream-300 text-xs">{res.checkInDate?.split("T")[0]} - {res.checkOutDate?.split("T")[0]}</p>
                      <p className="text-gold-500 font-bold">&#8358;{res.totalPrice?.toLocaleString() || 0}</p>
                    </div>
                  ))}
                </div>
                {totalPages > 1 && (
                  <div className="flex justify-between items-center mt-4">
                    <Button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} size="sm" className="bg-gold-500 text-brown-950 hover:bg-gold-600">Previous</Button>
                    <span className="text-cream-300 text-sm">Page {currentPage} of {totalPages}</span>
                    <Button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} size="sm" className="bg-gold-500 text-brown-950 hover:bg-gold-600">Next</Button>
                  </div>
                )}
              </div>
            ) : <p className="text-cream-300">No check-ins scheduled for today</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
