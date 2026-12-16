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

export const revalidate = 300;

export default async function HomePage() {
  let rooms: RoomType[] = [];
  let facilities: HotelFacility[] = [];
  let mediaMap = new Map<number, string[]>();

  try {
    const [roomsPage, facilitiesPage] = await Promise.all([
      listRoomTypes({ page: 1, perPage: 6 }),
      listFacilities({ page: 1, perPage: 6 }),
    ]);
    rooms = roomsPage.items;
    facilities = facilitiesPage.items;
    if (rooms.length > 0) {
      mediaMap = await getRoomTypeMediaMap(rooms.map((r) => r.id));
    }
  } catch (error) {
    console.error("Homepage data failed:", (error as any)?.status ?? error);
  }

  const fallbackImageFor = (id: number) => {
    const images = mediaMap.get(id);
    return images && images.length > 0 ? images[0] : siteImages.roomModern;
  };

  return (
    <main className="bg-charcoal-950 min-h-screen overflow-x-hidden">
      <Header />
      <Hero />
      <HighlightsStrip />
      <AboutSection />
      <RoomsSection rooms={rooms} fallbackImageFor={fallbackImageFor} />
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
