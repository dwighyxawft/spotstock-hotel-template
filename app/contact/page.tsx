"use client";

import React, { useState, useEffect, useRef } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { siteImages } from "@/lib/site-images";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MapPin, Phone, Mail, Send, ArrowRight, MessageSquare } from "lucide-react";
import { toast } from "sonner";

/* ----------------------------- Images ----------------------------- */

const img = (id: string, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

const IMAGES = {
  hero: siteImages.lobby,
  fallback: siteImages.roomModern,
};

const onImgError = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const el = e.currentTarget;
  if (el.dataset.fallback) return;
  el.dataset.fallback = "1";
  el.src = IMAGES.fallback;
};

/* ----------------------------- Contact details ----------------------------- */

const ADDRESS = "No 2 Dan Amadi Street, Stream View, Atali Town, Ohio Akpor LGA, Rivers State";
const PHONE = "07078000030";
const EMAIL = "decrab.empire@gmail.com";
const MAP_QUERY = encodeURIComponent(`${ADDRESS}`);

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
      { threshold: 0.1 }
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

/* ----------------------------- Page ----------------------------- */

export default function ContactPage() {
  const [formData, setFormData] = useState({ firstName: "", lastName: "", email: "", subject: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.subject) {
      toast.error("Please choose a subject.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          subject: formData.subject,
          message: formData.message,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send message");
      toast.success("Message sent! We will get back to you shortly.");
      setFormData({ firstName: "", lastName: "", email: "", subject: "", message: "" });
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass = "bg-charcoal-950 border-charcoal-700 text-cream-100 h-12";

  const contactCards = [
    {
      icon: MapPin,
      title: "Our Address",
      content: <p className="text-cream-400 leading-relaxed">{ADDRESS}</p>,
      action: (
        <a
          href={`https://www.google.com/maps?q=${MAP_QUERY}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-gold-400 hover:text-gold-300 text-sm font-medium mt-4 transition-colors"
        >
          Get Directions <ArrowRight className="w-4 h-4" />
        </a>
      ),
    },
    {
      icon: Phone,
      title: "Phone",
      content: (
        <a href={`tel:${PHONE}`} className="text-cream-400 hover:text-gold-400 transition-colors">
          {PHONE}
        </a>
      ),
      action: (
        <a
          href={`tel:${PHONE}`}
          className="inline-flex items-center gap-1.5 text-gold-400 hover:text-gold-300 text-sm font-medium mt-4 transition-colors"
        >
          Call Now <ArrowRight className="w-4 h-4" />
        </a>
      ),
    },
    {
      icon: Mail,
      title: "Email",
      content: (
        <a href={`mailto:${EMAIL}`} className="text-cream-400 hover:text-gold-400 transition-colors break-all">
          {EMAIL}
        </a>
      ),
      action: (
        <a
          href={`mailto:${EMAIL}`}
          className="inline-flex items-center gap-1.5 text-gold-400 hover:text-gold-300 text-sm font-medium mt-4 transition-colors"
        >
          Send an Email <ArrowRight className="w-4 h-4" />
        </a>
      ),
    },
  ];

  return (
    <main className="bg-charcoal-950 min-h-screen overflow-x-hidden">
      <Header />

      {/* ============================ HERO ============================ */}
      <section className="relative h-[60vh] min-h-[440px] flex items-center justify-center pt-28 pb-16 overflow-hidden">
        <img
          src={IMAGES.hero}
          onError={onImgError}
          alt="De Crab Hotel & Suites lobby"
          loading="eager"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal-950/80 via-charcoal-950/55 to-charcoal-950" />
        <div className="relative z-10 text-center px-4">
          <span className="inline-flex items-center gap-2 text-gold-400 text-xs md:text-sm tracking-[0.35em] uppercase font-semibold mb-6">
            <span className="w-8 h-px bg-gold-500" />
            Reach Out
            <span className="w-8 h-px bg-gold-500" />
          </span>
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-cream-100 mb-5 tracking-tight">Contact Us</h1>
          <p className="text-lg md:text-2xl text-cream-200 max-w-2xl mx-auto font-light">We would love to hear from you</p>
        </div>
      </section>

      {/* ============================ QUICK CONTACT CARDS ============================ */}
      <section className="relative z-20 -mt-12 md:-mt-16 px-4 md:px-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          {contactCards.map((c, i) => {
            const Icon = c.icon;
            return (
              <Reveal key={c.title} delay={i * 120}>
                <div className="h-full bg-charcoal-900 rounded-2xl p-7 ring-1 ring-charcoal-800 hover:ring-gold-500/50 hover:-translate-y-1 hover:shadow-2xl hover:shadow-gold-500/5 transition-all duration-500">
                  <div className="p-3 bg-gold-500/10 rounded-lg w-fit mb-5">
                    <Icon className="w-6 h-6 text-gold-500" />
                  </div>
                  <h3 className="text-cream-100 font-semibold text-lg mb-2">{c.title}</h3>
                  {c.content}
                  <div>{c.action}</div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ============================ FORM + INTRO ============================ */}
      <section className="py-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-1 lg:grid-cols-5 gap-12 lg:gap-16 items-start">
          {/* Intro */}
          <Reveal className="lg:col-span-2">
            <span className="inline-flex items-center gap-2 text-gold-500 text-sm tracking-[0.3em] uppercase font-semibold mb-4">
              <span className="w-8 h-px bg-gold-500" /> Get In Touch
            </span>
            <h2 className="text-3xl md:text-5xl font-bold text-cream-100 mb-6 tracking-tight">Get In Touch</h2>
            <p className="text-cream-400 mb-8 leading-relaxed text-lg">
              Whether you have a question about our facilities, need help with a reservation, or simply want to share feedback, our team is here to help.
            </p>

            <div className="space-y-4">
              {[
                { icon: MessageSquare, text: "Questions about our facilities" },
                { icon: MapPin, text: "Help with a reservation" },
                { icon: Send, text: "Feedback and complaints" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.text} className="flex items-center gap-3 text-cream-200">
                    <div className="p-2 rounded-lg bg-gold-500/10 shrink-0">
                      <Icon className="w-4 h-4 text-gold-500" />
                    </div>
                    <span>{item.text}</span>
                  </div>
                );
              })}
            </div>
          </Reveal>

          {/* Form */}
          <Reveal className="lg:col-span-3" delay={150}>
            <div className="bg-charcoal-900 rounded-2xl ring-1 ring-charcoal-800 shadow-2xl p-6 md:p-10">
              <h2 className="text-2xl md:text-3xl font-bold text-cream-100 mb-8">Send Us a Message</h2>
              <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <label htmlFor="firstName" className="block text-cream-200 mb-2 font-medium">First Name</label>
                    <Input id="firstName" type="text" name="firstName" value={formData.firstName} onChange={handleChange} required placeholder="First name" className={fieldClass} />
                  </div>
                  <div>
                    <label htmlFor="lastName" className="block text-cream-200 mb-2 font-medium">Last Name</label>
                    <Input id="lastName" type="text" name="lastName" value={formData.lastName} onChange={handleChange} required placeholder="Last name" className={fieldClass} />
                  </div>
                </div>

                <div className="mb-6">
                  <label htmlFor="email" className="block text-cream-200 mb-2 font-medium">Email</label>
                  <Input id="email" type="email" name="email" value={formData.email} onChange={handleChange} required placeholder="your@email.com" className={fieldClass} />
                </div>

                <div className="mb-6">
                  <label className="block text-cream-200 mb-2 font-medium">Subject</label>
                  <Select value={formData.subject} onValueChange={(value) => setFormData({ ...formData, subject: value })}>
                    <SelectTrigger className={fieldClass}>
                      <SelectValue placeholder="How can we help?" />
                    </SelectTrigger>
                    <SelectContent className="bg-charcoal-900 border-charcoal-700">
                      <SelectItem value="complaint">Complaint</SelectItem>
                      <SelectItem value="general_enquiry">General Enquiry</SelectItem>
                      <SelectItem value="others">Others</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="mb-8">
                  <label htmlFor="message" className="block text-cream-200 mb-2 font-medium">Message</label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    rows={6}
                    placeholder="Tell us more..."
                    className="w-full px-4 py-3 bg-charcoal-950 border border-charcoal-700 rounded-md text-cream-100 focus:outline-none focus:ring-2 focus:ring-gold-500/50 placeholder:text-cream-500 resize-y"
                  />
                </div>

                <Button type="submit" disabled={submitting} className="w-full btn-gold py-4 h-14 text-lg font-semibold inline-flex items-center justify-center gap-2">
                  {submitting ? "Sending..." : (<>Send Message <Send className="w-5 h-5" /></>)}
                </Button>
              </form>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============================ MAP ============================ */}
      <section className="pb-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <Reveal>
            <div className="rounded-2xl overflow-hidden ring-1 ring-charcoal-800 shadow-2xl">
              <iframe
                src={`https://www.google.com/maps?q=${MAP_QUERY}&output=embed`}
                width="100%"
                height="420"
                style={{ border: 0, display: "block" }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="De Crab Hotel & Suites Location"
              />
            </div>
          </Reveal>
        </div>
      </section>

      <Footer />
    </main>
  );
}
