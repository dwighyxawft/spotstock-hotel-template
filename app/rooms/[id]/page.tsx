import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { siteImages } from "@/lib/site-images";
import { getRoomType, getRoomTypeRate, getRoomTypeAvailability, AvailabilityValidationError } from "@/lib/spotstock";
import { getRoomImages } from "@/lib/roomImages";
import { formatMoney } from "@/lib/format";
import { todayInLagos } from "@/lib/dates";
import { isProviderOutage, UNAVAILABLE_MESSAGE } from "@/lib/spotstock-errors";
import { Users, BedDouble, CalendarDays, CheckCircle2, XCircle } from "lucide-react";
import BookingForm from "./BookingForm";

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
    const result = await getRoomTypeAvailability(roomId, {
      checkIn,
      checkOut,
      adults,
      children,
    });
    const availability = result ?? { available_rooms: null as number | null };

    if (availability.available_rooms === null || availability.available_rooms === 0) {
      return (
        <p className="flex items-center gap-2 text-red-300">
          <XCircle className="w-4 h-4" /> Not available for these dates
        </p>
      );
    }

    return (
      <p className="flex items-center gap-2 text-green-300">
        <CheckCircle2 className="w-4 h-4" /> {availability.available_rooms} room
        {availability.available_rooms === 1 ? "" : "s"} available for these dates
      </p>
    );
  } catch (error) {
    if (error instanceof AvailabilityValidationError) {
      return <p className="text-yellow-300">{error.message}</p>;
    }
    if (isProviderOutage(error)) {
      console.error("Availability check failed:", (error as any).status);
      return <p className="text-cream-400">{UNAVAILABLE_MESSAGE}</p>;
    }
    console.error("Availability check failed unexpectedly:", error);
    return <p className="text-cream-400">{UNAVAILABLE_MESSAGE}</p>;
  }
}

export default async function RoomDetailPage({ params, searchParams }: PageProps) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [room, rate] = await Promise.all([getRoomType(id), getRoomTypeRate(id)]);
  if (!room) notFound();
  const roomData: NonNullable<typeof room> = room;

  const images = getRoomImages(roomData);
  const nightlyRate = rate?.nightly_rate ?? roomData.base_nightly_rate;
  const rateCurrency = rate?.currency ?? roomData.currency;

  const checkIn = firstParam(searchParams.checkIn);
  const checkOut = firstParam(searchParams.checkOut);
  const adultsRaw = firstParam(searchParams.adults);
  const childrenRaw = firstParam(searchParams.children);
  const adults = adultsRaw ? Number(adultsRaw) : undefined;
  const children = childrenRaw ? Number(childrenRaw) : undefined;
  const today = todayInLagos();

  const capacityAdults = roomData.capacity?.adults ?? 2;
  const capacityChildren = roomData.capacity?.children ?? 0;
  const capacityLabel = [
    `${capacityAdults} adult${capacityAdults === 1 ? "" : "s"}`,
    capacityChildren > 0 ? `${capacityChildren} child${capacityChildren === 1 ? "" : "ren"}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />

      <section
        className="relative h-[40vh] min-h-[320px] flex items-center justify-center pt-28"
        style={{ backgroundImage: `url(${images[0] ?? siteImages.room})` }}
      >
        <div className="absolute inset-0 bg-charcoal-950/70" />
        <div className="relative z-10 text-center px-4">
          <div className="gold-divider mb-6" />
          <h1 className="text-5xl md:text-7xl font-bold text-cream-100 mb-4">{roomData.name}</h1>
        </div>
        <div className="absolute inset-0 bg-cover bg-center" />
      </section>

      <section className="pb-16">
        <div className="max-w-6xl mx-auto px-4 md:px-8">
          <Link href="/rooms" className="text-gold-400 hover:text-gold-500 text-sm font-medium">
            &larr; Back to Rooms
          </Link>
        </div>
      </section>

      <section className="pb-16">
        <div className="max-w-6xl mx-auto px-4 md:px-8 grid lg:grid-cols-2 gap-10">
          {/* Gallery (placeholder images; SpotStock provides no room photos) */}
          <div className="grid gap-3">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-charcoal-950 flex items-center justify-center">
              <Image
                src={images[0]}
                alt={`${roomData.name} at DE CRAB HOTEL & SUITES`}
                width={800}
                height={600}
                className="w-2/3 h-2/3 object-contain"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-charcoal-950 flex items-center justify-center">
                <Image
                  src={images[0]}
                  alt={`${roomData.name} logo`}
                  width={320}
                  height={240}
                  loading="lazy"
                  className="w-2/3 h-2/3 object-contain"
                />
              </div>
              <div className="aspect-[4/3] rounded-xl overflow-hidden">
                <Image
                  src={images[1]}
                  alt={`${roomData.name} room`}
                  width={400}
                  height={300}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Details */}
          <div>
            <h1 className="text-4xl md:text-5xl font-bold text-cream-100 mb-4">{roomData.name}</h1>
            <div className="flex items-center gap-4 text-cream-300 mb-6">
              <span className="flex items-center gap-2">
                <Users className="w-5 h-5 text-gold-500" /> {capacityLabel}
              </span>
              <span className="flex items-center gap-2">
                <BedDouble className="w-5 h-5 text-gold-500" /> Room {roomData.id}
              </span>
            </div>
            {roomData.description && <p className="text-cream-400 leading-relaxed mb-6">{roomData.description}</p>}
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
                    <span className="text-cream-500 normal-case tracking-normal"> (optional)</span>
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
                  <AvailabilityResult roomId={roomData.id} checkIn={checkIn} checkOut={checkOut} adults={adults} children={children} />
                </div>
              )}
            </div>

            {/* Booking form */}
            <BookingForm
              roomTypeId={roomData.id}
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
