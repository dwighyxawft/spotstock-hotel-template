import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { siteImages } from "@/lib/site-images";
import { getRoomType, getRoomTypeRate, getRoomTypeAvailability, AvailabilityValidationError } from "@/lib/spotstock/hotel";
import { getRoomTypeMedia } from "@/lib/services/room-type-media.service";
import { formatMoney } from "@/lib/format";
import { isProviderOutage, UNAVAILABLE_MESSAGE } from "@/lib/spotstock-errors";
import BookingForm from "./BookingForm";
import { Users, CalendarDays, BedDouble } from "lucide-react";

interface PageProps {
  params: { id: string };
  searchParams: Record<string, string | string[] | undefined>;
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function AvailabilityResult({
  roomId,
  checkIn,
  checkOut,
  adults,
  children,
}: {
  roomId: number;
  checkIn: string;
  checkOut: string;
  adults?: number;
  children?: number;
}) {
  try {
    const availability = await getRoomTypeAvailability(roomId, {
      checkIn,
      checkOut,
      adults,
      children,
    });
    const available = availability?.available_rooms;
    if (available === null || available === undefined) {
      return <p className="text-cream-300">Availability is unknown for these dates. Please contact the hotel.</p>;
    }
    if (available <= 0) {
      return <p className="text-red-300 font-semibold">Not available for these dates</p>;
    }
    return (
      <p className="text-green-300 font-semibold">
        {available} {available === 1 ? "room is" : "rooms are"} available for these dates
      </p>
    );
  } catch (error) {
    if (error instanceof AvailabilityValidationError) {
      return <p className="text-yellow-300">{error.message}</p>;
    }
    console.error("Availability check failed:", error instanceof Error ? (error as any).status : error);
    return <p className="text-cream-300">{UNAVAILABLE_MESSAGE}</p>;
  }
}

export default async function RoomDetailPage({ params, searchParams }: PageProps) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  let room: Awaited<ReturnType<typeof getRoomType>> = null;
  let rate = null as Awaited<ReturnType<typeof getRoomTypeRate>>;
  let outage = false;

  try {
    [room, rate] = await Promise.all([getRoomType(id), getRoomTypeRate(id)]);
  } catch (error) {
    if (isProviderOutage(error)) {
      outage = true;
      console.error("Room detail failed:", (error as any).status);
    } else {
      console.error("Room detail failed unexpectedly:", error);
      outage = true;
    }
  }

  if (outage) {
    return (
      <main className="bg-charcoal-950 min-h-screen">
        <Header />
        <section className="py-32 text-center px-4">
          <p className="text-cream-400 text-lg">{UNAVAILABLE_MESSAGE}</p>
          <Link href="/rooms" className="btn-gold inline-block mt-8 px-6 py-3 rounded-md font-semibold">
            Back to Rooms
          </Link>
        </section>
        <Footer />
      </main>
    );
  }

  if (!room) notFound();

  const images = await getRoomTypeMedia(room.id);
  const nightlyRate = rate?.nightly_rate ?? room.base_nightly_rate;
  const rateCurrency = rate?.currency ?? room.currency;

  const checkIn = firstParam(searchParams.checkIn);
  const checkOut = firstParam(searchParams.checkOut);
  const adultsRaw = firstParam(searchParams.adults);
  const childrenRaw = firstParam(searchParams.children);
  const adults = adultsRaw ? Number(adultsRaw) : undefined;
  const children = childrenRaw ? Number(childrenRaw) : undefined;
  const today = todayInLagos();

