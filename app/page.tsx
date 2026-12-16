import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  Reveal,
  Hero,
  HighlightsStrip,
  AboutSection,
  DiningBanner,
  WorldClassAmenities,
  GallerySection,
  LocationSection,
  RoomsSection,
  FacilitiesSection,
  BookingComingSoon,
} from "@/components/HomeSections";
import { listRoomTypes, listFacilities } from "@/lib/spotstock";
import { getRoomTypeMediaMap } from "@/lib/services/room-type-media.service";
import { siteImages } from "@/lib/site-images";
import type { RoomType, HotelFacility } from "@/lib/spotstock/types";
import type { RoomTypeDisplayItem } from "@/components/HomeSections";

export const revalidate = 300;

export default async function HomePage() {
  let rooms: RoomTypeDisplayItem[] = [];
  let facilities: HotelFacility[] = [];

  try {
    const [roomsPage, facilitiesPage] = await Promise.all([
      listRoomTypes({ page: 1, perPage: 6 }),
      listFacilities({ page: 1, perPage: 6 }),
    ]);
    let mediaMap = new Map<number, string[]>();
    if (roomsPage.items.length > 0) {
      mediaMap = await getRoomTypeMediaMap(roomsPage.items.map((r) => r.id));
    }
    rooms = roomsPage.items.map((room) => ({
      ...room,
      image:
        mediaMap.get(room.id)?.[0] ?? siteImages.roomModern,
    }));
    facilities = facilitiesPage.items;
  } catch (error) {
    console.error("Homepage data failed:", (error as any)?.status ?? error);
  }

  return (
    <main className="bg-charcoal-950 min-h-screen overflow-x-hidden">
      <Header />
      <Hero />
      <HighlightsStrip />
      <AboutSection />
      <RoomsSection rooms={rooms} />
      <DiningBanner />
      <FacilitiesSection facilities={facilities} />
      <WorldClassAmenities />
      <GallerySection />
      <LocationSection />
      <BookingComingSoon />
      <Footer />
    </main>
  );
}
