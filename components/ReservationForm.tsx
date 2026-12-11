"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import TransferConfirmationModal from "./TransferConfirmationModal";

interface Room {
  id: string;
  name: string;
  price: number;
  guestsAllowed?: number;
  capacity?: number;
  bedType?: string;
  experienceDescription?: string;
  availableCount?: number;
}

interface ReservationFormProps {
  room?: Room;
  rooms?: Room[];
  showRoomSelect?: boolean;
}

export default function ReservationForm({ room, rooms = [], showRoomSelect = false }: ReservationFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"online" | "transfer">("online");
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<string>(room?.id || "");
  const [formData, setFormData] = useState({
    checkIn: "",
    checkOut: "",
    adults: "1",
    children: "0",
    name: "",
    email: "",
    phone: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const roomIdToUse = showRoomSelect ? selectedRoomId : room?.id;

    if (!roomIdToUse) {
      toast.error("Please select a room.");
      return;
    }
    if (paymentMethod === "transfer") {
      setShowTransferModal(true);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/reservation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: roomIdToUse,
          guestName: formData.name,
          guestEmail: formData.email,
          guestPhone: formData.phone,
          checkInDate: formData.checkIn,
          checkOutDate: formData.checkOut,
          numberOfGuests: Number(formData.adults) + Number(formData.children),
          numAdults: Number(formData.adults),
          numChildren: Number(formData.children),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit reservation");
      if (data.authUrl) {
        toast.success("Reservation created! Redirecting to payment gateway...");
        window.location.href = data.authUrl;
      } else {
        throw new Error("Payment gateway URL was not returned. Please check your Paystack configuration or try bank transfer instead.");
      }
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const displayRooms = showRoomSelect ? rooms : (room ? [room] : []);
  const selectedRoom = displayRooms.find(r => r.id === (showRoomSelect ? selectedRoomId : room?.id));

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Payment Method */}
        <div>
          <label className="block text-cream-200 mb-3 font-medium text-sm">Payment Method</label>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setPaymentMethod("online")}
              className={`flex-1 py-2.5 rounded-lg border-2 font-medium text-sm transition-all ${paymentMethod === "online" ? "border-gold-500 bg-gold-500/10 text-gold-400" : "border-charcoal-700 text-cream-400 hover:border-gold-500/50"}`}
            >
              Pay Online
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod("transfer")}
              className={`flex-1 py-2.5 rounded-lg border-2 font-medium text-sm transition-all ${paymentMethod === "transfer" ? "border-gold-500 bg-gold-500/10 text-gold-400" : "border-charcoal-700 text-cream-400 hover:border-gold-500/50"}`}
            >
              Bank Transfer
            </button>
          </div>
        </div>

        {/* Room Type */}
        {showRoomSelect && displayRooms.length > 0 && (
          <div>
            <label className="block text-cream-200 mb-2 font-medium text-sm">Room Type</label>
            <Select value={selectedRoomId} onValueChange={setSelectedRoomId}>
              <SelectTrigger className="bg-charcoal-950 border-charcoal-700 text-cream-100">
                <SelectValue placeholder="Select room type" />
              </SelectTrigger>
              <SelectContent className="bg-charcoal-900 border-charcoal-700">
                {displayRooms.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name} - &#8358;{r.price.toLocaleString()}/night
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Price & Guest Info */}
        {selectedRoom && (
          <div className="p-4 bg-charcoal-900/50 rounded-lg border border-charcoal-800 space-y-2">
            <div>
              <p className="text-cream-400 text-xs uppercase tracking-wider mb-1">Price per night</p>
              <p className="text-gold-400 font-bold text-2xl">&#8358;{selectedRoom.price.toLocaleString()}</p>
            </div>
            {(() => {
              const guests = (selectedRoom as any).guestsAllowed || (selectedRoom as any).capacity || 2;
              return (
                <div className="flex items-center gap-3 text-xs text-cream-400">
                  <span>Max {guests} guests per room</span>
                  {(selectedRoom as any).bedType && <span>• {(selectedRoom as any).bedType}</span>}
                </div>
              );
            })()}
          </div>
        )}

        {/* Dates */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-cream-200 mb-2 font-medium text-sm">Check-in</label>
            <Input
              type="date"
              value={formData.checkIn}
              onChange={(e) => setFormData({ ...formData, checkIn: e.target.value })}
              className="bg-charcoal-950 border-charcoal-700 text-cream-100"
              required
            />
          </div>
          <div>
            <label className="block text-cream-200 mb-2 font-medium text-sm">Check-out</label>
            <Input
              type="date"
              value={formData.checkOut}
              onChange={(e) => setFormData({ ...formData, checkOut: e.target.value })}
              className="bg-charcoal-950 border-charcoal-700 text-cream-100"
              required
            />
          </div>
        </div>

        {/* Guests */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-cream-200 mb-2 font-medium text-sm">Adults</label>
            <Select value={formData.adults} onValueChange={(value) => setFormData({ ...formData, adults: value })}>
              <SelectTrigger className="bg-charcoal-950 border-charcoal-700 text-cream-100">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-charcoal-900 border-charcoal-700">
                {[1, 2, 3, 4, 5].map((n) => (
                  <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="block text-cream-200 mb-2 font-medium text-sm">Children</label>
            <Select value={formData.children} onValueChange={(value) => setFormData({ ...formData, children: value })}>
              <SelectTrigger className="bg-charcoal-950 border-charcoal-700 text-cream-100">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-charcoal-900 border-charcoal-700">
                {[0, 1, 2, 3, 4].map((n) => (
                  <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Personal Info */}
        <div className="space-y-4">
          <div>
            <label className="block text-cream-200 mb-2 font-medium text-sm">Full Name</label>
            <Input
              type="text"
              placeholder="John Doe"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="bg-charcoal-950 border-charcoal-700 text-cream-100"
              required
            />
          </div>
          <div>
            <label className="block text-cream-200 mb-2 font-medium text-sm">Email</label>
            <Input
              type="email"
              placeholder="john@example.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="bg-charcoal-950 border-charcoal-700 text-cream-100"
              required
            />
          </div>
          <div>
            <label className="block text-cream-200 mb-2 font-medium text-sm">Phone</label>
            <Input
              type="tel"
              placeholder="+234 000 000 0000"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="bg-charcoal-950 border-charcoal-700 text-cream-100"
              required
            />
          </div>
        </div>

        <Button type="submit" disabled={submitting} className="w-full btn-gold py-3 font-semibold">
          {submitting ? "Submitting..." : "Book Now"}
        </Button>

        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-center">
          <p className="text-red-400 text-xs font-medium">No refunds once check-in date starts. Cancel before check-in for a full refund.</p>
        </div>
      </form>

      <TransferConfirmationModal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        reservationData={
          (showRoomSelect ? selectedRoomId : room?.id)
            ? {
                roomId: (showRoomSelect ? selectedRoomId : room?.id)!,
                guestName: formData.name,
                guestEmail: formData.email,
                guestPhone: formData.phone,
                checkInDate: formData.checkIn,
                checkOutDate: formData.checkOut,
                numberOfGuests: Number(formData.adults) + Number(formData.children),
                numAdults: Number(formData.adults),
                numChildren: Number(formData.children),
              }
            : null
        }
      />
    </>
  );
}
