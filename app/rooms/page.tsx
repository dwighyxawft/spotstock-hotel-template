import { Suspense } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Pagination from "@/components/Pagination";
import { siteImages } from "@/lib/site-images";
import { listRoomTypes } from "@/lib/spotstock";
import { getRoomTypeMediaMap } from "@/lib/services/room-type-media.service";
import { formatMoney } from "@/lib/format";
import { isProviderOutage, UNAVAILABLE_MESSAGE } from "@/lib/spotstock-errors";
import { Users } from "lucide-react";

interface PageProps {
  searchParams: Record<string, string | string[] | undefined>;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function RoomsList({ searchParams }: PageProps) {
  const page = Math.max(1, Number(firstParam(searchParams.page)) || 1);
  const checkIn = firstParam(searchParams.checkIn);
  const checkOut = firstParam(searchParams.checkOut);
  const adults = firstParam(searchParams.adults);
  const children = firstParam(searchParams.children);

  try {
    const roomsPage = await listRoomTypes({ page, perPage: 12 });
    const mediaMap = await getRoomTypeMediaMap(roomsPage.items.map((r) => r.id));

    const roomsHref = (p: number) => {
      const params = new URLSearchParams();
      params.set("page", String(p));
      if (checkIn) params.set("checkIn", checkIn);
      if (checkOut) params.set("checkOut", checkOut);
      if (adults) params.set("adults", adults);
      if (children) params.set("children", children);
      return `/rooms?${params.toString()}`;
    };

    if (roomsPage.items.length === 0) {
      return (
        <div className="text-center py-20">
          <span className="text-5xl mb-4 block text-gold-500">&#127968;</span>
          <p className="text-cream-400 text-lg">No rooms are published yet</p>
        </div>
      );
    }

    return (
      <>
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

            const detailParams = new URLSearchParams();
            if (checkIn) detailParams.set("checkIn", checkIn);
            if (checkOut) detailParams.set("checkOut", checkOut);
            if (adults) detailParams.set("adults", adults);
            if (children) detailParams.set("children", children);
            const detailHref = `/rooms/${room.id}${detailParams.toString() ? `?${detailParams.toString()}` : ""}`;

            return (
              <Link
                key={room.id}
                href={detailHref}
                className="block bg-charcoal-900 border border-charcoal-800 overflow-hidden rounded-xl group hover:border-gold-500/40 transition-all duration-300"
              >
                <div className="aspect-[4/3] overflow-hidden relative">
                  {images.length > 0 ? (
                    <img
                      src={images[0]}
                      alt={room.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-charcoal-950 flex items-center justify-center">
                      <img
                        src={siteImages.room}
                        alt=""
                        className="w-full h-full object-cover opacity-30"
                      />
                    </div>
                  )}
                </div>
                <div className="p-5">
                  <h3 className="text-xl font-semibold text-cream-100 mb-2">{room.name}</h3>
                  {room.description && (
                    <p className="text-cream-400 text-sm line-clamp-2 mb-3">{room.description}</p>
                  )}
                  <div className="flex items-center gap-2 text-cream-400 text-sm mb-3">
                    <Users className="w-4 h-4 text-gold-500" />
                    <span>{capacityLabel}</span>
                  </div>
                  <p className="text-gold-400 font-bold text-lg">
                    From {formatMoney(room.base_nightly_rate, room.currency)}
                    <span className="text-cream-500 text-sm font-normal"> / night</span>
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
        <Pagination page={roomsPage.page} hasMore={roomsPage.hasMore} hrefFor={roomsHref} />
      </>
    );
  } catch (error) {
    if (isProviderOutage(error)) {
      console.error("Rooms listing failed:", error instanceof Error ? error.status : error);
    } else {
      console.error("Rooms listing failed unexpectedly:", error);
    }
    return (
      <div className="text-center py-20">
        <p className="text-cream-400 text-lg">{UNAVAILABLE_MESSAGE}</p>
      </div>
    );
  }
}

export default function RoomsPage({ searchParams }: PageProps) {
  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />

      <section className="relative h-[40vh] min-h-[320px] flex items-center justify-center pt-28">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${siteImages.room})` }} />
        <div className="absolute inset-0 bg-charcoal-950/70" />
        <div className="relative z-10 text-center px-4">
          <div className="gold-divider mb-6" />
          <h1 className="text-5xl md:text-7xl font-bold text-cream-100 mb-4">Rooms &amp; Suites</h1>
          <p className="text-xl md:text-2xl text-cream-300 max-w-2xl mx-auto">
            Comfort tailored to every stay
          </p>
        </div>
      </section>

      <section className="py-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <Suspense
            fallback={
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="bg-charcoal-900 border border-charcoal-800 rounded-xl overflow-hidden">
                    <div className="aspect-[4/3] bg-charcoal-800 animate-pulse" />
                    <div className="p-5 space-y-3">
                      <div className="h-5 bg-charcoal-800 rounded animate-pulse w-2/3" />
                      <div className="h-4 bg-charcoal-800 rounded animate-pulse w-full" />
                    </div>
                  </div>
                ))}
              </div>
            }
          >
            <RoomsList searchParams={searchParams} />
          </Suspense>
        </div>
      </section>

      <Footer />
    </main>
  );
}
