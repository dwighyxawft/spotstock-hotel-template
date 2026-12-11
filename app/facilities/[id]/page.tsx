"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronLeft, ChevronRight, Clock, MapPin, Phone } from "lucide-react";

interface Facility {
  id: string;
  title: string;
  name?: string;
  description?: string;
  images?: string[];
  openTime?: string;
  closeTime?: string;
  isOpen?: boolean;
}

export default function FacilityDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [facility, setFacility] = useState<Facility | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentImage, setCurrentImage] = useState(0);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/facilities/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.facility) setFacility(data.facility);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  // Auto-rotate images
  useEffect(() => {
    if (!facility || !facility.images || facility.images.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % facility.images!.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [facility]);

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

  if (!facility) {
    return (
      <main className="bg-charcoal-950 min-h-screen">
        <Header />
        <div className="flex flex-col items-center justify-center min-h-[60vh] pt-28 px-4">
          <span className="text-5xl mb-4 text-gold-500">&#127968;</span>
          <p className="text-cream-300 text-xl mb-4">Facility not found</p>
          <a href="/facilities" className="btn-gold px-6 py-3 rounded-md font-semibold transition-all">Back to Facilities</a>
        </div>
        <Footer />
      </main>
    );
  }

  const images = facility.images || [];
  const name = facility.title || facility.name || "Facility";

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
                  <img src={img} alt={`${name} - Image ${idx + 1}`} className="w-full h-full object-cover" />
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

        {/* Facility Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2">
            <div className="gold-divider mb-4" />
            <h1 className="text-3xl md:text-4xl font-bold text-cream-100 mb-3">{name}</h1>
            <p className="text-cream-400 text-lg mb-8 leading-relaxed">
              {facility.description || "Experience our world-class facility designed for your comfort and enjoyment."}
            </p>

            {/* Status & Hours */}
            <Card className="bg-charcoal-900 border-charcoal-800 mb-8">
              <CardContent className="p-6">
                <div className="flex flex-wrap gap-6">
                  {facility.openTime && facility.closeTime && (
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-gold-500/10 rounded-lg">
                        <Clock className="w-5 h-5 text-gold-400" />
                      </div>
                      <div>
                        <p className="text-cream-400 text-sm">Operating Hours</p>
                        <p className="text-cream-100 font-medium">
                          {facility.openTime} - {facility.closeTime}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${facility.isOpen ? "bg-green-500/10" : "bg-red-500/10"}`}>
                      <div className={`w-3 h-3 rounded-full ${facility.isOpen ? "bg-green-500" : "bg-red-500"}`} />
                    </div>
                    <div>
                      <p className="text-cream-400 text-sm">Status</p>
                      <p className={`font-medium ${facility.isOpen ? "text-green-400" : "text-red-400"}`}>
                        {facility.isOpen ? "Open Now" : "Closed"}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Location Info */}
            <Card className="bg-charcoal-900 border-charcoal-800">
              <CardContent className="p-6">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-gold-400 mt-0.5" />
                  <div>
                    <p className="text-cream-100 font-medium mb-1">Location</p>
                    <p className="text-cream-400">De Crab Hotel & Suites, No 2 Dan Amadi Street, Stream View, Atali Town, Ohio Akpor LGA, Rivers State</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-4 pt-4 border-t border-charcoal-800">
                  <Phone className="w-5 h-5 text-gold-400" />
                  <div>
                    <p className="text-cream-400 text-sm">Contact</p>
                    <a href="tel:07078000030" className="text-cream-100 font-medium hover:text-gold-400 transition-colors">
                      07078000030
                    </a>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div>
            <Card className="bg-charcoal-900 border-charcoal-800 sticky top-28">
              <CardContent className="p-6">
                <h2 className="text-xl font-bold text-cream-100 mb-4">Need Help?</h2>
                <p className="text-cream-400 text-sm mb-4">
                  Contact our front desk for more information about this facility or to make a reservation.
                </p>
                <div className="space-y-3">
                  <a
                    href="tel:07078000030"
                    className="flex items-center gap-2 text-gold-400 hover:text-gold-300 transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    <span>07078000030</span>
                  </a>
                </div>
                <div className="mt-6">
                  <a
                    href="/rooms"
                    className="btn-gold block text-center px-6 py-3 rounded-md font-semibold transition-all"
                  >
                    Book Your Stay
                  </a>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
