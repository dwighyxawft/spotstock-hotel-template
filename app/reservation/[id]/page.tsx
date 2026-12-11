"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Calendar, User, Star, Clock, X, BedDouble, ChevronDown, CircleCheck as CheckCircle2, CircleAlert as AlertCircle, Info } from "lucide-react";
import { toast } from "sonner";

interface Transaction {
  id: string;
  reservationId: string;
  amount: number;
  paymentMethod: string;
  transactionReference: string;
  status: string;
  createdAt: string;
}

interface RoomDetail {
  id: string;
  name: string;
  description: string;
  experienceDescription: string;
  bedType: string;
  price: number;
  images: string[];
  capacity: number;
  guestsAllowed: number;
  availableCount: number;
  amenities: string[];
  features: string[];
}

interface Reservation {
  id: string;
  status: string;
  checkInDate: string;
  checkOutDate: string;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  numberOfGuests?: number;
  numAdults?: number;
  numChildren?: number;
  totalPrice?: number;
  nights?: number;
  createdAt?: string;
  roomId?: string;
  room?: RoomDetail;
  transactions?: Transaction[];
  paymentStatus?: string;
}

const statusColorMap: Record<string, string> = {
  pending: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  paid_not_checked_in: "bg-green-500/20 text-green-400 border-green-500/30",
  checked_in: "bg-gold-500/20 text-gold-400 border-gold-500/30",
  checked_out: "bg-gray-500/20 text-gray-400 border-gray-500/30",
  cancelled: "bg-red-500/20 text-red-400 border-red-500/30",
};

const CHECKOUT_HOUR = 18;

function getCheckoutTime(dateStr: string): Date {
  const d = new Date(dateStr);
  d.setHours(CHECKOUT_HOUR, 0, 0, 0);
  return d;
}

