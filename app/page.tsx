"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { siteImages } from "@/lib/site-images";
import FacilityImageCarousel from "@/components/FacilityImageCarousel";
import TransferConfirmationModal from "@/components/TransferConfirmationModal";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import {
  Shield,
  Shirt,
  Utensils,
  Dumbbell,
  Users,
  Wifi,
  Clock,
  Star,
  Coffee,
  Camera,
  ChevronLeft,
  ChevronRight,
  MapPin,
  CalendarDays,
  BedDouble,
  ArrowRight,
  Sparkles,
  ConciergeBell,
  Phone,
} from "lucide-react";

/* ----------------------------- Types ----------------------------- */

interface Room {
  id: string;
  name: string;
  description?: string;
  price: number;
  images?: string[];
  capacity?: number;
  amenities?: string[];
}

interface Facility {
  id: string;
  name: string;
  description?: string;
  images?: string[];
}

/* ----------------------------- Images ----------------------------- */

const img = (id: string, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

const IMAGES = {
  hero1: siteImages.exterior,
  hero2: siteImages.lobby,
  hero3: siteImages.room,
  about: siteImages.roomAlt,
  aboutSmall: siteImages.grandLobby,
  dining: siteImages.dining,
  roomFallback: siteImages.roomModern,
  reservation: siteImages.room,
  gallery: [
    siteImages.exterior,
    siteImages.lobby,
    siteImages.grandLobby,
    siteImages.room,
    siteImages.roomAlt,
    siteImages.roomModern,
    siteImages.dining,
    siteImages.diningTable,
    siteImages.pool,
    siteImages.poolOutdoor,
    siteImages.bar,
    siteImages.barDetails,
  ],
};

// If any remote image fails, swap in a safe fallback so the layout never breaks
const onImgError = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const el = e.currentTarget;
  if (el.dataset.fallback) return;
  el.dataset.fallback = "1";
  el.src = IMAGES.roomFallback;
};

/* ----------------------------- Data ----------------------------- */

const getRoomImages = (room: Room) => room.images || [];
const getRoomCapacity = (room: Room) => room.capacity || 2;

// Sort rooms by price, highest to lowest (name as a tie-breaker so the order is stable)
const sortRoomsByPriceDesc = (list: Room[]) =>
  [...list].sort((a, b) => {
    const diff = Number(b.price) - Number(a.price);
    return diff !== 0 ? diff : a.name.localeCompare(b.name);
  });

const heroSlides = [
  {
    image: IMAGES.hero1,
    title: "Welcome to De Crab Hotel & Suites",
    subtitle: "Experience refined luxury in Rivers State",
  },
  {
    image: IMAGES.hero2,
    title: "Hospitality, thoughtfully redefined",
    subtitle: "Where Every Stay Feels Like Home",
  },
  {
    image: IMAGES.hero3,
    title: "Home Away From Home",
    subtitle: "Discover a New Standard of Living",
  },
];

const worldClassFacilities = [
  { name: "Safe", icon: Shield },
  { name: "Laundry", icon: Shirt },
  { name: "Fine Dining", icon: Utensils },
  { name: "Fitness", icon: Dumbbell },
  { name: "Conference Hall", icon: Users },
  { name: "Free WiFi", icon: Wifi },
  { name: "24/7 Security", icon: Shield },
  { name: "Room Service", icon: Clock },
  { name: "Concierge", icon: Star },
  { name: "Coffee Lounge", icon: Coffee },
  { name: "Event Center", icon: Camera },
];

const highlights = [
  { icon: MapPin, label: "Prime Location", text: "Stream View, Rivers State" },
  { icon: Wifi, label: "Free WiFi", text: "Throughout the hotel" },
  { icon: Shield, label: "24/7 Security", text: "Safe & secure stay" },
  { icon: ConciergeBell, label: "Room Service", text: "At your fingertips" },
];

/* ----------------------------- Reveal on scroll ----------------------------- */

