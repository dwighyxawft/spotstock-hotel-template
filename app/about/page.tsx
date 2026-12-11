"use client";

import React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { siteImages } from "@/lib/site-images";
import { Users, Award, Heart, Globe } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const values = [
  {
    icon: Heart,
    title: "Exceptional Service",
    description:
      "We go above and beyond to ensure every guest feels valued, cared for, and at home from the moment they arrive.",
  },
  {
    icon: Award,
    title: "Luxury Standards",
    description:
      "We maintain the highest standards of luxury in every detail, from our furnishings to our personalized services.",
  },
  {
    icon: Users,
    title: "Guest Experience",
    description:
      "Every interaction is crafted to create memorable moments that exceed expectations and inspire loyalty.",
  },
  {
    icon: Globe,
    title: "Sustainable Luxury",
    description:
      "We embrace eco-conscious practices while delivering uncompromising luxury for the responsible modern traveler.",
  },
];

export default function AboutPage() {
  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />

      {/* Hero Section */}
      <section className="relative h-[80vh] flex items-center justify-center pt-20">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${siteImages.grandLobby})` }} />
        <div className="absolute inset-0 bg-charcoal-950/70" />
        <div className="relative z-10 text-center px-4">
          <div className="gold-divider mb-6" />
          <h1 className="text-5xl md:text-7xl font-bold text-cream-100 mb-4 tracking-tight">
            Our Story
          </h1>
          <p className="text-xl md:text-2xl text-cream-300 max-w-2xl mx-auto">
            A legacy of luxury, comfort, and exceptional hospitality in the
            Stream View, Atali Town, Rivers State
          </p>
        </div>
      </section>

      {/* A New Standard of Living */}
      <section className="py-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8 grid md:grid-cols-2 gap-16 items-center">
          <div>
            <div className="gold-divider mb-6" />
            <h2 className="text-3xl md:text-4xl font-bold text-cream-100 mb-6">
              A New Standard of Living
            </h2>
            <p className="text-cream-400 mb-4 leading-relaxed">
              De Crab Hotel & Suites was born from a vision to redefine
              hospitality in Rivers State. We set out to create a space where luxury
              meets comfort, where every guest is treated not as a visitor, but
              as family.
            </p>
            <p className="text-cream-400 mb-6 leading-relaxed">
              Our rooms are meticulously designed with premium furnishings,
              state-of-the-art amenities, and thoughtful touches that make every
              stay exceptional. From our world-class dining to our personalized
              concierge services, we are committed to delivering an experience
              that exceeds expectations.
            </p>
            <p className="text-cream-400 leading-relaxed">
              Located at No 2 Dan Amadi Street, Stream View, Atali Town, Ohio Akpor LGA, Rivers State,
              De Crab Hotel & Suites sits at the crossroads of convenience and serenity,
              offering easy access to the city while providing a peaceful
              retreat for our guests.
            </p>
          </div>
          <div className="relative">
            <div className="aspect-[4/3] rounded-xl overflow-hidden">
              <img
                src={siteImages.roomAlt}
                alt="De Crab Hotel & Suites Living"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-gold-500/20 rounded-xl -z-10 ring-1 ring-gold-500/30" />
            <div className="absolute -top-6 -left-6 w-20 h-20 bg-charcoal-800 rounded-xl -z-10" />
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-24 bg-charcoal-900">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="text-center mb-14">
            <div className="gold-divider mb-6" />
            <h2 className="text-3xl md:text-4xl font-bold text-cream-100 mb-4">
              Our Values
            </h2>
            <p className="text-cream-400 max-w-2xl mx-auto">
              The principles that guide everything we do at De Crab Hotel & Suites.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value, index) => {
              const Icon = value.icon;
              return (
                <Card
                  key={index}
                  className="bg-charcoal-950 border-charcoal-800 hover:border-gold-500/40 transition-all duration-300"
                >
                  <CardContent className="p-6 text-center">
                    <div className="flex justify-center mb-4">
                      <div className="p-3 bg-gold-500/10 rounded-lg">
                        <Icon className="w-8 h-8 text-gold-500" />
                      </div>
                    </div>
                    <h3 className="text-xl font-semibold text-cream-100 mb-3">
                      {value.title}
                    </h3>
                    <p className="text-cream-400 text-sm leading-relaxed">
                      {value.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Awards Section */}
      <section className="py-24 bg-charcoal-950">
        <div className="max-w-5xl mx-auto px-4 md:px-8">
          <div className="text-center mb-14">
            <div className="gold-divider mb-6" />
            <h2 className="text-3xl md:text-4xl font-bold text-cream-100 mb-4">
              Awards & Recognition
            </h2>
            <p className="text-cream-400 max-w-2xl mx-auto">
              Our commitment to excellence has been recognized by the
              industry&apos;s most prestigious organizations.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center bg-charcoal-900 rounded-xl p-8 border border-charcoal-800 hover:border-gold-500/30 transition-all">
              <p className="text-5xl font-bold text-gold-400 mb-2">50+</p>
              <p className="text-cream-200 text-lg font-medium">Awards Won</p>
              <p className="text-cream-500 text-sm mt-2">
                Recognized for excellence in hospitality
              </p>
            </div>
            <div className="text-center bg-charcoal-900 rounded-xl p-8 border border-charcoal-800 hover:border-gold-500/30 transition-all">
              <p className="text-5xl font-bold text-gold-400 mb-2">99%</p>
              <p className="text-cream-200 text-lg font-medium">
                Guest Satisfaction
              </p>
              <p className="text-cream-500 text-sm mt-2">
                Our guests consistently rate us excellent
              </p>
            </div>
            <div className="text-center bg-charcoal-900 rounded-xl p-8 border border-charcoal-800 hover:border-gold-500/30 transition-all">
              <p className="text-5xl font-bold text-gold-400 mb-2">5&#9733;</p>
              <p className="text-cream-200 text-lg font-medium">
                Star Rating
              </p>
              <p className="text-cream-500 text-sm mt-2">
                Premium luxury accommodation standard
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-charcoal-900">
        <div className="max-w-4xl mx-auto px-4 md:px-8 text-center">
          <div className="gold-divider mb-6" />
          <h2 className="text-3xl md:text-4xl font-bold text-cream-100 mb-6">
            Experience Our Story
          </h2>
          <p className="text-cream-400 text-lg mb-8 max-w-2xl mx-auto">
            Come and discover why De Crab Hotel & Suites is the preferred choice
            for discerning travelers. Book your stay today and create your own
            story with us.
          </p>
          <a
            href="/rooms"
            className="btn-gold inline-flex items-center gap-2 px-8 py-4 rounded-md font-semibold text-lg transition-all"
          >
            Book Your Stay
          </a>
        </div>
      </section>

      <Footer />
    </main>
  );
}