export default function ReservationPage() {
  const params = useParams();
  const id = params.id as string;

  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [txOpen, setTxOpen] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<string>("");
  const [checkoutElapsed, setCheckoutElapsed] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/reservation/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.reservation) setReservation(data.reservation);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!reservation || reservation.status !== "checked_in") {
      setTimeRemaining("");
      return;
    }
    const timer = setInterval(() => {
      const checkoutTime = getCheckoutTime(reservation.checkOutDate);
      const now = new Date();
      const diff = checkoutTime.getTime() - now.getTime();
      if (diff > 0) {
        setCheckoutElapsed(false);
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeRemaining(`${days}d ${hours}h ${minutes}m ${seconds}s`);
      } else {
        setCheckoutElapsed(true);
        setTimeRemaining("");
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [reservation]);

  const handleCancel = async () => {
    if (!reservation) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/reservation/cancel/${reservation.id}`, { method: "PATCH" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to cancel reservation");
      setReservation({ ...reservation, status: "cancelled" });
      toast.success("Reservation cancelled successfully");
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <main className="bg-brown-950 min-h-screen">
        <Header />
        <div className="flex justify-center items-center min-h-[60vh] pt-28">
          <div className="w-8 h-8 border-4 border-gold-500 border-t-transparent rounded-full animate-spin" />
        </div>
        <Footer />
      </main>
    );
  }

  if (!reservation) {
    return (
      <main className="bg-brown-950 min-h-screen">
        <Header />
        <div className="flex flex-col items-center justify-center min-h-[60vh] pt-28 px-4">
          <p className="text-cream-300 text-xl mb-4">Reservation not found</p>
          <Link href="/" className="bg-gold-500 hover:bg-gold-600 text-white px-6 py-3 rounded-md font-semibold transition-colors">Back to Home</Link>
        </div>
        <Footer />
      </main>
    );
  }

  const statusColor = statusColorMap[reservation.status?.toLowerCase()] || "bg-gray-500/20 text-gray-400 border-gray-500/30";
  const isPaid = reservation.paymentStatus === "paid";
  const checkInDatePassed = new Date(reservation.checkInDate).getTime() <= Date.now();
  const canCancel = !["cancelled", "checked_out", "checked_in"].includes(reservation.status?.toLowerCase()) && !checkInDatePassed;
  const room = reservation.room;

  return (
    <main className="bg-brown-950 min-h-screen">
      <Header />

      <div className="pt-28 pb-12 max-w-4xl mx-auto px-4">
        {/* Checkout time marquee */}
        <div className="mb-6 bg-gradient-to-r from-gold-600 via-gold-500 to-gold-600 border border-gold-500/40 rounded-lg py-3 marquee-container">
          <div className="marquee-track">
            <span className="text-charcoal-950 font-bold text-base md:text-lg mx-4">
              CHECK-OUT TIME IS 6:00 PM ON YOUR CHECK-OUT DATE
            </span>
            <span className="text-charcoal-950 font-bold text-base md:text-lg mx-4">
              &bull;
            </span>
            <span className="text-charcoal-950 font-bold text-base md:text-lg mx-4">
              CHECK-OUT TIME IS 6:00 PM ON YOUR CHECK-OUT DATE
            </span>
            <span className="text-charcoal-950 font-bold text-base md:text-lg mx-4">
              &bull;
            </span>
            <span className="text-charcoal-950 font-bold text-base md:text-lg mx-4">
              NO REFUNDS ONCE THE CHECK-IN DATE HAS STARTED
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
          <h1 className="text-3xl md:text-4xl font-bold text-cream-100">Reservation Details</h1>
          <div className="flex items-center gap-2">
            {isPaid ? (
              <span className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-green-500/20 text-green-400 text-sm font-semibold border border-green-500/30">
                <CheckCircle2 className="w-4 h-4" /> PAID
              </span>
            ) : (
              <span className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-yellow-500/20 text-yellow-400 text-sm font-semibold border border-yellow-500/30">
                <AlertCircle className="w-4 h-4" /> PENDING
              </span>
            )}
            <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-medium border ${statusColor}`}>
              {reservation.status?.replace(/_/g, " ").toUpperCase()}
            </span>
          </div>
        </div>

        {/* Countdown for checked-in reservations */}
        {reservation.status === "checked_in" && (timeRemaining || checkoutElapsed) && (
          <div className={`mb-6 p-4 rounded-lg border flex items-start gap-3 ${checkoutElapsed ? "bg-gold-500/10 border-gold-500/30" : "bg-brown-900 border-brown-800"}`}>
            <Clock className="w-5 h-5 text-gold-500 flex-shrink-0 mt-0.5" />
            <p className="text-cream-300 text-sm">
              {checkoutElapsed ? (
                <span className="text-gold-400 font-semibold">Your check-out time has elapsed. You are now eligible for check-out. Please proceed to the reception to check out.</span>
              ) : (
                <>Time remaining until check-out: <span className="text-gold-400 font-bold">{timeRemaining}</span></>
              )}
            </p>
          </div>
        )}

        {/* No refund notice */}
        <div className="mb-6 p-4 rounded-lg bg-brown-900 border border-brown-800 flex items-start gap-3">
          <Info className="w-5 h-5 text-gold-500 flex-shrink-0 mt-0.5" />
          <p className="text-cream-300 text-sm">
            <span className="text-gold-400 font-semibold">Refund Policy:</span> No refunds once the check-in date has started. You can only cancel and request a refund if the check-in date has not yet been reached. Check-out time is 6:00 PM on your check-out date.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-brown-900 border-brown-800">
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold text-cream-100 mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-gold-500" />
                Booking Information
              </h2>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-gold-500 flex-shrink-0" />
                  <div>
                    <p className="text-cream-300 text-sm">Check-in</p>
                    <p className="text-cream-100 font-medium">{reservation.checkInDate ? new Date(reservation.checkInDate).toLocaleDateString("en-NG", { weekday: "short", year: "numeric", month: "long", day: "numeric" }) : "N/A"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-gold-500 flex-shrink-0" />
                  <div>
                    <p className="text-cream-300 text-sm">Check-out</p>
                    <p className="text-cream-100 font-medium">{reservation.checkOutDate ? new Date(reservation.checkOutDate).toLocaleDateString("en-NG", { weekday: "short", year: "numeric", month: "long", day: "numeric" }) : "N/A"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <User className="w-4 h-4 text-gold-500 flex-shrink-0" />
                  <div>
                    <p className="text-cream-300 text-sm">Guest</p>
                    <p className="text-cream-100 font-medium">{reservation.guestName || "N/A"}{reservation.numberOfGuests ? ` (${reservation.numberOfGuests} guests)` : ""}</p>
                  </div>
                </div>
                {reservation.nights != null && (
                  <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4 text-gold-500 flex-shrink-0" />
                    <div>
                      <p className="text-cream-300 text-sm">Nights</p>
                      <p className="text-cream-100 font-medium">{reservation.nights}</p>
                    </div>
                  </div>
                )}
                {reservation.totalPrice != null && (
                  <div className="flex items-center gap-3">
                    <Star className="w-4 h-4 text-gold-500 flex-shrink-0" />
                    <div>
                      <p className="text-cream-300 text-sm">Total Amount</p>
                      <p className="text-gold-500 font-bold text-xl">&#8358;{reservation.totalPrice.toLocaleString()}</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-brown-900 border-brown-800">
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold text-cream-100 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-gold-500" />
                Contact Information
              </h2>
              <div className="space-y-4">
                {reservation.guestEmail && (
                  <div>
                    <p className="text-cream-300 text-sm">Email</p>
                    <p className="text-cream-100 font-medium">{reservation.guestEmail}</p>
                  </div>
                )}
                {reservation.guestPhone && (
                  <div>
                    <p className="text-cream-300 text-sm">Phone</p>
                    <p className="text-cream-100 font-medium">{reservation.guestPhone}</p>
                  </div>
                )}
                {reservation.createdAt && (
                  <div>
                    <p className="text-cream-300 text-sm">Booked On</p>
                    <p className="text-cream-100 font-medium">{new Date(reservation.createdAt).toLocaleDateString("en-NG", { year: "numeric", month: "long", day: "numeric" })}</p>
                  </div>
                )}
              </div>
              {canCancel && (
                <div className="mt-8">
                  <Button onClick={handleCancel} disabled={cancelling} className="w-full bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 py-3">
                    <X className="w-4 h-4 mr-2" />
                    {cancelling ? "Cancelling..." : "Cancel Reservation"}
                  </Button>
                  <p className="text-cream-500 text-xs text-center mt-2">You can cancel only before the check-in date.</p>
                </div>
              )}
              {!canCancel && !["cancelled", "checked_out"].includes(reservation.status?.toLowerCase()) && checkInDatePassed && (
                <div className="mt-6 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                  The check-in date has passed. Cancellation and refunds are no longer available.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Room Details */}
        {room && (
          <Card className="bg-brown-900 border-brown-800 mt-6">
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold text-cream-100 mb-4">Room Details</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  {room.images && room.images.length > 0 && (
                    <img src={room.images[0]} alt={room.name} className="w-full h-48 object-cover rounded-lg mb-3" />
                  )}
                  <h3 className="text-cream-100 font-semibold text-lg">{room.name}</h3>
                  <div className="flex items-center gap-4 mt-2 text-cream-300 text-sm">
                    <span className="flex items-center gap-1"><BedDouble className="w-4 h-4 text-gold-500" /> {room.bedType}</span>
                    <span className="flex items-center gap-1"><User className="w-4 h-4 text-gold-500" /> {room.guestsAllowed} guests</span>
                    <span className="text-gold-400 font-semibold">&#8358;{room.price.toLocaleString()}/night</span>
                  </div>
                  {room.experienceDescription && (
                    <p className="text-cream-300 text-sm mt-3">{room.experienceDescription}</p>
                  )}
                </div>
                <div>
                  {room.amenities && room.amenities.length > 0 && (
                    <div className="mb-3">
                      <p className="text-cream-300 text-sm mb-1">Amenities</p>
                      <div className="flex flex-wrap gap-1">
                        {room.amenities.map((a, i) => (
                          <span key={i} className="text-xs px-2 py-1 rounded bg-brown-950 text-cream-200 border border-brown-800">{a}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {room.features && room.features.length > 0 && (
                    <div>
                      <p className="text-cream-300 text-sm mb-1">Features</p>
                      <div className="flex flex-wrap gap-1">
                        {room.features.map((f, i) => (
                          <span key={i} className="text-xs px-2 py-1 rounded bg-brown-950 text-cream-200 border border-brown-800">{f}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              {room.id && (
                <div className="mt-3">
                  <Link href={`/rooms/${room.id}`}>
                    <Button variant="outline" size="sm" className="border-brown-800 text-cream-300 hover:text-gold-400">View Room</Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Transactions */}
        {reservation.transactions && reservation.transactions.length > 0 && (
          <Collapsible open={txOpen} onOpenChange={setTxOpen} className="bg-brown-900 border border-brown-800 rounded-lg p-6 mt-6">
            <CollapsibleTrigger className="flex items-center justify-between w-full">
              <h2 className="text-xl font-semibold text-cream-100">Transactions ({reservation.transactions.length})</h2>
              <ChevronDown className={`w-5 h-5 text-gold-500 transition-transform ${txOpen ? "rotate-180" : ""}`} />
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-4">
              <div className="space-y-3">
                {reservation.transactions.map((tx) => (
                  <div key={tx.id} className="bg-brown-950 border border-brown-800 rounded-lg p-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      <div><p className="text-cream-300 text-xs">Reference</p><p className="text-cream-100 font-mono">{tx.transactionReference || tx.id.slice(0, 8)}</p></div>
                      <div><p className="text-cream-300 text-xs">Amount</p><p className="text-cream-100 font-semibold">&#8358;{tx.amount.toLocaleString()}</p></div>
                      <div><p className="text-cream-300 text-xs">Method</p><p className="text-cream-100 capitalize">{tx.paymentMethod}</p></div>
                      <div><p className="text-cream-300 text-xs">Status</p>
                        <span className={`text-xs px-2 py-1 rounded capitalize ${tx.status === "paid" ? "bg-green-500/20 text-green-300" : tx.status === "refunded" ? "bg-red-500/20 text-red-300" : "bg-yellow-500/20 text-yellow-300"}`}>{tx.status}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        <div className="mt-8">
          <Link href="/" className="inline-flex items-center gap-2 text-cream-200 hover:text-gold-500 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back to Home
          </Link>
        </div>
      </div>

      <Footer />
    </main>
  );
}
