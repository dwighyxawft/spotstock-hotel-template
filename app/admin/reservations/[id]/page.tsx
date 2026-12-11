"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { ArrowLeft, Clock, LogOut, RotateCcw, ChevronDown, CircleCheck as CheckCircle2, CircleAlert as AlertCircle, BedDouble, Users, KeyRound, Calendar } from "lucide-react";
import Link from "next/link";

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

interface ReservationDetail {
  id: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkInDate: string;
  checkOutDate: string;
  status: string;
  totalPrice: number;
  numberOfGuests: number;
  numAdults: number;
  numChildren: number;
  roomId: string;
  nights: number;
  createdAt: string;
  checkinToken: string | null;
  room?: RoomDetail;
  transactions?: Transaction[];
  paymentStatus?: string;
}

const statusColors: Record<string, string> = {
  pending: "bg-blue-500 text-white",
  paid_not_checked_in: "bg-green-500 text-white",
  checked_in: "bg-gold-500 text-brown-950",
  checked_out: "bg-gray-500 text-white",
  cancelled: "bg-red-500 text-white",
};

const CHECKOUT_HOUR = 18;

function getCheckoutTime(dateStr: string): Date {
  const d = new Date(dateStr);
  d.setHours(CHECKOUT_HOUR, 0, 0, 0);
  return d;
}