function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
      } ${className}`}
    >
      {children}
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  text,
  light = false,
}: {
  eyebrow: string;
  title: string;
  text?: string;
  light?: boolean;
}) {
  return (
    <div className="text-center mb-14 max-w-2xl mx-auto">
      <span className="inline-flex items-center gap-2 text-gold-500 text-xs md:text-sm tracking-[0.3em] uppercase font-semibold mb-4">
        <span className="w-8 h-px bg-gold-500" />
        {eyebrow}
        <span className="w-8 h-px bg-gold-500" />
      </span>
      <h2 className={`text-3xl md:text-5xl font-bold tracking-tight mb-4 ${light ? "text-charcoal-900" : "text-cream-100"}`}>
        {title}
      </h2>
      {text && <p className={light ? "text-charcoal-600" : "text-cream-400"}>{text}</p>}
    </div>
  );
}

/* ----------------------------- Page ----------------------------- */

export default function HomePage() {
  const router = useRouter();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [facilitiesLoading, setFacilitiesLoading] = useState(true);
  const [roomsSlideIndex, setRoomsSlideIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"online" | "transfer">("online");
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [reservationForm, setReservationForm] = useState({
    roomType: "",
    checkIn: "",
    checkOut: "",
    adults: "1",
    children: "0",
    name: "",
    email: "",
    phone: "",
  });

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    fetch("/api/rooms")
      .then((r) => r.json())
      .then((data) => {
        // Rooms are displayed from highest price to lowest
        if (data.rooms) setRooms(sortRoomsByPriceDesc(data.rooms));
      })
      .catch(() => {})
      .finally(() => setRoomsLoading(false));
  }, []);

  useEffect(() => {
    fetch("/api/facilities")
      .then((r) => r.json())
      .then((data) => {
        if (data.facilities) setFacilities(data.facilities);
      })
      .catch(() => {})
      .finally(() => setFacilitiesLoading(false));
  }, []);

  const roomsPerPage = 3;
  const totalRoomPages = Math.ceil(rooms.length / roomsPerPage);
  const maxRoomsSlide = Math.max(0, totalRoomPages - 1);

  const nextRoomsSlide = useCallback(() => {
    setRoomsSlideIndex((prev) => (prev >= maxRoomsSlide ? 0 : prev + 1));
  }, [maxRoomsSlide]);

  const prevRoomsSlide = useCallback(() => {
    setRoomsSlideIndex((prev) => (prev <= 0 ? maxRoomsSlide : prev - 1));
  }, [maxRoomsSlide]);

  const buildReservationData = () => ({
    roomId: reservationForm.roomType,
    guestName: reservationForm.name,
    guestEmail: reservationForm.email,
    guestPhone: reservationForm.phone,
    checkInDate: reservationForm.checkIn,
    checkOutDate: reservationForm.checkOut,
    numberOfGuests: Number(reservationForm.adults) + Number(reservationForm.children),
  });

  const scrollToReservation = () => {
    document.getElementById("reservation")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleQuickCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (reservationForm.checkIn && reservationForm.checkOut && reservationForm.checkOut <= reservationForm.checkIn) {
      toast.error("Check-out date must be after check-in date.");
      return;
    }
    scrollToReservation();
  };

  const handleReservationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reservationForm.roomType) {
      toast.error("Please select a room type.");
      return;
    }
    if (reservationForm.checkOut <= reservationForm.checkIn) {
      toast.error("Check-out date must be after check-in date.");
      return;
    }
    if (paymentMethod === "transfer") {
      setShowTransferModal(true);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/reservation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildReservationData()),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit reservation");
      if (data.authUrl) {
        toast.success("Reservation created! Redirecting to payment gateway...");
        window.location.href = data.authUrl;
      } else {
        throw new Error(
          "Payment gateway URL was not returned. Please check your Paystack configuration or try bank transfer instead."
        );
      }
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass = "bg-charcoal-950 border-charcoal-700 text-cream-100 h-12";

  return (
    <main className="bg-charcoal-950 min-h-screen overflow-x-hidden">
      <Header />

      {/* ============================ HERO ============================ */}
      <section className="relative h-screen min-h-[640px] overflow-hidden">
        {heroSlides.map((slide, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-opacity duration-[1500ms] ${
              index === currentSlide ? "opacity-100" : "opacity-0"
            }`}
          >
            <div
              className={`absolute inset-0 bg-cover bg-center transition-transform duration-[8000ms] ease-out ${
                index === currentSlide ? "scale-110" : "scale-100"
              }`}
              style={{ backgroundImage: `url(${slide.image})` }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-charcoal-950/80 via-charcoal-950/45 to-charcoal-950" />
            <div className="relative z-10 flex flex-col items-center justify-center h-full text-center px-4 pb-24">
              <span className="text-gold-400 tracking-[0.35em] uppercase text-xs md:text-sm mb-6 font-semibold">
                Stream View &bull; Rivers State &bull; Nigeria
              </span>
              <h1 className="text-4xl md:text-6xl lg:text-8xl font-bold text-cream-100 mb-6 tracking-tight max-w-5xl leading-[1.05]">
                {slide.title}
              </h1>
              <p className="text-lg md:text-2xl text-cream-200 mb-10 max-w-2xl font-light">{slide.subtitle}</p>
              <div className="flex flex-col sm:flex-row gap-4">
                <a href="/rooms" className="btn-gold px-8 py-4 text-lg rounded-md font-semibold inline-flex items-center justify-center gap-2">
                  Explore Our Rooms <ArrowRight className="w-5 h-5" />
                </a>
                <button
                  type="button"
                  onClick={scrollToReservation}
                  className="px-8 py-4 text-lg rounded-md font-semibold text-cream-100 border border-cream-200/40 hover:border-gold-500 hover:text-gold-400 backdrop-blur-sm transition-all"
                >
                  Book Your Stay
                </button>
              </div>
            </div>
          </div>
        ))}

        {/* Slide controls */}
        <button
          aria-label="Previous slide"
          onClick={() => setCurrentSlide((p) => (p - 1 + heroSlides.length) % heroSlides.length)}
          className="hidden md:flex absolute left-6 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-charcoal-950/40 hover:bg-gold-500 text-cream-100 backdrop-blur-sm transition-all ring-1 ring-cream-200/20"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          aria-label="Next slide"
          onClick={() => setCurrentSlide((p) => (p + 1) % heroSlides.length)}
          className="hidden md:flex absolute right-6 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-charcoal-950/40 hover:bg-gold-500 text-cream-100 backdrop-blur-sm transition-all ring-1 ring-cream-200/20"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        <div className="absolute bottom-40 md:bottom-36 left-1/2 -translate-x-1/2 flex gap-3 z-20">
          {heroSlides.map((_, index) => (
            <button
              key={index}
              aria-label={`Go to slide ${index + 1}`}
              onClick={() => setCurrentSlide(index)}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                index === currentSlide ? "w-10 bg-gold-500" : "w-4 bg-cream-300/40 hover:bg-cream-300/70"
              }`}
            />
          ))}
        </div>

        {/* Quick availability bar */}
        <div className="absolute bottom-0 left-0 right-0 z-30 px-4 translate-y-1/2 hidden md:block">
          <form
            onSubmit={handleQuickCheck}
            className="max-w-5xl mx-auto bg-charcoal-900/95 backdrop-blur-md rounded-xl ring-1 ring-gold-500/30 shadow-2xl p-5 grid grid-cols-4 gap-4 items-end"
          >
            <div>
              <label className="flex items-center gap-2 text-cream-300 text-xs uppercase tracking-wider mb-2">
                <CalendarDays className="w-4 h-4 text-gold-500" /> Check-in
              </label>
              <Input
                type="date"
                min={today}
                value={reservationForm.checkIn}
                onChange={(e) => setReservationForm({ ...reservationForm, checkIn: e.target.value })}
                className={fieldClass}
              />
            </div>
            <div>
              <label className="flex items-center gap-2 text-cream-300 text-xs uppercase tracking-wider mb-2">
                <CalendarDays className="w-4 h-4 text-gold-500" /> Check-out
              </label>
              <Input
                type="date"
                min={reservationForm.checkIn || today}
                value={reservationForm.checkOut}
                onChange={(e) => setReservationForm({ ...reservationForm, checkOut: e.target.value })}
                className={fieldClass}
              />
            </div>
            <div>
              <label className="flex items-center gap-2 text-cream-300 text-xs uppercase tracking-wider mb-2">
                <Users className="w-4 h-4 text-gold-500" /> Adults
              </label>
              <Select value={reservationForm.adults} onValueChange={(value) => setReservationForm({ ...reservationForm, adults: value })}>
                <SelectTrigger className={fieldClass}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-charcoal-900 border-charcoal-700">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="btn-gold h-12 text-base font-semibold">
              Check Availability
            </Button>
          </form>
        </div>
      </section>

      {/* ============================ HIGHLIGHTS STRIP ============================ */}
      <section className="pt-16 md:pt-40 pb-16 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {highlights.map((h, i) => {
            const Icon = h.icon;
            return (
              <Reveal key={h.label} delay={i * 100}>
                <div className="flex items-center gap-4 p-5 rounded-xl bg-charcoal-900/60 ring-1 ring-charcoal-800 hover:ring-gold-500/40 transition-all h-full">
                  <div className="p-3 rounded-lg bg-gold-500/10 shrink-0">
                    <Icon className="w-6 h-6 text-gold-500" />
                  </div>
                  <div>
                    <p className="text-cream-100 font-semibold text-sm md:text-base">{h.label}</p>
                    <p className="text-cream-500 text-xs md:text-sm">{h.text}</p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ============================ ABOUT ============================ */}
      <section className="py-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8 grid lg:grid-cols-2 gap-16 items-center">
          <Reveal>
            <div className="relative pb-10 pr-6 md:pr-10">
              <div className="aspect-[4/5] rounded-2xl overflow-hidden shadow-2xl">
                <img src={IMAGES.about} onError={onImgError} alt="De Crab Hotel & Suites suite" className="w-full h-full object-cover" />
              </div>
              <div className="absolute bottom-0 right-0 w-1/2 aspect-square rounded-2xl overflow-hidden ring-8 ring-charcoal-950 shadow-2xl">
                <img src={IMAGES.aboutSmall} onError={onImgError} alt="De Crab Hotel & Suites interior" className="w-full h-full object-cover" />
              </div>
              <div className="absolute -top-5 -left-5 w-24 h-24 border-2 border-gold-500/40 rounded-2xl -z-10" />
            </div>
          </Reveal>
          <Reveal delay={150}>
            <span className="inline-flex items-center gap-2 text-gold-500 text-sm tracking-[0.3em] uppercase font-semibold mb-4">
              <span className="w-8 h-px bg-gold-500" /> About Us
            </span>
            <h2 className="text-3xl md:text-5xl font-bold text-cream-100 mb-6 tracking-tight">A New Standard of Luxury</h2>
            <p className="text-cream-400 mb-4 leading-relaxed text-lg">
              De Crab Hotel & Suites offers a unique blend of luxury, comfort, and convenience in the Stream View area of Rivers State. Our meticulously designed rooms provide the perfect home away from home.
            </p>
            <p className="text-cream-400 mb-8 leading-relaxed text-lg">
              From our world-class facilities to our exceptional service, every detail has been carefully curated to ensure an unforgettable experience for our guests.
            </p>
            <div className="grid grid-cols-2 gap-4 mb-10">
              {["Elegant Rooms & Suites", "World-Class Facilities", "Exceptional Service", "Secure & Comfortable"].map((t) => (
                <div key={t} className="flex items-center gap-3 text-cream-200">
                  <Sparkles className="w-4 h-4 text-gold-500 shrink-0" />
                  <span className="text-sm md:text-base">{t}</span>
                </div>
              ))}
            </div>
            <a href="/about" className="btn-gold inline-flex items-center gap-2 px-8 py-4 rounded-md font-semibold transition-all hover:shadow-lg">
              Discover Our Story <ArrowRight className="w-5 h-5" />
            </a>
          </Reveal>
        </div>
      </section>

      {/* ============================ ROOMS ============================ */}
      <section className="py-24 bg-charcoal-900">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <Reveal>
            <SectionHeading
              eyebrow="Accommodation"
              title="Rooms & Suites"
              text="Discover our carefully curated collection of rooms and suites designed for your ultimate comfort."
            />
          </Reveal>

          {roomsLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-10 h-10 border-4 border-gold-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : rooms.length > 0 ? (
            <div className="relative">
              <div className="overflow-hidden rounded-2xl">
                <div className="flex transition-transform duration-700 ease-in-out" style={{ transform: `translateX(-${roomsSlideIndex * 100}%)` }}>
                  {Array.from({ length: totalRoomPages }).map((_, slideIdx) => (
                    <div key={slideIdx} className="w-full flex-shrink-0 grid grid-cols-1 md:grid-cols-3 gap-6 px-0.5">
                      {rooms.slice(slideIdx * roomsPerPage, slideIdx * roomsPerPage + roomsPerPage).map((room) => (
                        <Card
                          key={room.id}
                          className="bg-charcoal-950 border-charcoal-800 overflow-hidden hover:border-gold-500/50 hover:-translate-y-1 hover:shadow-2xl hover:shadow-gold-500/5 transition-all duration-500 group rounded-2xl"
                        >
                          <div className="aspect-[4/3] overflow-hidden relative">
                            <img
                              src={getRoomImages(room)[0] || IMAGES.roomFallback}
                              onError={onImgError}
                              alt={room.name}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/70 via-transparent to-transparent" />
                            <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-charcoal-950/80 text-gold-400 px-3 py-1.5 rounded-full text-sm font-medium backdrop-blur-sm">
                              <Users className="w-4 h-4" /> {getRoomCapacity(room)} Guests
                            </div>
                          </div>
                          <CardContent className="p-6">
                            <h3 className="text-xl font-semibold text-cream-100 mb-2">{room.name}</h3>
                            <p className="text-cream-400 text-sm mb-5 line-clamp-2 min-h-[2.5rem]">{room.description}</p>
                            <div className="flex items-center justify-between pt-4 border-t border-charcoal-800">
                              <span className="text-gold-400 font-bold text-xl">
                                &#8358;{room.price.toLocaleString()}
                                <span className="text-cream-500 text-sm font-normal">/night</span>
                              </span>
                              <a
                                href={`/rooms/${room.id}`}
                                className="inline-flex items-center gap-1 text-gold-400 hover:text-gold-300 text-sm font-medium transition-colors"
                              >
                                View Details <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                              </a>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {totalRoomPages > 1 && (
                <>
                  <button
                    aria-label="Previous rooms"
                    onClick={prevRoomsSlide}
                    className="hidden md:block absolute left-0 top-1/2 -translate-y-1/2 -translate-x-5 bg-charcoal-950/90 hover:bg-gold-500 text-cream-100 p-3 rounded-full transition-all ring-1 ring-charcoal-700 hover:ring-gold-500"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button
                    aria-label="Next rooms"
                    onClick={nextRoomsSlide}
                    className="hidden md:block absolute right-0 top-1/2 -translate-y-1/2 translate-x-5 bg-charcoal-950/90 hover:bg-gold-500 text-cream-100 p-3 rounded-full transition-all ring-1 ring-charcoal-700 hover:ring-gold-500"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                  <div className="flex justify-center items-center gap-4 mt-8 md:hidden">
                    <button onClick={prevRoomsSlide} className="p-2 rounded-full bg-charcoal-950 text-cream-100 ring-1 ring-charcoal-700">
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button onClick={nextRoomsSlide} className="p-2 rounded-full bg-charcoal-950 text-cream-100 ring-1 ring-charcoal-700">
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="hidden md:flex justify-center gap-2 mt-8">
                    {Array.from({ length: totalRoomPages }).map((_, i) => (
                      <button
                        key={i}
                        aria-label={`Rooms page ${i + 1}`}
                        onClick={() => setRoomsSlideIndex(i)}
                        className={`h-1.5 rounded-full transition-all duration-500 ${i === roomsSlideIndex ? "w-10 bg-gold-500" : "w-4 bg-charcoal-700 hover:bg-charcoal-600"}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="bg-charcoal-950 border-charcoal-800 overflow-hidden rounded-2xl">
                  <div className="aspect-[4/3] skeleton" />
                  <CardContent className="p-5">
                    <div className="h-6 bg-charcoal-800 rounded mb-2 skeleton" />
                    <div className="h-4 bg-charcoal-800 rounded mb-3 skeleton" />
                    <div className="h-5 bg-charcoal-800 rounded w-1/2 skeleton" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <div className="text-center mt-14">
            <a href="/rooms" className="btn-gold inline-flex items-center gap-2 px-10 py-4 rounded-md font-semibold transition-all">
              View All Rooms <ArrowRight className="w-5 h-5" />
            </a>
          </div>
        </div>
      </section>

      {/* ============================ DINING BANNER (parallax) ============================ */}
      <section className="relative py-32 md:py-44 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center bg-fixed"
          style={{ backgroundImage: `url(${IMAGES.dining})` }}
        />
        <div className="absolute inset-0 bg-charcoal-950/75" />
        <Reveal className="relative z-10 max-w-3xl mx-auto px-4 text-center">
          <Utensils className="w-10 h-10 text-gold-500 mx-auto mb-6" />
          <h2 className="text-3xl md:text-5xl font-bold text-cream-100 mb-6 tracking-tight">Fine Dining. Unforgettable Moments.</h2>
          <p className="text-cream-200 text-lg mb-10 font-light">
            From our coffee lounge to fine dining and room service, every meal is part of the experience.
          </p>
          <a href="#reservation" className="btn-gold inline-flex items-center gap-2 px-8 py-4 rounded-md font-semibold">
            Reserve Your Stay <ArrowRight className="w-5 h-5" />
          </a>
        </Reveal>
      </section>

      {/* ============================ SIGNATURE FACILITIES ============================ */}
      <section className="py-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <Reveal>
            <SectionHeading
              eyebrow="Experience"
              title="Signature Facilities"
              text="Experience our premium facilities designed to make your stay exceptional."
            />
          </Reveal>
          {facilitiesLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-10 h-10 border-4 border-gold-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : facilities.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {facilities.map((facility, i) => (
                <Reveal key={facility.id} delay={(i % 3) * 120}>
                  <Card className="bg-charcoal-900 border-charcoal-800 overflow-hidden hover:border-gold-500/50 hover:-translate-y-1 transition-all duration-500 rounded-2xl h-full">
                    <FacilityImageCarousel facility={facility} />
                    <CardContent className="p-6">
                      <h3 className="text-xl font-semibold text-cream-100 mb-2">{facility.name}</h3>
                      <p className="text-cream-400 text-sm line-clamp-3">{facility.description}</p>
                    </CardContent>
                  </Card>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <span className="text-5xl mb-4 block text-gold-500">&#10024;</span>
              <p className="text-cream-400 text-lg">No facilities available at the moment</p>
            </div>
          )}
        </div>
      </section>

      {/* ============================ AMENITIES ============================ */}
      <section className="py-24 bg-cream-100">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <Reveal>
            <SectionHeading
              light
              eyebrow="Amenities"
              title="World-Class Amenities"
              text="We provide everything you need for a comfortable and memorable stay."
            />
          </Reveal>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {worldClassFacilities.map((item, index) => {
              const Icon = item.icon;
              return (
                <Reveal key={index} delay={(index % 4) * 80}>
                  <div className="bg-white rounded-xl p-7 text-center hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 border border-cream-200 hover:border-gold-500/40 group h-full">
                    <div className="flex justify-center mb-4">
                      <div className="p-4 bg-gold-500/10 rounded-full group-hover:bg-gold-500 transition-colors duration-300">
                        <Icon className="w-7 h-7 text-gold-500 group-hover:text-white transition-colors duration-300" />
                      </div>
                    </div>
                    <h3 className="text-charcoal-900 font-semibold">{item.name}</h3>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================ GALLERY ============================ */}
      <section className="py-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <Reveal>
            <SectionHeading eyebrow="Gallery" title="A Glimpse of De Crab" text="Take a look at the spaces and moments that await you." />
          </Reveal>
          <div className="grid grid-cols-2 md:grid-cols-4 auto-rows-[180px] md:auto-rows-[230px] gap-4">
            {IMAGES.gallery.map((src, i) => {
              const spans = [
                "col-span-2 row-span-2",
                "",
                "",
                "",
                "",
                "col-span-2",
              ];
              return (
                <Reveal key={i} delay={i * 80} className={`${spans[i]} h-full`}>
                  <div className="relative w-full h-full overflow-hidden rounded-xl group">
                    <img
                      src={src}
                      onError={onImgError}
                      alt={`De Crab Hotel & Suites gallery ${i + 1}`}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-charcoal-950/0 group-hover:bg-charcoal-950/30 transition-colors duration-500" />
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================ LOCATION ============================ */}
      <section className="py-24 bg-charcoal-900">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <Reveal>
            <SectionHeading eyebrow="Find Us" title="Our Location" />
          </Reveal>
          <Reveal>
            <div className="grid lg:grid-cols-3 gap-0 rounded-2xl overflow-hidden ring-1 ring-charcoal-800 shadow-2xl">
              <div className="bg-charcoal-950 p-8 md:p-10 flex flex-col justify-center">
                <div className="p-3 rounded-lg bg-gold-500/10 w-fit mb-6">
                  <MapPin className="w-7 h-7 text-gold-500" />
                </div>
                <h3 className="text-2xl font-semibold text-cream-100 mb-3">De Crab Hotel & Suites</h3>
                <p className="text-cream-400 leading-relaxed mb-8">No 2 Dan Amadi Street, Stream View, Atali Town, Ohio Akpor LGA, Rivers State</p>
                <a
                  href="https://www.google.com/maps?q=No+2+Dan+Amadi+Street,+Stream+View,+Atali+Town,+Ohio+Akpor+LGA,+Rivers+State"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md font-semibold"
                >
                  Get Directions <ArrowRight className="w-4 h-4" />
                </a>
              </div>
              <div className="lg:col-span-2">
                <iframe
                  src="https://www.google.com/maps?q=No+2+Dan+Amadi+Street,+Stream+View,+Atali+Town,+Ohio+Akpor+LGA,+Rivers+State&output=embed"
                  width="100%"
                  height="450"
                  style={{ border: 0, display: "block" }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="De Crab Hotel & Suites Location"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============================ RESERVATION ============================ */}
      <section id="reservation" className="py-24 bg-charcoal-950 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <Reveal>
            <SectionHeading eyebrow="Book Now" title="Make a Reservation" text="Book your stay at De Crab Hotel & Suites today." />
          </Reveal>

          <Reveal>
            <div className="grid lg:grid-cols-5 rounded-2xl overflow-hidden ring-1 ring-charcoal-800 shadow-2xl bg-charcoal-900">
              {/* Side image panel */}
              <div className="hidden lg:block lg:col-span-2 relative">
                <img src={IMAGES.reservation} onError={onImgError} alt="Luxury hotel bedroom" className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950 via-charcoal-950/50 to-charcoal-950/20" />
                <div className="relative z-10 h-full flex flex-col justify-end p-10">
                  <BedDouble className="w-9 h-9 text-gold-500 mb-4" />
                  <h3 className="text-2xl font-bold text-cream-100 mb-2">Your comfort starts here</h3>
                  <p className="text-cream-300 mb-6 text-sm leading-relaxed">
                    Choose online payment or bank transfer, whichever suits you best.
                  </p>
                  <div className="flex items-center gap-3 text-cream-200 text-sm">
                    <Phone className="w-4 h-4 text-gold-500" /> Our team is ready to assist you
                  </div>
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleReservationSubmit} className="lg:col-span-3 p-6 md:p-10">
                {/* Payment Method */}
                <div className="mb-6">
                  <label className="block text-cream-200 mb-3 font-medium">Payment Method</label>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("online")}
                      className={`flex-1 py-3 rounded-lg border-2 font-medium transition-all ${
                        paymentMethod === "online"
                          ? "border-gold-500 bg-gold-500/10 text-gold-400"
                          : "border-charcoal-700 text-cream-400 hover:border-gold-500/50"
                      }`}
                    >
                      Pay Online
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("transfer")}
                      className={`flex-1 py-3 rounded-lg border-2 font-medium transition-all ${
                        paymentMethod === "transfer"
                          ? "border-gold-500 bg-gold-500/10 text-gold-400"
                          : "border-charcoal-700 text-cream-400 hover:border-gold-500/50"
                      }`}
                    >
                      Bank Transfer
                    </button>
                  </div>
                </div>

                {/* Room Type */}
                <div className="mb-6">
                  <label className="block text-cream-200 mb-2 font-medium">Room Type</label>
                  <Select value={reservationForm.roomType} onValueChange={(value) => setReservationForm({ ...reservationForm, roomType: value })}>
                    <SelectTrigger className={fieldClass}>
                      <SelectValue placeholder="Select room type" />
                    </SelectTrigger>
                    <SelectContent className="bg-charcoal-900 border-charcoal-700">
                      {rooms.map((room) => (
                        <SelectItem key={room.id} value={room.id}>
                          {room.name} - &#8358;{room.price.toLocaleString()}/night
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block text-cream-200 mb-2 font-medium">Check-in Date</label>
                    <Input
                      type="date"
                      min={today}
                      value={reservationForm.checkIn}
                      onChange={(e) => setReservationForm({ ...reservationForm, checkIn: e.target.value })}
                      className={fieldClass}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-cream-200 mb-2 font-medium">Check-out Date</label>
                    <Input
                      type="date"
                      min={reservationForm.checkIn || today}
                      value={reservationForm.checkOut}
                      onChange={(e) => setReservationForm({ ...reservationForm, checkOut: e.target.value })}
                      className={fieldClass}
                      required
                    />
                  </div>
                </div>

                {/* Guests */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block text-cream-200 mb-2 font-medium">Adults</label>
                    <Select value={reservationForm.adults} onValueChange={(value) => setReservationForm({ ...reservationForm, adults: value })}>
                      <SelectTrigger className={fieldClass}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-charcoal-900 border-charcoal-700">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <SelectItem key={n} value={String(n)}>
                            {n}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-cream-200 mb-2 font-medium">Children</label>
                    <Select value={reservationForm.children} onValueChange={(value) => setReservationForm({ ...reservationForm, children: value })}>
                      <SelectTrigger className={fieldClass}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-charcoal-900 border-charcoal-700">
                        {[0, 1, 2, 3, 4].map((n) => (
                          <SelectItem key={n} value={String(n)}>
                            {n}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Personal Info */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div>
                    <label className="block text-cream-200 mb-2 font-medium">Full Name</label>
                    <Input
                      type="text"
                      placeholder="John Doe"
                      value={reservationForm.name}
                      onChange={(e) => setReservationForm({ ...reservationForm, name: e.target.value })}
                      className={fieldClass}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-cream-200 mb-2 font-medium">Email</label>
                    <Input
                      type="email"
                      placeholder="john@example.com"
                      value={reservationForm.email}
                      onChange={(e) => setReservationForm({ ...reservationForm, email: e.target.value })}
                      className={fieldClass}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-cream-200 mb-2 font-medium">Phone</label>
                    <Input
                      type="tel"
                      placeholder="+234 000 000 0000"
                      value={reservationForm.phone}
                      onChange={(e) => setReservationForm({ ...reservationForm, phone: e.target.value })}
                      className={fieldClass}
                      required
                    />
                  </div>
                </div>

                <Button type="submit" disabled={submitting} className="w-full btn-gold py-4 h-14 text-lg font-semibold">
                  {submitting ? "Submitting..." : "Submit Reservation"}
                </Button>
              </form>
            </div>
          </Reveal>
        </div>
      </section>

      <TransferConfirmationModal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        reservationData={buildReservationData()}
      />

      <Footer />
    </main>
  );
}
