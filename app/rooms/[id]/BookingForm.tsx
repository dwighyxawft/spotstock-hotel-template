"use client";

import { useState, useTransition } from "react";
import { createBooking, type BookingActionResult } from "@/app/bookings/actions";
import { estimateStay, formatMoney } from "@/lib/money";
import { nightsBetween, todayInLagos } from "@/lib/dates";

interface Props {
  roomTypeId: number;
  capacityAdults: number;
  capacityChildren: number;
  nightlyRate: string | null;
  currency: string;
  defaultCheckIn?: string;
  defaultCheckOut?: string;
  defaultAdults?: number;
  defaultChildren?: number;
}

export default function BookingForm({
  roomTypeId,
  capacityAdults,
  capacityChildren,
  nightlyRate,
  currency,
  defaultCheckIn,
  defaultCheckOut,
  defaultAdults,
  defaultChildren,
}: Props) {
  const [checkIn, setCheckIn] = useState(defaultCheckIn ?? "");
  const [checkOut, setCheckOut] = useState(defaultCheckOut ?? "");
  const [rooms, setRooms] = useState(1);
  const [adults, setAdults] = useState(defaultAdults ?? 1);
  const [children, setChildren] = useState(defaultChildren ?? 0);
  const [result, setResult] = useState<BookingActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  const today = todayInLagos();
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const estimate =
    nightlyRate && nights > 0 ? estimateStay({ nightlyRate, nights, rooms }) : null;
  const maxOccupancy = (capacityAdults + capacityChildren) * rooms;
  const overCapacity = adults + children > maxOccupancy;
  const invalidDates = nights <= 0;
  const bookingDisabled = !nightlyRate || pending || overCapacity || invalidDates;

  if (!nightlyRate) {
    return (
      <div className="bg-charcoal-900 border border-charcoal-800 rounded-xl p-6 mt-6">
        <p className="text-cream-300 font-semibold">Price on request</p>
        <p className="text-cream-500 text-sm mt-2">Online booking is not available for this room. Please contact the hotel.</p>
      </div>
    );
  }

  const inputClass = "w-full bg-charcoal-950 border border-charcoal-700 text-cream-100 rounded-md h-11 px-3";

  return (
    <form
      action={(formData) => startTransition(async () => setResult(await createBooking(null, formData)))}
      className="bg-charcoal-900 border border-charcoal-800 rounded-xl p-6 mt-6 space-y-4"
    >
      <h2 className="text-lg font-semibold text-cream-100">Book this room</h2>

      <input type="hidden" name="roomTypeId" value={roomTypeId} />

      {/* Honeypot: hidden from real users */}
      <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-cream-300 text-xs uppercase tracking-wider mb-2">Full name</label>
          <input name="name" required className={inputClass} placeholder="Mary-Jane O'Neil" />
          {result?.fieldErrors?.name && <p className="text-red-300 text-xs mt-1">{result.fieldErrors.name}</p>}
        </div>
        <div>
          <label className="block text-cream-300 text-xs uppercase tracking-wider mb-2">Email</label>
          <input name="email" type="email" required className={inputClass} placeholder="you@example.com" />
          {result?.fieldErrors?.email && <p className="text-red-300 text-xs mt-1">{result.fieldErrors.email}</p>}
        </div>
        <div>
          <label className="block text-cream-300 text-xs uppercase tracking-wider mb-2">Phone</label>
          <input name="phone" type="tel" required className={inputClass} placeholder="08012345678" />
          {result?.fieldErrors?.phone && <p className="text-red-300 text-xs mt-1">{result.fieldErrors.phone}</p>}
        </div>
        <div>
          <label className="block text-cream-300 text-xs uppercase tracking-wider mb-2">Check-in</label>
          <input
            name="checkIn"
            type="date"
            required
            min={today}
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            className={inputClass}
          />
          {result?.fieldErrors?.checkIn && <p className="text-red-300 text-xs mt-1">{result.fieldErrors.checkIn}</p>}
        </div>
        <div>
          <label className="block text-cream-300 text-xs uppercase tracking-wider mb-2">Check-out</label>
          <input
            name="checkOut"
            type="date"
            required
            min={checkIn || today}
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            className={inputClass}
          />
          {result?.fieldErrors?.checkOut && <p className="text-red-300 text-xs mt-1">{result.fieldErrors.checkOut}</p>}
        </div>
        <div>
          <label className="block text-cream-300 text-xs uppercase tracking-wider mb-2">Rooms</label>
          <input
            name="numberOfRooms"
            type="number"
            min={1}
            max={50}
            value={rooms}
            onChange={(e) => setRooms(Math.max(1, Number(e.target.value) || 1))}
            className={inputClass}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-cream-300 text-xs uppercase tracking-wider mb-2">Adults</label>
            <input
              name="adults"
              type="number"
              min={1}
              max={capacityAdults * 50}
              value={adults}
              onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-cream-300 text-xs uppercase tracking-wider mb-2">Children</label>
            <input
              name="children"
              type="number"
              min={0}
              value={children}
              onChange={(e) => setChildren(Math.max(0, Number(e.target.value) || 0))}
              className={inputClass}
            />
          </div>
        </div>
        <div className="md:col-span-2">
          <label className="block text-cream-300 text-xs uppercase tracking-wider mb-2">Special requests (optional)</label>
          <textarea name="specialRequests" rows={3} maxLength={2000} className="w-full bg-charcoal-950 border border-charcoal-700 text-cream-100 rounded-md p-3" />
        </div>
      </div>

      <div className="bg-charcoal-950 border border-charcoal-800 rounded-lg p-4">
        {estimate ? (
          <p className="text-cream-100 font-semibold">
            Estimated total: <span className="text-gold-400">{formatMoney(estimate, currency)}</span>
          </p>
        ) : (
          <p className="text-cream-400 text-sm">Choose your dates to see an estimate.</p>
        )}
        <p className="text-cream-500 text-xs mt-1">
          Estimated total. The final amount is confirmed by the hotel system.
        </p>
      </div>

      {overCapacity && (
        <p className="text-yellow-300 text-sm">
          This room type holds {capacityAdults} adult(s){capacityChildren > 0 ? ` and ${capacityChildren} child(ren)` : ""} each. Add more rooms or reduce guests.
        </p>
      )}
      {result?.error && <p className="text-red-300 text-sm">{result.error}</p>}

      <button type="submit" disabled={bookingDisabled} className="btn-gold w-full py-4 rounded-md font-semibold disabled:opacity-50 disabled:cursor-not-allowed">
        {pending ? "Submitting..." : "Request booking"}
      </button>
      <p className="text-cream-500 text-xs text-center">
        You'll pay securely after the hotel system confirms availability.
      </p>
    </form>
  );
}
