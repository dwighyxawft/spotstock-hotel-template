"use client";

import React, { useState, useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { siteImages } from "@/lib/site-images";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import FacilityImageCarousel from "@/components/FacilityImageCarousel";
import { BedDouble, Users } from "lucide-react";

interface Facility {
  id: string;
  name: string;
  title?: string;
  description?: string;
  images?: string[];
  experience?: string;
}

interface Room {
  id: string;
  name: string;
  description?: string;
  experienceDescription?: string;
  bedType?: string;
  price?: number;
  images?: string[];
  guestsAllowed?: number;
  capacity?: number;
}

export default function ExperiencePage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/facilities").then((r) => r.json()),
      fetch("/api/rooms").then((r) => r.json()),
    ]).then(([facData, roomData]) => {
      if (facData.facilities) setFacilities(facData.facilities);
      if (roomData.rooms) setRooms(roomData.rooms);
    });
  }, []);

  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />

      {/* Hero Section */}
      <section className="relative h-[60vh] flex items-center justify-center pt-28">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${siteImages.poolOutdoor})` }} />
        <div className="absolute inset-0 bg-charcoal-950/70" />
        <div className="relative z-10 text-center px-4">
          <div className="gold-divider mb-6" />
          <h1 className="text-5xl md:text-7xl font-bold text-cream-100 mb-4">Our Experience</h1>
          <p className="text-xl md:text-2xl text-cream-300 max-w-2xl mx-auto">Create unforgettable memories at De Crab Hotel & Suites</p>
        </div>
      </section>

      {/* Room Experiences */}
      <section className="py-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="text-center mb-14">
            <div className="gold-divider mb-6" />
            <h2 className="text-3xl md:text-4xl font-bold text-cream-100 mb-4">Room Experiences</h2>
            <p className="text-cream-400 max-w-2xl mx-auto">Discover the unique experience each room offers. Click on a room to explore what awaits you.</p>
          </div>
          {rooms.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {rooms.map((room) => (
                <Card
                  key={room.id}
                  className="bg-charcoal-900 border-charcoal-800 overflow-hidden hover:border-gold-500/40 transition-all duration-300 cursor-pointer"
                  onClick={() => setSelectedRoom(room)}
                >
                  {room.images && room.images.length > 0 && (
                    <div className="relative h-56 overflow-hidden">
                      <img src={room.images[0]} alt={room.name} className="w-full h-full object-cover hover:scale-105 transition-transform duration-500" />
                      <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/80 to-transparent" />
                    </div>
                  )}
                  <CardContent className="p-5">
                    <h3 className="text-xl font-semibold text-cream-100 mb-2">{room.name}</h3>
                    <div className="flex items-center gap-4 text-cream-400 text-sm mb-2">
                      {room.bedType && <span className="flex items-center gap-1"><BedDouble className="w-4 h-4 text-gold-500" /> {room.bedType}</span>}
                      <span className="flex items-center gap-1"><Users className="w-4 h-4 text-gold-500" /> {room.guestsAllowed || room.capacity} guests</span>
                    </div>
                    <p className="text-cream-400 text-sm line-clamp-2">{room.experienceDescription || room.description}</p>
                    <p className="text-gold-500 text-xs mt-3 font-medium">Click to view experience</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <p className="text-cream-400 text-lg">No rooms available at the moment</p>
            </div>
          )}
        </div>
      </section>

      {/* Facilities Grid */}
      <section className="py-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="text-center mb-14">
            <div className="gold-divider mb-6" />
            <h2 className="text-3xl md:text-4xl font-bold text-cream-100 mb-4">Our Facilities</h2>
            <p className="text-cream-400 max-w-2xl mx-auto">Experience our premium facilities designed to make your stay exceptional and memorable.</p>
          </div>
          {facilities.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {facilities.map((facility) => (
                <Card key={facility.id} className="bg-charcoal-900 border-charcoal-800 overflow-hidden hover:border-gold-500/40 transition-all duration-300">
                  <FacilityImageCarousel facility={facility} showLink />
                  <CardContent className="p-5">
                    <h3 className="text-xl font-semibold text-cream-100 mb-2">{facility.name || facility.title}</h3>
                    <p className="text-cream-400 text-sm line-clamp-3">{facility.description}</p>
                    {facility.experience && (
                      <p className="text-cream-300 text-sm mt-2 italic line-clamp-2">{facility.experience}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <p className="text-cream-400 text-lg">No facilities available at the moment</p>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-charcoal-900">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <div className="gold-divider mb-6" />
          <h2 className="text-3xl md:text-4xl font-bold text-cream-100 mb-6">Ready to Experience It All?</h2>
          <p className="text-cream-400 text-lg mb-8 max-w-2xl mx-auto">Book your stay at De Crab Hotel & Suites and enjoy access to all our world-class facilities and experiences.</p>
          <a href="/rooms" className="btn-gold inline-block px-8 py-4 rounded-md font-semibold text-lg transition-all">Book Your Stay</a>
        </div>
      </section>

      {/* Room Experience Modal */}
      <Dialog open={!!selectedRoom} onOpenChange={(open) => !open && setSelectedRoom(null)}>
        <DialogContent className="bg-charcoal-900 border-charcoal-800 max-w-2xl p-0 overflow-hidden">
          {selectedRoom && (
            <>
              {selectedRoom.images && selectedRoom.images.length > 0 && (
                <div className="relative h-64 overflow-hidden rounded-t-lg">
                  <img src={selectedRoom.images[0]} alt={selectedRoom.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-charcoal-900/80 to-transparent" />
                </div>
              )}
              <DialogHeader className="p-6 pb-2">
                <DialogTitle className="text-2xl font-bold text-cream-100">{selectedRoom.name}</DialogTitle>
                <div className="flex items-center gap-4 text-cream-400 text-sm mt-2">
                  {selectedRoom.bedType && <span className="flex items-center gap-1"><BedDouble className="w-4 h-4 text-gold-500" /> {selectedRoom.bedType}</span>}
                  <span className="flex items-center gap-1"><Users className="w-4 h-4 text-gold-500" /> {selectedRoom.guestsAllowed || selectedRoom.capacity} guests</span>
                  {selectedRoom.price && <span className="text-gold-400 font-semibold">&#8358;{selectedRoom.price.toLocaleString()}/night</span>}
                </div>
              </DialogHeader>
              <div className="px-6 pb-6">
                <h4 className="text-gold-500 text-sm font-semibold uppercase tracking-wider mb-2">Experience</h4>
                <p className="text-cream-300 leading-relaxed">{selectedRoom.experienceDescription || selectedRoom.description || "No experience description available."}</p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Footer />
    </main>
  );
}