  const capacityAdults = room.capacity?.adults ?? 2;
  const capacityChildren = room.capacity?.children ?? 0;
  const capacityLabel = [
    `${capacityAdults} adult${capacityAdults === 1 ? "" : "s"}`,
    capacityChildren > 0 ? `${capacityChildren} child${capacityChildren === 1 ? "" : "ren"}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />

      <section className="pt-28 pb-8">
        <div className="max-w-6xl mx-auto px-4 md:px-8">
          <Link href="/rooms" className="text-gold-400 hover:text-gold-500 text-sm font-medium">
            &larr; Back to Rooms
          </Link>
        </div>
      </section>

      <section className="pb-16">
        <div className="max-w-6xl mx-auto px-4 md:px-8 grid lg:grid-cols-2 gap-10">
          {/* Gallery */}
          <div>
            {images.length > 0 ? (
              <div className="grid gap-3">
                <div className="aspect-[4/3] rounded-2xl overflow-hidden">
                  <img src={images[0]} alt={room.name} className="w-full h-full object-cover" />
                </div>
                {images.length > 1 && (
                  <div className="grid grid-cols-3 gap-3">
                    {images.slice(1, 4).map((img, i) => (
                      <div key={i} className="aspect-square rounded-xl overflow-hidden">
                        <img src={img} alt={`${room.name} photo ${i + 2}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-charcoal-900 flex items-center justify-center">
                <img src={siteImages.room} alt="" className="w-full h-full object-cover opacity-30" />
              </div>
            )}
          </div>

          {/* Details */}
          <div>
            <h1 className="text-4xl md:text-5xl font-bold text-cream-100 mb-4">{room.name}</h1>
            <div className="flex items-center gap-4 text-cream-300 mb-6">
              <span className="flex items-center gap-2">
                <Users className="w-5 h-5 text-gold-500" /> {capacityLabel}
              </span>
              <span className="flex items-center gap-2">
                <BedDouble className="w-5 h-5 text-gold-500" /> Room {room.id}
              </span>
            </div>
            {room.description && <p className="text-cream-400 leading-relaxed mb-6">{room.description}</p>}
            <p className="text-3xl font-bold text-gold-400 mb-8">
              {formatMoney(nightlyRate, rateCurrency)}
              <span className="text-cream-500 text-base font-normal"> / night</span>
            </p>

            {/* Availability checker */}
            <div className="bg-charcoal-900 border border-charcoal-800 rounded-xl p-6">
              <h2 className="text-lg font-semibold text-cream-100 mb-4 flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-gold-500" /> Check availability
              </h2>
              <form method="GET" className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="checkIn" className="block text-cream-300 text-xs uppercase tracking-wider mb-2">
                    Check-in
                  </label>
                  <input
                    type="date"
                    id="checkIn"
                    name="checkIn"
                    min={today}
                    defaultValue={checkIn ?? ""}
                    className="w-full bg-charcoal-950 border border-charcoal-700 text-cream-100 rounded-md h-11 px-3"
                  />
                </div>
                <div>
                  <label htmlFor="checkOut" className="block text-cream-300 text-xs uppercase tracking-wider mb-2">
                    Check-out
                  </label>
                  <input
                    type="date"
                    id="checkOut"
                    name="checkOut"
                    min={checkIn || today}
                    defaultValue={checkOut ?? ""}
                    className="w-full bg-charcoal-950 border border-charcoal-700 text-cream-100 rounded-md h-11 px-3"
                  />
                </div>
                <div>
                  <label htmlFor="adults" className="block text-cream-300 text-xs uppercase tracking-wider mb-2">
                    Adults
                  </label>
                  <input
                    type="number"
                    id="adults"
                    name="adults"
                    min={1}
                    max={capacityAdults || undefined}
                    defaultValue={adults ?? 1}
                    className="w-full bg-charcoal-950 border border-charcoal-700 text-cream-100 rounded-md h-11 px-3"
                  />
                </div>
                <div>
                  <label htmlFor="children" className="block text-cream-300 text-xs uppercase tracking-wider mb-2">
                    Children
                  </label>
                  <input
                    type="number"
                    id="children"
                    name="children"
                    min={0}
                    max={capacityChildren || undefined}
                    defaultValue={children ?? 0}
                    className="w-full bg-charcoal-950 border border-charcoal-700 text-cream-100 rounded-md h-11 px-3"
                  />
                </div>
                <button type="submit" className="btn-gold col-span-2 py-3 rounded-md font-semibold">
                  Check availability
                </button>
              </form>

              {checkIn && checkOut && (
                <div className="mt-4 text-sm">
                  <AvailabilityResult roomId={room.id} checkIn={checkIn} checkOut={checkOut} adults={adults} children={children} />
                </div>
              )}
            </div>

            {/* Booking form */}
            <BookingForm
              roomTypeId={room.id}
              capacityAdults={capacityAdults}
              capacityChildren={capacityChildren}
              nightlyRate={nightlyRate}
              currency={rateCurrency}
              defaultCheckIn={checkIn}
              defaultCheckOut={checkOut}
              defaultAdults={adults}
              defaultChildren={children}
 />
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
