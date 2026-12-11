"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { siteImages } from "@/lib/site-images";
import { X, ChevronLeft, ChevronRight, ZoomIn, ArrowRight } from "lucide-react";

/* ----------------------------- Types ----------------------------- */

interface GalleryImage {
  id: string;
  title: string;
  imageUrl: string;
  category?: string;
}

/* ----------------------------- Images ----------------------------- */

const img = (id: string, w = 1400) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

const HERO_IMAGE = siteImages.exterior;

const featuredGallery: GalleryImage[] = [
  { id: "g1", title: "Hotel Exterior", imageUrl: siteImages.exterior, category: "Hotel" },
  { id: "g2", title: "Luxury Lobby", imageUrl: siteImages.lobby, category: "Interior" },
  { id: "g3", title: "Grand Foyer", imageUrl: siteImages.grandLobby, category: "Interior" },
  { id: "g4", title: "Signature Suite", imageUrl: siteImages.room, category: "Rooms" },
  { id: "g5", title: "Elegant Bedroom", imageUrl: siteImages.roomAlt, category: "Rooms" },
  { id: "g6", title: "Modern Suite", imageUrl: siteImages.roomModern, category: "Rooms" },
  { id: "g7", title: "Fine Dining", imageUrl: siteImages.dining, category: "Dining" },
  { id: "g8", title: "Dinner Service", imageUrl: siteImages.diningTable, category: "Dining" },
  { id: "g9", title: "Indoor Pool", imageUrl: siteImages.pool, category: "Amenities" },
  { id: "g10", title: "Poolside Escape", imageUrl: siteImages.poolOutdoor, category: "Amenities" },
  { id: "g11", title: "Hotel Bar", imageUrl: siteImages.bar, category: "Dining" },
  { id: "g12", title: "Evening Drinks", imageUrl: siteImages.barDetails, category: "Dining" },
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
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
      } ${className}`}
    >
      {children}
    </div>
  );
}

/* ----------------------------- Lazy image ----------------------------- */

function LazyImage({
  src,
  alt,
  className = "",
  onFail,
}: {
  src: string;
  alt: string;
  className?: string;
  onFail?: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // Handles images already cached before React attached onLoad
  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth > 0) setLoaded(true);
  }, [src]);

  return (
    <>
      {!loaded && <div className="absolute inset-0 bg-charcoal-800 animate-pulse" />}
      <img
        ref={ref}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={onFail}
        className={`w-full h-full object-cover transition-all duration-700 ${
          loaded ? "opacity-100" : "opacity-0"
        } ${className}`}
      />
    </>
  );
}

/* ----------------------------- Page ----------------------------- */

export default function GalleryPage() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [failedIds, setFailedIds] = useState<Set<string>>(new Set());
  const [lightbox, setLightbox] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/rooms")
      .then((r) => r.json())
      .then((data) => {
        const gallery: GalleryImage[] = [...featuredGallery];
        if (data.rooms) {
          for (const room of data.rooms) {
            const imgs: string[] = room.images || [];
            imgs.forEach((url: string, idx: number) => {
              gallery.push({ id: `${room.id}-${idx}`, title: room.name || room.title || "Room", imageUrl: url, category: "Room" });
            });
          }
        }
        setImages(gallery);
        setLoading(false);
      })
      .catch(() => {
        setImages(featuredGallery);
        setLoading(false);
      });
  }, []);

  // Hide any image that fails to load so there are never broken tiles
  const markFailed = useCallback((id: string) => {
    setFailedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const visibleImages = images.filter((i) => !failedIds.has(i.id));
  const categories = ["All", ...Array.from(new Set(visibleImages.map((i) => i.category).filter(Boolean) as string[]))];
  const filtered = activeCategory === "All" ? visibleImages : visibleImages.filter((i) => i.category === activeCategory);

  const countFor = (cat: string) =>
    cat === "All" ? visibleImages.length : visibleImages.filter((i) => i.category === cat).length;

  /* ----- Lightbox ----- */

  const closeLightbox = useCallback(() => setLightbox(null), []);
  const showNext = useCallback(() => {
    setLightbox((i) => (i === null || filtered.length === 0 ? i : (i + 1) % filtered.length));
  }, [filtered.length]);
  const showPrev = useCallback(() => {
    setLightbox((i) => (i === null || filtered.length === 0 ? i : (i - 1 + filtered.length) % filtered.length));
  }, [filtered.length]);

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") showNext();
      if (e.key === "ArrowLeft") showPrev();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightbox, closeLightbox, showNext, showPrev]);

  // Close the lightbox if the filtered list changes underneath it
  useEffect(() => {
    setLightbox(null);
  }, [activeCategory]);

  const current = lightbox !== null ? filtered[lightbox] : null;

  return (
    <main className="bg-charcoal-950 min-h-screen overflow-x-hidden">
      <Header />

      {/* ============================ HERO ============================ */}
      <section className="relative h-[60vh] min-h-[440px] flex items-center justify-center pt-28 overflow-hidden">
        <img
          src={HERO_IMAGE}
          alt="De Crab Hotel & Suites"
          loading="eager"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal-950/80 via-charcoal-950/55 to-charcoal-950" />
        <div className="relative z-10 text-center px-4">
          <span className="inline-flex items-center gap-2 text-gold-400 text-xs md:text-sm tracking-[0.35em] uppercase font-semibold mb-6">
            <span className="w-8 h-px bg-gold-500" />
            Photo Gallery
            <span className="w-8 h-px bg-gold-500" />
          </span>
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-cream-100 mb-5 tracking-tight">Gallery</h1>
          <p className="text-lg md:text-2xl text-cream-200 max-w-2xl mx-auto font-light">
            Explore the beauty of De Crab Hotel & Suites
          </p>
        </div>
      </section>

      {/* ============================ GALLERY ============================ */}
      <section className="py-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          {/* Category filter */}
          {!loading && categories.length > 2 && (
            <Reveal>
              <div className="flex justify-center mb-12">
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide max-w-full">
                  <div className="inline-flex gap-1 bg-charcoal-900 border border-charcoal-800 p-1.5 rounded-xl">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        className={`whitespace-nowrap px-5 py-2.5 rounded-md text-sm font-medium transition-all inline-flex items-center gap-2 ${
                          activeCategory === cat
                            ? "bg-gold-500 text-charcoal-950"
                            : "text-cream-300 hover:text-gold-400"
                        }`}
                      >
                        {cat}
                        <span
                          className={`text-xs px-1.5 py-0.5 rounded-full ${
                            activeCategory === cat ? "bg-charcoal-950/20" : "bg-charcoal-800 text-cream-500"
                          }`}
                        >
                          {countFor(cat)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="aspect-[4/3] bg-charcoal-900 rounded-2xl skeleton animate-pulse" />
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((image, i) => (
                <Reveal key={image.id} delay={(i % 3) * 100}>
                  <button
                    type="button"
                    onClick={() => setLightbox(i)}
                    aria-label={`Open ${image.title}`}
                    className="relative block w-full aspect-[4/3] rounded-2xl overflow-hidden group cursor-pointer ring-1 ring-charcoal-800 hover:ring-gold-500/50 hover:shadow-2xl hover:shadow-gold-500/5 transition-all duration-500 bg-charcoal-900 text-left"
                  >
                    <LazyImage
                      src={image.imageUrl}
                      alt={image.title}
                      className="group-hover:scale-110"
                      onFail={() => markFailed(image.id)}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/80 via-charcoal-950/0 to-transparent opacity-60 group-hover:opacity-100 transition-opacity duration-500" />
                    <div className="absolute top-4 right-4 p-2.5 rounded-full bg-charcoal-950/70 backdrop-blur-sm text-gold-400 opacity-0 group-hover:opacity-100 scale-75 group-hover:scale-100 transition-all duration-300">
                      <ZoomIn className="w-5 h-5" />
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-5 transform translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                      <p className="text-cream-100 font-semibold text-lg">{image.title}</p>
                      {image.category && <p className="text-gold-400 text-sm">{image.category}</p>}
                    </div>
                  </button>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <span className="text-5xl mb-4 block text-gold-500">&#128444;</span>
              <p className="text-cream-400 text-lg">No images in gallery yet</p>
            </div>
          )}
        </div>
      </section>

      {/* ============================ CTA ============================ */}
      <section className="py-24 bg-charcoal-900 border-t border-gold-500/10">
        <Reveal className="max-w-3xl mx-auto px-4 text-center">
          <span className="inline-flex items-center gap-2 text-gold-500 text-xs md:text-sm tracking-[0.3em] uppercase font-semibold mb-4">
            <span className="w-8 h-px bg-gold-500" />
            Your Stay Awaits
            <span className="w-8 h-px bg-gold-500" />
          </span>
          <h2 className="text-3xl md:text-5xl font-bold text-cream-100 mb-6 tracking-tight">Ready to experience De Crab?</h2>
          <p className="text-cream-400 text-lg mb-10">Pictures only tell part of the story. Come and enjoy it for yourself.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="/rooms" className="btn-gold px-8 py-4 rounded-md font-semibold inline-flex items-center justify-center gap-2">
              Explore Our Rooms <ArrowRight className="w-5 h-5" />
            </a>
            <a
              href="/#reservation"
              className="px-8 py-4 rounded-md font-semibold text-cream-100 border border-cream-200/40 hover:border-gold-500 hover:text-gold-400 transition-all inline-flex items-center justify-center"
            >
              Book Your Stay
            </a>
          </div>
        </Reveal>
      </section>

      {/* ============================ LIGHTBOX ============================ */}
      {current && (
        <div
          className="fixed inset-0 z-[100] bg-charcoal-950/95 backdrop-blur-md flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={current.title}
          onClick={closeLightbox}
        >
          <button
            aria-label="Close"
            onClick={closeLightbox}
            className="absolute top-5 right-5 p-3 rounded-full bg-charcoal-900 hover:bg-gold-500 text-cream-100 hover:text-charcoal-950 transition-all ring-1 ring-charcoal-700 z-10"
          >
            <X className="w-6 h-6" />
          </button>

          {filtered.length > 1 && (
            <>
              <button
                aria-label="Previous image"
                onClick={(e) => {
                  e.stopPropagation();
                  showPrev();
                }}
                className="absolute left-3 md:left-8 top-1/2 -translate-y-1/2 p-3 rounded-full bg-charcoal-900/90 hover:bg-gold-500 text-cream-100 hover:text-charcoal-950 transition-all ring-1 ring-charcoal-700 z-10"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                aria-label="Next image"
                onClick={(e) => {
                  e.stopPropagation();
                  showNext();
                }}
                className="absolute right-3 md:right-8 top-1/2 -translate-y-1/2 p-3 rounded-full bg-charcoal-900/90 hover:bg-gold-500 text-cream-100 hover:text-charcoal-950 transition-all ring-1 ring-charcoal-700 z-10"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <figure className="max-w-6xl w-full px-4 md:px-24" onClick={(e) => e.stopPropagation()}>
            <img
              key={current.id}
              src={current.imageUrl}
              alt={current.title}
              decoding="async"
              className="w-full max-h-[75vh] object-contain rounded-xl shadow-2xl mx-auto"
            />
            <figcaption className="flex items-center justify-between mt-5 text-cream-100">
              <div>
                <p className="font-semibold text-lg">{current.title}</p>
                {current.category && <p className="text-gold-400 text-sm">{current.category}</p>}
              </div>
              <span className="text-cream-500 text-sm tabular-nums">
                {lightbox! + 1} / {filtered.length}
              </span>
            </figcaption>
          </figure>
        </div>
      )}

      <Footer />
    </main>
  );
}
