"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const navItems = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
  { name: "Rooms", href: "/rooms" },
  { name: "Experience", href: "/experience" },
  { name: "Gallery", href: "/gallery" },
  { name: "Menu", href: "/menu" },
  { name: "Drinks", href: "/drinks" },
  { name: "Orders", href: "/open-kitchen/orders" },
  { name: "Contact", href: "/contact" },
];

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToReservation = () => {
    const element = document.getElementById("reservation");
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    } else {
      window.location.href = "/#reservation";
    }
    setIsMenuOpen(false);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? "bg-charcoal-950/98 shadow-2xl border-b border-gold-500/20"
          : "bg-charcoal-950/85 backdrop-blur-md border-b border-white/5"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 py-2 group">
            <div className="h-12 w-20 rounded-md overflow-hidden ring-1 ring-gold-500/40 group-hover:ring-gold-500/70 transition-all flex items-center justify-center bg-charcoal-900 px-1">
              <img src="/image.png" alt="DE CRAB HOTEL & SUITES" className="h-full w-full object-contain" />
            </div>
            <div className="hidden sm:block">
              <p className="font-bold text-base text-gold-gradient leading-tight tracking-wide">DE CRAB</p>
              <p className="text-xs text-cream-300 tracking-[0.2em] font-medium">HOTEL & SUITES</p>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center space-x-1">
            {navItems.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="px-4 py-2 text-cream-200 hover:text-gold-400 font-medium text-sm transition-colors duration-200 relative group"
              >
                {item.name}
                <span className="absolute bottom-0 left-4 right-4 h-px bg-gold-500 scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
              </Link>
            ))}
          </nav>

          {/* CTA */}
          <div className="hidden lg:block">
            <button
              onClick={scrollToReservation}
              className="btn-gold px-6 py-2.5 rounded-md text-sm font-semibold tracking-wide"
            >
              Book Now
            </button>
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="lg:hidden text-cream-200 hover:text-gold-400 transition-colors p-2"
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile menu */}
        {isMenuOpen && (
          <div className="lg:hidden bg-charcoal-900 border-t border-charcoal-800 shadow-2xl">
            <div className="px-4 pt-4 pb-6 space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setIsMenuOpen(false)}
                  className="block px-4 py-3 rounded-md text-cream-200 hover:text-gold-400 hover:bg-charcoal-800 transition-colors text-sm font-medium"
                >
                  {item.name}
                </Link>
              ))}
              <button
                onClick={scrollToReservation}
                className="w-full mt-4 btn-gold px-6 py-3 rounded-md text-sm font-semibold"
              >
                Book Now
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
