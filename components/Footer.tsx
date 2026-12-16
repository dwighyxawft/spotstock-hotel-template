import Link from "next/link";
import { MapPin, Phone, Mail, Instagram, Facebook, Twitter } from "lucide-react";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-charcoal-950 text-cream-200 border-t border-charcoal-800">
      {/* Top bar */}
      <div className="bg-gradient-to-r from-charcoal-900 via-charcoal-800 to-charcoal-900 py-10">
        <div className="max-w-7xl mx-auto px-4 md:px-8 text-center">
          <div className="flex justify-center mb-3">
            <img src="/image.png" alt="De Crab Hotel & Suites" className="h-20 w-32 object-contain rounded-md ring-1 ring-gold-500/40 bg-charcoal-900 p-1" />
          </div>
          <p className="text-xl font-bold text-cream-100 tracking-widest">De Crab Hotel & Suites</p>
          <div className="gold-divider mt-3" />
          <p className="text-cream-400 text-sm mt-3 tracking-wider">Where Luxury Meets Comfort</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto py-12 px-4 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-10">
          {/* Brand */}
          <div>
            <h3 className="font-bold text-base text-cream-100 mb-4 tracking-wide">About Us</h3>
            <p className="text-cream-400 text-sm mb-5 leading-relaxed">
              De Crab Hotel & Suites offers world-class accommodation with exceptional service in the Stream View area of Rivers State, Nigeria.
            </p>
            <div className="flex gap-3">
              <a href="#" aria-label="Instagram" className="w-9 h-9 rounded-lg bg-charcoal-800 hover:bg-gold-500/20 border border-charcoal-700 hover:border-gold-500/40 flex items-center justify-center text-cream-400 hover:text-gold-400 transition-all">
                <Instagram size={16} />
              </a>
              <a href="#" aria-label="Facebook" className="w-9 h-9 rounded-lg bg-charcoal-800 hover:bg-gold-500/20 border border-charcoal-700 hover:border-gold-500/40 flex items-center justify-center text-cream-400 hover:text-gold-400 transition-all">
                <Facebook size={16} />
              </a>
              <a href="#" aria-label="Twitter" className="w-9 h-9 rounded-lg bg-charcoal-800 hover:bg-gold-500/20 border border-charcoal-700 hover:border-gold-500/40 flex items-center justify-center text-cream-400 hover:text-gold-400 transition-all">
                <Twitter size={16} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold text-cream-100 mb-4 tracking-wide text-sm uppercase">Explore</h4>
            <ul className="space-y-2">
              {[
                { name: "Rooms & Suites", href: "/rooms" },
                { name: "Gallery", href: "/gallery" },
                { name: "About", href: "/about" },
                { name: "Experience", href: "/experience" },
                { name: "Facilities", href: "/facilities" },
                { name: "Services", href: "/services" },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-cream-400 hover:text-gold-400 transition-colors text-sm flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-gold-500/60" />
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Dining */}
          <div>
            <h4 className="font-semibold text-cream-100 mb-4 tracking-wide text-sm uppercase">Dining & Services</h4>
            <ul className="space-y-2">
              {[
                { name: "Menu", href: "/menu" },
                { name: "Drinks", href: "/drinks" },
                { name: "Contact", href: "/contact" },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-cream-400 hover:text-gold-400 transition-colors text-sm flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-gold-500/60" />
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-semibold text-cream-100 mb-4 tracking-wide text-sm uppercase">Contact</h4>
            <ul className="space-y-4">
              <li className="flex gap-3 items-start text-sm text-cream-400">
                <MapPin size={15} className="mt-0.5 flex-shrink-0 text-gold-500" />
                <span>No 2 Dan Amadi Street, Stream View, Atali Town, Ohio Akpor LGA, Rivers State</span>
              </li>
              <li className="flex gap-3 items-center text-sm text-cream-400">
                <Phone size={15} className="flex-shrink-0 text-gold-500" />
                <a href="tel:07078000030" className="hover:text-gold-400 transition-colors">07078000030</a>
              </li>
              <li className="flex gap-3 items-center text-sm text-cream-400">
                <Mail size={15} className="flex-shrink-0 text-gold-500" />
                <a href="mailto:decrab.empire@gmail.com" className="hover:text-gold-400 transition-colors">decrab.empire@gmail.com</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-charcoal-800 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-cream-500 text-sm">
            &copy; {currentYear} De Crab Hotel & Suites. All rights reserved.
          </p>
          <p className="text-cream-600 text-xs">Luxury Hospitality in Rivers State, Nigeria</p>
        </div>
      </div>
    </footer>
  );
}