export default function AdminReservationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [reservation, setReservation] = useState<ReservationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRemaining, setTimeRemaining] = useState<string>("");
  const [checkoutElapsed, setCheckoutElapsed] = useState(false);
  const [txOpen, setTxOpen] = useState(false);
  const [confirmPaidTx, setConfirmPaidTx] = useState<Transaction | null>(null);
  const [confirmingPaid, setConfirmingPaid] = useState(false);

  const [checkinTokenInput, setCheckinTokenInput] = useState("");
  const [checkinSubmitting, setCheckinSubmitting] = useState(false);

  const [refunding, setRefunding] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  useEffect(() => {
    fetchReservation();
  }, [id]);

  useEffect(() => {
    if (!reservation) return;
    const timer = setInterval(() => {
      if (reservation.status !== "checked_in") {
        setTimeRemaining("");
        return;
      }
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
        setTimeRemaining("Check-out time has passed");
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [reservation]);

  async function fetchReservation() {
    try {
      const response = await fetch(`/api/reservation/${id}`, { credentials: "include" });
      if (!response.ok) throw new Error("Failed to fetch");
      const data = await response.json();
      setReservation(data.reservation);
    } catch (error) {
      toast.error("Failed to fetch reservation");
    } finally {
      setLoading(false);
    }
  }

  async function handleCheckin() {
    if (!reservation || !checkinTokenInput.trim()) return;
    setCheckinSubmitting(true);
    try {
      const response = await fetch(`/api/reservation/${reservation.id}/checkin`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: checkinTokenInput.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Check-in failed");
      toast.success("Guest checked in successfully");
      setCheckinTokenInput("");
      await fetchReservation();
    } catch (error: any) {
      toast.error(error.message || "Failed to check in");
    } finally {
      setCheckinSubmitting(false);
    }
  }

  async function handleCheckout() {
    if (!reservation) return;
    if (!confirm("Check out this guest?")) return;
    setCheckingOut(true);
    try {
      const response = await fetch(`/api/reservation/${reservation.id}/checkout`, {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Check-out failed");
      toast.success("Guest checked out");
      await fetchReservation();
    } catch (error: any) {
      toast.error(error.message || "Failed to check out");
    } finally {
      setCheckingOut(false);
    }
  }

  async function handleRefund() {
    if (!confirm("Refund the transaction for this reservation? This will cancel the reservation if the check-in date has not been reached yet.")) return;
    setRefunding(true);
    try {
      const tx = reservation?.transactions?.[0];
      if (!tx) {
        toast.error("No transaction found for this reservation");
        return;
      }
      const refundRes = await fetch(`/api/transaction/refund/${tx.id}`, {
        method: "POST",
        credentials: "include",
      });
      if (!refundRes.ok) {
        const errData = await refundRes.json();
        throw new Error(errData.error || "Refund failed");
      }
      toast.success("Transaction refunded successfully");
      await fetchReservation();
    } catch (error: any) {
      toast.error(error.message || "Failed to refund transaction");
    } finally {
      setRefunding(false);
    }
  }

  const handleConfirmPaid = async () => {
    if (!confirmPaidTx) return;
    setConfirmingPaid(true);
    try {
      const response = await fetch(`/api/transaction/${confirmPaidTx.id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "paid" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to confirm");
      toast.success("Transaction confirmed as paid. Check-in token sent to guest.");
      setConfirmPaidTx(null);
      await fetchReservation();
    } catch (error: any) {
      toast.error(error.message || "Failed to confirm transaction");
    } finally {
      setConfirmingPaid(false);
    }
  };

  async function handleCancel() {
    if (!reservation) return;
    if (!confirm("Cancel this reservation? The transaction will be refunded.")) return;
    try {
      const response = await fetch(`/api/reservation/cancel-manually/${reservation.id}`, {
        method: "PATCH",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to cancel");
      toast.success("Reservation cancelled");
      await fetchReservation();
    } catch (error: any) {
      toast.error(error.message || "Failed to cancel reservation");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-brown-950 p-6 flex items-center justify-center">
        <p className="text-cream-300">Loading...</p>
      </div>
    );
  }

  if (!reservation) {
    return (
      <div className="min-h-screen bg-brown-950 p-6">
        <div className="max-w-4xl mx-auto">
          <Link href="/admin/reservations">
            <Button variant="ghost" className="text-gold-500 mb-4"><ArrowLeft className="w-4 h-4 mr-2" />Back</Button>
          </Link>
          <p className="text-cream-300">Reservation not found</p>
        </div>
      </div>
    );
  }

  const isPaid = reservation.paymentStatus === "paid";
  const checkInDatePassed = new Date(reservation.checkInDate).getTime() <= Date.now();
  const canRefund = (reservation.status === "pending" || reservation.status === "paid_not_checked_in") && !checkInDatePassed;
  const canCheckOut = reservation.status === "checked_in";
  const canCancel = (reservation.status === "pending" || reservation.status === "paid_not_checked_in" || reservation.status === "checked_in");
  const room = reservation.room;

  return (
    <div className="min-h-screen bg-brown-950 p-6">
      <div className="max-w-4xl mx-auto">
        <Link href="/admin/reservations">
          <Button variant="ghost" className="text-gold-500 mb-6"><ArrowLeft className="w-4 h-4 mr-2" />Back to Reservations</Button>
        </Link>

        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <h1 className="text-3xl font-bold text-cream-100">Reservation #{reservation.id.slice(0, 8)}</h1>
          <div className="flex items-center gap-2">
            {isPaid ? (
              <span className="flex items-center gap-1 px-3 py-1 rounded-full bg-green-500/20 text-green-300 text-sm font-semibold">
                <CheckCircle2 className="w-4 h-4" /> PAID
              </span>
            ) : (
              <span className="flex items-center gap-1 px-3 py-1 rounded-full bg-yellow-500/20 text-yellow-300 text-sm font-semibold">
                <AlertCircle className="w-4 h-4" /> PENDING
              </span>
            )}
            <Badge className={statusColors[reservation.status] || "bg-gray-500 text-white"}>{reservation.status.replace(/_/g, " ").toUpperCase()}</Badge>
          </div>
        </div>

        {/* Countdown for checked-in reservations */}
        {reservation.status === "checked_in" && timeRemaining && (
          <div className={`mb-6 rounded-lg p-4 flex items-center gap-2 text-cream-300 border ${checkoutElapsed ? "bg-red-500/10 border-red-500/30" : "bg-brown-900 border-brown-800"}`}>
            <Clock className="w-5 h-5 text-gold-500" />
            <span>{checkoutElapsed ? "Check-out time has passed — you can check out this guest now." : `Time remaining: ${timeRemaining}`}</span>
          </div>
        )}

        {/* Check-in token form for paid_not_checked_in reservations */}
        {reservation.status === "paid_not_checked_in" && (
          <div className="mb-6 rounded-lg p-4 bg-brown-900 border border-gold-500/30">
            <div className="flex items-center gap-2 mb-3">
              <KeyRound className="w-5 h-5 text-gold-500" />
              <h2 className="text-lg font-semibold text-cream-100">Check-In</h2>
            </div>
            <p className="text-cream-300 text-sm mb-3">Enter the check-in token provided by the guest to check them in.</p>
            <div className="flex gap-2">
              <Input
                type="text"
                value={checkinTokenInput}
                onChange={(e) => setCheckinTokenInput(e.target.value)}
                placeholder="Enter check-in token (e.g. DECRAB-XXXXXXXXXXXXXXX)"
                className="bg-brown-950 border-brown-800 text-cream-100 flex-1"
                onKeyDown={(e) => e.key === "Enter" && handleCheckin()}
              />
              <Button onClick={handleCheckin} disabled={checkinSubmitting || !checkinTokenInput.trim()} className="bg-gold-500 text-brown-950 hover:bg-gold-600">
                {checkinSubmitting ? "Checking in..." : "Check In"}
              </Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-brown-900 border border-brown-800 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-cream-100 mb-4">Guest Information</h2>
            <div className="space-y-3">
              <div><p className="text-cream-300 text-sm">Name</p><p className="text-cream-100 font-semibold">{reservation.guestName}</p></div>
              <div><p className="text-cream-300 text-sm">Email</p><p className="text-cream-100">{reservation.guestEmail}</p></div>
              <div><p className="text-cream-300 text-sm">Phone</p><p className="text-cream-100">{reservation.guestPhone}</p></div>
              <div><p className="text-cream-300 text-sm">Number of Guests</p><p className="text-cream-100 font-semibold">{reservation.numberOfGuests} ({reservation.numAdults} adults, {reservation.numChildren} children)</p></div>
            </div>
          </div>

          <div className="bg-brown-900 border border-brown-800 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-cream-100 mb-4">Booking Details</h2>
            <div className="space-y-3">
              <div><p className="text-cream-300 text-sm">Check-in Date</p><p className="text-cream-100 font-semibold">{new Date(reservation.checkInDate).toLocaleDateString()}</p></div>
              <div><p className="text-cream-300 text-sm">Check-out Date</p><p className="text-cream-100 font-semibold">{new Date(reservation.checkOutDate).toLocaleDateString()}</p></div>
              <div><p className="text-cream-300 text-sm">Nights</p><p className="text-cream-100 font-semibold">{reservation.nights}</p></div>
              <div><p className="text-cream-300 text-sm">Total Amount</p><p className="text-cream-100 font-semibold text-lg text-gold-400">&#8358;{reservation.totalPrice.toLocaleString()}</p></div>
              <div><p className="text-cream-300 text-sm">Check-out Time</p><p className="text-cream-100 font-semibold">6:00 PM</p></div>
            </div>
          </div>

          {room && (
            <div className="bg-brown-900 border border-brown-800 rounded-lg p-6 md:col-span-2">
              <h2 className="text-lg font-semibold text-cream-100 mb-4">Room Details</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  {room.images && room.images.length > 0 && (
                    <img src={room.images[0]} alt={room.name} className="w-full h-48 object-cover rounded-lg mb-3" />
                  )}
                  <h3 className="text-cream-100 font-semibold text-lg">{room.name}</h3>
                  <div className="flex items-center gap-4 mt-2 text-cream-300 text-sm">
                    <span className="flex items-center gap-1"><BedDouble className="w-4 h-4 text-gold-500" /> {room.bedType}</span>
                    <span className="flex items-center gap-1"><Users className="w-4 h-4 text-gold-500" /> {room.guestsAllowed} guests</span>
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
              <div className="mt-3">
                <Link href={`/admin/rooms/${room.id}`}>
                  <Button variant="outline" size="sm" className="border-brown-800 text-cream-300">View Room Details</Button>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Transactions dropdown */}
        {reservation.transactions && reservation.transactions.length > 0 && (
          <Collapsible open={txOpen} onOpenChange={setTxOpen} className="bg-brown-900 border border-brown-800 rounded-lg p-6 mb-6">
            <CollapsibleTrigger className="flex items-center justify-between w-full">
              <h2 className="text-lg font-semibold text-cream-100">Transactions ({reservation.transactions.length})</h2>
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
                        <span className={`text-xs px-2 py-1 rounded capitalize ${tx.status === "paid" ? "bg-green-500/20 text-green-300" : tx.status === "refunded" ? "bg-red-500/20 text-red-300" : tx.status === "failed" ? "bg-red-500/20 text-red-300" : "bg-yellow-500/20 text-yellow-300"}`}>{tx.status}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-3">
                      <Link href={`/admin/transactions?highlight=${tx.id}`}>
                        <Button variant="outline" size="sm" className="border-brown-800 text-cream-300">View Details</Button>
                      </Link>
                      {tx.status !== "paid" && tx.status !== "refunded" && (
                        <Button onClick={() => setConfirmPaidTx(tx)} size="sm" className="bg-green-600 hover:bg-green-700 text-white">Confirm Paid</Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        <div className="bg-brown-900 border border-brown-800 rounded-lg p-6">
          <h2 className="text-lg font-semibold text-cream-100 mb-4">Actions</h2>
          {!isPaid && reservation.status === "pending" && (
            <p className="text-yellow-300 text-sm mb-3">Only reservations with a paid transaction can be checked in. Confirm the transaction as paid first.</p>
          )}
          <div className="flex flex-wrap gap-3">
            {canCheckOut && (
              <Button onClick={handleCheckout} disabled={checkingOut} className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2">
                <LogOut className="w-4 h-4" />
                {checkingOut ? "Checking out..." : checkoutElapsed ? "Check Out (time passed)" : "Check Out"}
              </Button>
            )}
            {canCancel && (
              <Button onClick={handleCancel} variant="destructive">Cancel Reservation</Button>
            )}
            {canRefund && isPaid && (
              <Button onClick={handleRefund} disabled={refunding} variant="outline" className="border-red-800 text-red-300 hover:bg-red-900/20">
                <RotateCcw className="w-4 h-4 mr-1" />
                {refunding ? "Refunding..." : "Refund Transaction"}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Confirm Paid Modal */}
      <Dialog open={!!confirmPaidTx} onOpenChange={(open) => !open && setConfirmPaidTx(null)}>
        <DialogContent className="bg-brown-900 border-brown-800">
          <DialogHeader>
            <DialogTitle className="text-cream-100">Confirm Transaction as Paid</DialogTitle>
            <DialogDescription className="text-cream-300">
              You are about to confirm that this reservation transaction has been paid. This will move the reservation to "Paid (Not Checked In)" and send a check-in token to the guest's email.
            </DialogDescription>
          </DialogHeader>
          {confirmPaidTx && (
            <div className="bg-brown-950 border border-brown-800 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-cream-300">Reference</span><span className="text-cream-100 font-mono">{confirmPaidTx.transactionReference || confirmPaidTx.id.slice(0, 8)}</span></div>
              <div className="flex justify-between"><span className="text-cream-300">Amount</span><span className="text-cream-100 font-semibold">&#8358;{confirmPaidTx.amount.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-cream-300">Method</span><span className="text-cream-100 capitalize">{confirmPaidTx.paymentMethod}</span></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmPaidTx(null)} className="border-brown-800 text-cream-300">Cancel</Button>
            <Button onClick={handleConfirmPaid} disabled={confirmingPaid} className="bg-green-600 hover:bg-green-700 text-white">
              {confirmingPaid ? "Confirming..." : "Confirm Paid"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
