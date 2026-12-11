"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { siteImages } from "@/lib/site-images";
import { Card, CardContent } from "@/components/ui/card";
import { Star, Wifi, Car, Utensils, Dumbbell } from "lucide-react";

interface Room {
  id: string;
  name: string;
  description?: string;
  price: number;
  images?: string[];
  capacity?: number;
  amenities?: string[];
}

// Sort rooms by price, highest to lowest (name as a tie-breaker so the order is stable)
const sortRoomsByPriceDesc = (list: Room[]) =>
  [...list].sort((a, b) => {
    const diff = Number(b.price) - Number(a.price);
    return diff !== 0 ? diff : a.name.localeCompare(b.name);
  });

const roomAmenities = [
  { icon: Wifi, name: "High-Speed WiFi", description: "Stay connected with premium internet" },
  { icon: Car, name: "Free Parking", description: "Complimentary parking for all guests" },
  { icon: Utensils, name: "Room Dining", description: "In-room dining available 24/7" },
  { icon: Dumbbell, name: "Fitness Access", description: "Full access to our fitness center" },
];

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/rooms")
      .then((r) => r.json())
      .then((data) => {
        // Rooms are displayed from highest price to lowest
        if (data.rooms) setRooms(sortRoomsByPriceDesc(data.rooms));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />

      {/* Hero Section */}
      <section className="relative h-[70vh] flex items-center justify-center pt-28">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${siteImages.room})` }} />
        <div className="absolute inset-0 bg-charcoal-950/70" />
        <div className="relative z-10 text-center px-4">
          <div className="gold-divider mb-6" />
          <h1 className="text-5xl md:text-7xl font-bold text-cream-100 mb-4">Rooms & Suites</h1>
          <p className="text-xl md:text-2xl text-cream-300 max-w-2xl mx-auto">Discover our collection of luxurious accommodations</p>
        </div>
      </section>

      {/* Luxury Redefined */}
      <section className="py-16 bg-charcoal-950">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-cream-100 mb-6">Luxury Redefined</h2>
          <p className="text-cream-400 text-lg leading-relaxed">
            Each of our rooms and suites has been thoughtfully designed to provide an unparalleled experience. From premium furnishings to state-of-the-art amenities, every detail is crafted for your ultimate comfort and satisfaction.
          </p>
        </div>
      </section>

      {/* Room Cards Grid */}
      <section className="py-16 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-10 h-10 border-4 border-gold-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : rooms.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {rooms.map((room) => {
                const images = room.images || [];
                const guests = room.capacity || 2;
                const amenities = room.amenities || [];
                return (
                  <Card key={room.id} className="bg-charcoal-900 border-charcoal-800 overflow-hidden group relative hover:border-gold-500/40 transition-all duration-300">
                    <div className="aspect-[4/3] overflow-hidden relative">
                      {images.length > 0 ? (
                        <img src={images[0]} alt={room.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <div className="w-full h-full bg-charcoal-950 flex items-center justify-center">
                          <span className="text-5xl text-gold-500">&#127968;</span>
                        </div>
                      )}
                      <div className="absolute top-3 right-3 bg-charcoal-950/80 text-gold-400 px-3 py-1 rounded-full text-sm font-medium backdrop-blur-sm">
                        {guests} Guests
                      </div>
                      <div className="absolute inset-0 bg-charcoal-950/85 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center p-6">
                        <p className="text-gold-400 font-bold text-2xl mb-2">
                          &#8358;{room.price.toLocaleString()}
                          <span className="text-cream-400 text-sm font-normal">/night</span>
                        </p>
                        <p className="text-cream-300 text-sm text-center mb-4 line-clamp-3">{room.description}</p>
                        <Link href={`/rooms/${room.id}`} className="btn-gold px-6 py-2 rounded-md font-semibold transition-all">
                          View Details
                        </Link>
                      </div>
                    </div>
                    <CardContent className="p-5">
                      <h3 className="text-xl font-semibold text-cream-100 mb-2">{room.name}</h3>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {amenities.slice(0, 3).map((amenity, idx) => (
                          <span key={idx} className="flex items-center gap-1 text-cream-400 text-xs bg-charcoal-950 px-2 py-1 rounded">
                            <Star className="w-3 h-3 text-gold-500" />
                            {amenity}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gold-400 font-bold text-lg">
                          &#8358;{room.price.toLocaleString()}
                          <span className="text-cream-500 text-sm font-normal">/night</span>
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-20">
              <span className="text-5xl mb-4 block text-gold-500">&#127968;</span>
              <p className="text-cream-400 text-lg">No rooms available at the moment</p>
            </div>
          )}
        </div>
      </section>

      {/* Room Amenities Section */}
      <section className="py-24 bg-charcoal-900">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="text-center mb-14">
            <div className="gold-divider mb-6" />
            <h2 className="text-3xl md:text-4xl font-bold text-cream-100 mb-4">Room Amenities</h2>
            <p className="text-cream-400 max-w-2xl mx-auto">Every room comes equipped with these premium amenities</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {roomAmenities.map((amenity, index) => {
              const Icon = amenity.icon;
              return (
                <div key={index} className="bg-charcoal-950 rounded-xl p-6 text-center border border-charcoal-800 hover:border-gold-500/40 transition-all duration-300">
                  <div className="flex justify-center mb-4">
                    <div className="p-3 bg-gold-500/10 rounded-lg">
                      <Icon className="w-8 h-8 text-gold-500" />
                    </div>
                  </div>
                  <h3 className="text-cream-100 font-semibold mb-2">{amenity.name}</h3>
                  <p className="text-cream-400 text-sm">{amenity.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-charcoal-950">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <div className="gold-divider mb-6" />
          <h2 className="text-3xl md:text-4xl font-bold text-cream-100 mb-6">Ready to Book Your Stay?</h2>
          <p className="text-cream-400 text-lg mb-8 max-w-2xl mx-auto">Experience the luxury and comfort of De Crab Hotel & Suites. Book your stay today and create memories that last a lifetime.</p>
          <a href="/#reservation" className="btn-gold inline-block px-8 py-4 rounded-md font-semibold text-lg transition-all">Book Now</a>
        </div>
      </section>

      <Footer />
    </main>
  );
}
