if (!room) notFound();
  const roomData: NonNullable<typeof room> = room;
  const roomData = room;

  const images = await getRoomTypeMedia(roomData.id);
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
                  <img src={images[0]} alt={roomData.name} className="w-full h-full object-cover" />
                </div>
                {images.length > 1 && (
                  <div className="grid grid-cols-3 gap-3">
                    {images.slice(1, 4).map((img, i) => (
                      <div key={i} className="aspect-square rounded-xl overflow-hidden">
                        <img src={img} alt={`${roomData.name} photo ${i + 2}`} className="w-full h-full object-cover" />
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
