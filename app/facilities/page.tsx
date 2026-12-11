"use client";

import React, { useState, useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { siteImages } from "@/lib/site-images";
import { Card, CardContent } from "@/components/ui/card";
import FacilityImageCarousel from "@/components/FacilityImageCarousel";

interface Facility {
  id: string;
  title: string;
  description?: string;
  images?: string[];
}

export default function FacilitiesPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);

  useEffect(() => {
    fetch("/api/facilities")
      .then((r) => r.json())
      .then((data) => { if (data.facilities) setFacilities(data.facilities); });
  }, []);

  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />

      {/* Hero Section */}
      <section className="relative h-[60vh] flex items-center justify-center pt-28">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${siteImages.exterior})` }} />
        <div className="absolute inset-0 bg-charcoal-950/70" />
        <div className="relative z-10 text-center px-4">
          <div className="gold-divider mb-6" />
          <h1 className="text-5xl md:text-7xl font-bold text-cream-100 mb-4">Facilities</h1>
          <p className="text-xl md:text-2xl text-cream-300 max-w-2xl mx-auto">Discover our world-class facilities</p>
        </div>
      </section>

      {/* Facilities Grid */}
      <section className="py-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          {facilities.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {facilities.map((facility) => (
                <Card key={facility.id} className="bg-charcoal-900 border-charcoal-800 overflow-hidden hover:border-gold-500/40 transition-all duration-300">
                  <FacilityImageCarousel facility={facility} showLink />
                  <CardContent className="p-5">
                    <h3 className="text-xl font-semibold text-cream-100 mb-2">{facility.title}</h3>
                    <p className="text-cream-400 text-sm line-clamp-3">{facility.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <span className="text-5xl mb-4 block text-gold-500">&#127968;</span>
              <p className="text-cream-400 text-lg">No facilities information available</p>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
}
