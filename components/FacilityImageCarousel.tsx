"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";

interface Facility {
  id: string;
  name?: string;
  title?: string;
  description?: string;
  image?: string[];
  images?: string[];
}

const getFacilityImages = (facility: Facility): string[] =>
  facility.images || facility.image || [];

export default function FacilityImageCarousel({
  facility,
  showLink = false,
}: {
  facility: Facility;
  showLink?: boolean;
}) {
  const images = getFacilityImages(facility);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Auto-rotate images
  useEffect(() => {
    if (images.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    }, 5000);
    return () => clearInterval(interval);
  }, [images.length]);

  if (images.length === 0) {
    return (
      <div className="h-64 bg-charcoal-900 flex items-center justify-center">
        <span className="text-4xl text-gold-500">&#127968;</span>
      </div>
    );
  }

  if (images.length === 1) {
    return (
      <div className="h-64 overflow-hidden relative">
        <img
          src={images[0]}
          alt={facility.title || facility.name}
          className="w-full h-full object-cover"
        />
        {showLink && (
          <Link
            href={`/facilities/${facility.id}`}
            className="absolute inset-0 bg-charcoal-950/60 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center"
          >
            <span className="btn-gold px-4 py-2 rounded-md text-sm font-semibold">View Details</span>
          </Link>
        )}
      </div>
    );
  }

  const goToPrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="relative h-64 overflow-hidden group">
      {images.map((img, idx) => (
        <div
          key={idx}
          className={`absolute inset-0 transition-opacity duration-700 ${idx === currentIndex ? "opacity-100" : "opacity-0"}`}
        >
          <img
            src={img}
            alt={`${facility.title || facility.name} - Image ${idx + 1}`}
            className="w-full h-full object-cover"
          />
        </div>
      ))}

      {/* Prev Button */}
      <button
        onClick={goToPrev}
        className="absolute left-2 top-1/2 -translate-y-1/2 bg-charcoal-950/80 hover:bg-gold-500 text-cream-100 p-2 rounded-full opacity-0 group-hover:opacity-100 transition-all ring-1 ring-charcoal-700 hover:ring-gold-500"
        aria-label="Previous image"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      {/* Next Button */}
      <button
        onClick={goToNext}
        className="absolute right-2 top-1/2 -translate-y-1/2 bg-charcoal-950/80 hover:bg-gold-500 text-cream-100 p-2 rounded-full opacity-0 group-hover:opacity-100 transition-all ring-1 ring-charcoal-700 hover:ring-gold-500"
        aria-label="Next image"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* Dot Indicators */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
        {images.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentIndex(index)}
            className={`w-2 h-2 rounded-full transition-all ${
              index === currentIndex
                ? "bg-gold-500 scale-125"
                : "bg-cream-300/50 hover:bg-cream-300/80"
            }`}
            aria-label={`Go to image ${index + 1}`}
          />
        ))}
      </div>

      {/* View Details Link */}
      {showLink && (
        <Link
          href={`/facilities/${facility.id}`}
          className="absolute bottom-12 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <span className="btn-gold px-4 py-2 rounded-md text-sm font-semibold">View Details</span>
        </Link>
      )}
    </div>
  );
}
