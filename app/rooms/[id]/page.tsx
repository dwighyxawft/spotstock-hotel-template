"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import ReservationForm from "@/components/ReservationForm";
import { Star, Users, Wifi, Car, Utensils, ChevronLeft, ChevronRight, BedDouble } from "lucide-react";

interface Room {
  id: string;
  name: string;
  description?: string;
  experienceDescription?: string;
  bedType?: string;
  price: number;
  images?: string[];
  capacity?: number;
  guestsAllowed?: number;
  availableCount?: number;
  amenities?: string[];
  features?: string[];
}

export default function RoomDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentImage, setCurrentImage] = useState(0);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/rooms/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.room) setRoom(data.room);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  // Auto-rotate images
  useEffect(() => {
    if (!room || !room.images || room.images.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % room.images!.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [room]);

  if (loading) {
    return (
      <main className="bg-charcoal-950 min-h-screen">
        <Header />
        <div className="flex justify-center items-center min-h-[60vh] pt-28">
          <div className="w-10 h-10 border-4 border-gold-500 border-t-transparent rounded-full animate-spin" />
        </div>
        <Footer />
      </main>
    );
  }

  if (!room) {
    return (
      <main className="bg-charcoal-950 min-h-screen">
        <Header />
        <div className="flex flex-col items-center justify-center min-h-[60vh] pt-28 px-4">
          <span className="text-5xl mb-4 text-gold-500">&#127968;</span>
          <p className="text-cream-300 text-xl mb-4">Room not found</p>
          <a href="/rooms" className="btn-gold px-6 py-3 rounded-md font-semibold transition-all">Back to Rooms</a>
        </div>
        <Footer />
      </main>
    );
  }

  const images = room.images || [];
  const guests = room.guestsAllowed || room.capacity || 2;
  const amenities = room.amenities || [];
  const features = room.features || [];
  const availableCount = room.availableCount ?? 0;
  const availabilityText = availableCount > 3 ? "Available" : availableCount > 0 ? "Limited" : "Fully Booked";
  const availabilityColor = availableCount > 3 ? "text-green-400" : availableCount > 0 ? "text-yellow-400" : "text-red-400";
  const isFormClosed = availableCount === 0;

  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />

      <div className="pt-28 pb-16 max-w-7xl mx-auto px-4 md:px-8">
        {/* Image Gallery Carousel */}
        <div className="mb-10">
          {images.length > 0 ? (
            <div className="relative aspect-[16/9] rounded-xl overflow-hidden ring-1 ring-charcoal-800">
              {images.map((img, idx) => (
                <div
                  key={idx}
                  className={`absolute inset-0 transition-opacity duration-700 ${idx === currentImage ? "opacity-100" : "opacity-0"}`}
                >
                  <img src={img} alt={`${room.name} - Image ${idx + 1}`} className="w-full h-full object-cover" />
                </div>
              ))}

              {/* Navigation Arrows */}
              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setCurrentImage((prev) => (prev - 1 + images.length) % images.length)}
                    className="absolute left-4 top-1/2 -translate-y-1/2 bg-charcoal-950/80 hover:bg-gold-500 text-cream-100 p-3 rounded-full transition-all ring-1 ring-charcoal-700 hover:ring-gold-500"
                  >
                    <ChevronLeft size={24} />
                  </button>
                  <button
                    onClick={() => setCurrentImage((prev) => (prev + 1) % images.length)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 bg-charcoal-950/80 hover:bg-gold-500 text-cream-100 p-3 rounded-full transition-all ring-1 ring-charcoal-700 hover:ring-gold-500"
                  >
                    <ChevronRight size={24} />
                  </button>
                </>
              )}

              {/* Dots Indicator */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                {images.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentImage(idx)}
                    className={`w-2.5 h-2.5 rounded-full transition-all ${idx === currentImage ? "bg-gold-500 scale-125" : "bg-cream-300/50 hover:bg-cream-300/70"}`}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="aspect-[16/9] rounded-xl bg-charcoal-900 flex items-center justify-center ring-1 ring-charcoal-800">
              <span className="text-6xl text-gold-500">&#127968;</span>
            </div>
          )}

          {/* Thumbnail Strip */}
          {images.length > 1 && (
            <div className="flex gap-2 mt-3 overflow-x-auto pb-2 scrollbar-hide">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentImage(idx)}
                  className={`flex-shrink-0 w-20 h-14 rounded-md overflow-hidden ring-2 transition-all ${idx === currentImage ? "ring-gold-500" : "ring-charcoal-700 hover:ring-charcoal-600"}`}
                >
                  <img src={img} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Room Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2">
            <div className="gold-divider mb-4" />
            <h1 className="text-3xl md:text-4xl font-bold text-cream-100 mb-3">{room.name}</h1>
            <p className="text-cream-400 text-lg mb-8 leading-relaxed">{room.experienceDescription || room.description || "Experience luxury and comfort in this beautifully appointed room."}</p>

            {/* Experience Description */}
            {room.experienceDescription && room.experienceDescription !== room.description && (
              <div className="mb-8 p-5 bg-charcoal-900 rounded-lg border border-charcoal-800">
                <h3 className="text-gold-500 text-sm font-semibold uppercase tracking-wider mb-2">Experience</h3>
                <p className="text-cream-300 leading-relaxed">{room.experienceDescription}</p>
              </div>
            )}

            {/* Quick Info */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                { icon: Users, label: "Guests Allowed", value: `${guests} People` },
                { icon: BedDouble, label: "Bed Type", value: room.bedType || "Standard" },
                { icon: Star, label: "Availability", value: availabilityText, customColor: availabilityColor },
                { icon: Wifi, label: "WiFi", value: "Free" },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div key={idx} className="bg-charcoal-900 rounded-lg p-4 text-center border border-charcoal-800 hover:border-gold-500/40 transition-colors">
                    <Icon className="w-6 h-6 text-gold-400 mx-auto mb-2" />
                    <p className="text-cream-400 text-xs">{item.label}</p>
                    <p className={`font-semibold text-sm ${(item as any).customColor || "text-cream-100"}`}>{item.value}</p>
                  </div>
                );
              })}
            </div>

            {/* Amenities */}
            {amenities.length > 0 && (
              <div className="mb-8">
                <h2 className="text-xl font-bold text-cream-100 mb-4">Amenities</h2>
                <div className="flex flex-wrap gap-2">
                  {amenities.map((amenity, idx) => (
                    <span key={idx} className="flex items-center gap-2 text-cream-300 bg-charcoal-900 px-4 py-2 rounded-full text-sm border border-charcoal-800">
                      <Star className="w-4 h-4 text-gold-400" />
                      {amenity}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Features */}
            {features.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-cream-100 mb-4">Features</h2>
                <div className="flex flex-wrap gap-2">
                  {features.map((feature, idx) => (
                    <span key={idx} className="flex items-center gap-2 text-cream-300 bg-charcoal-800 px-4 py-2 rounded-full text-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-gold-500" />
                      {feature}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Booking Information */}
            <div className="mt-8 p-6 bg-charcoal-900 rounded-lg border border-charcoal-800">
              <h2 className="text-xl font-bold text-cream-100 mb-4">Booking Information</h2>
              <div className="space-y-3 text-sm text-cream-300">
                <div className="flex items-start gap-3">
                  <span className="text-gold-400 font-bold mt-0.5">1.</span>
                  <p>Select your check-in and check-out dates, then specify the number of guests.</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-gold-400 font-bold mt-0.5">2.</span>
                  <p>Choose your preferred payment method — card payment via Paystack or bank transfer.</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-gold-400 font-bold mt-0.5">3.</span>
                  <p>Once payment is confirmed, you'll receive a confirmation email with your check-in token.</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-gold-400 font-bold mt-0.5">4.</span>
                  <p>Present your check-in token at reception upon arrival to complete your check-in.</p>
                </div>
              </div>
            </div>

            {/* Policies */}
            <div className="mt-6 p-6 bg-charcoal-900 rounded-lg border border-charcoal-800">
              <h2 className="text-xl font-bold text-cream-100 mb-4">Policies</h2>
              <div className="space-y-2 text-sm text-cream-300">
                <p><span className="text-gold-400 font-semibold">Check-in:</span> From 12:00 PM</p>
                <p><span className="text-gold-400 font-semibold">Check-out:</span> By 11:00 AM</p>
                <p><span className="text-gold-400 font-semibold">Cancellation:</span> Free cancellation before 12 PM on check-in day. No refunds after check-in time begins.</p>
                <p><span className="text-gold-400 font-semibold">Guests:</span> Maximum {guests} guests per room. Extra guests may incur additional charges.</p>
              </div>
            </div>
          </div>

          {/* Reservation Card */}
          <div>
            <Card className="bg-charcoal-900 border-charcoal-800 sticky top-28">
              <CardContent className="p-6">
                <div className="gold-divider mb-4" />
                <h2 className="text-xl font-bold text-cream-100 mb-2">Book This Room</h2>
                <p className={`text-sm mb-4 font-medium ${availabilityColor}`}>{availabilityText}</p>
                {isFormClosed ? (
                  <div className="py-8 text-center">
                    <p className="text-red-400 text-lg font-semibold mb-2">Fully Booked</p>
                    <p className="text-cream-400 text-sm">This room is currently unavailable for booking. Please check back later or explore our other rooms.</p>
                    <a href="/rooms" className="inline-block mt-4 btn-gold px-6 py-2 rounded-md text-sm font-semibold">View Other Rooms</a>
                  </div>
                ) : (
                  <ReservationForm room={room} />
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
