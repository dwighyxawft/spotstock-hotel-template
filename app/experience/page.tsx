import { Suspense } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { siteImages } from "@/lib/site-images";
import { listFacilities, listRoomTypes } from "@/lib/spotstock";
import { getRoomTypeMediaMap } from "@/lib/services/room-type-media.service";
import { isProviderOutage, UNAVAILABLE_MESSAGE } from "@/lib/spotstock-errors";
import { Card, CardContent } from "@/components/ui/card";
import { BedDouble, Users, ConciergeBell } from "lucide-react";

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="bg-charcoal-900 border border-charcoal-800 rounded-xl overflow-hidden animate-pulse">
          <div className="aspect-[4/3] bg-charcoal-800" />
          <div className="p-5 space-y-3">
            <div className="h-5 bg-charcoal-800 rounded w-2/3" />
            <div className="h-4 bg-charcoal-800 rounded w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

async function RoomExperiences() {
  try {
    const roomsPage = await listRoomTypes({ page: 1, perPage: 6 });
    const mediaMap = await getRoomTypeMediaMap(roomsPage.items.map((r) => r.id));

    if (roomsPage.items.length === 0) {
      return (
        <div className="text-center py-16">
          <p className="text-cream-400 text-lg">No rooms are published yet</p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {roomsPage.items.map((room) => {
          const images = mediaMap.get(room.id) ?? [];
          const adultsCount = room.capacity?.adults ?? 2;
          const childrenCount = room.capacity?.children ?? 0;
          const capacityLabel = [
            `${adultsCount} adult${adultsCount === 1 ? "" : "s"}`,
            childrenCount > 0 ? `${childrenCount} child${childrenCount === 1 ? "" : "ren"}` : null,
          ]
            .filter(Boolean)
            .join(", ");

          return (
            <Link key={room.id} href={`/rooms/${room.id}`}>
              <Card className="bg-charcoal-900 border-charcoal-800 overflow-hidden hover:border-gold-500/40 transition-all duration-300">
                {images.length > 0 && (
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={images[0]}
                      alt={room.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/80 to-transparent" />
                  </div>
                )}
                <CardContent className="p-5">
                  <h3 className="text-xl font-semibold text-cream-100 mb-2">{room.name}</h3>
                  <div className="flex items-center gap-4 text-cream-400 text-sm mb-2">
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4 text-gold-500" /> {capacityLabel}
                    </span>
                  </div>
                  {room.description && (
                    <p className="text-cream-400 text-sm line-clamp-2">{room.description}</p>
                  )}
                  <p className="text-gold-500 text-xs mt-3 font-medium">Click to view experience</p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    );
  } catch (error) {
    if (isProviderOutage(error)) {
      console.error("Experience rooms failed:", (error as any).status);
    } else {
      console.error("Experience rooms failed unexpectedly:", error);
    }
    return (
      <div className="text-center py-16">
        <p className="text-cream-400 text-lg">{UNAVAILABLE_MESSAGE}</p>
      </div>
    );
  }
}

async function FacilityListSection() {
  try {
    const facilitiesPage = await listFacilities({ page: 1, perPage: 6 });

    if (facilitiesPage.items.length === 0) {
      return (
        <div className="text-center py-16">
          <p className="text-cream-400 text-lg">No facilities are published yet</p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {facilitiesPage.items.map((facility) => (
          <Card key={facility.id} className="bg-charcoal-900 border-charcoal-800 hover:border-gold-500/40 transition-all duration-300">
            <CardContent className="p-8 text-center">
              <div className="flex justify-center mb-4">
                <div className="p-4 bg-gold-500/10 rounded-lg">
                  <ConciergeBell className="w-8 h-8 text-gold-500" />
                </div>
              </div>
              <h3 className="text-xl font-semibold text-cream-100">{facility.name}</h3>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  } catch (error) {
    if (isProviderOutage(error)) {
      console.error("Experience facilities failed:", (error as any).status);
    } else {
      console.error("Experience facilities failed unexpectedly:", error);
    }
    return (
      <div className="text-center py-16">
        <p className="text-cream-400 text-lg">{UNAVAILABLE_MESSAGE}</p>
      </div>
    );
  }
}

export default function ExperiencePage() {
  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />

      {/* Hero */}
      <section className="relative h-[60vh] flex items-center justify-center pt-28">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${siteImages.poolOutdoor})` }} />
        <div className="absolute inset-0 bg-charcoal-950/70" />
        <div className="relative z-10 text-center px-4">
          <div className="gold-divider mb-6" />
          <h1 className="text-5xl md:text-7xl font-bold text-cream-100 mb-4">Our Experience</h1>
          <p className="text-xl md:text-2xl text-cream-300 max-w-2xl mx-auto">Create unforgettable memories at De Crab Hotel &amp; Suites</p>
        </div>
      </section>

      {/* Room Experiences */}
      <section className="py-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="text-center mb-14">
            <div className="gold-divider mb-6" />
            <h2 className="text-3xl md:text-4xl font-bold text-cream-100 mb-4">Room Experiences</h2>
            <p className="text-cream-400 max-w-2xl mx-auto">Discover the unique experience each room offers.</p>
          </div>
          <Suspense fallback={<SkeletonGrid />}>
            <RoomExperiences />
          </Suspense>
        </div>
      </section>

      {/* Facilities Grid */}
      <section className="py-24 bg-charcoal-900">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="text-center mb-14">
            <div className="gold-divider mb-6" />
            <h2 className="text-3xl md:text-4xl font-bold text-cream-100 mb-4">Our Facilities</h2>
            <p className="text-cream-400 max-w-2xl mx-auto">Experience our premium facilities designed to make your stay exceptional.</p>
          </div>
          <Suspense fallback={<SkeletonGrid />}>
            <FacilityListSection />
          </Suspense>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-charcoal-950">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <div className="gold-divider mb-6" />
          <h2 className="text-3xl md:text-5xl font-bold text-cream-100 mb-6 tracking-tight">Ready to Experience It All?</h2>
          <p className="text-cream-400 text-lg mb-8 max-w-2xl mx-auto">Book your stay at De Crab Hotel &amp; Suites and enjoy access to all our world-class facilities and experiences.</p>
          <Link href="/rooms" className="btn-gold inline-block px-8 py-4 rounded-md font-semibold text-lg transition-all">
            Explore Rooms
          </Link>
        </div>
      </section>

      <Footer />
    </main>
  );
}
