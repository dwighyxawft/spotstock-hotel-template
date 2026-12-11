"use client";

import React, { useState, useEffect, useRef } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Loader as Loader2,
  Search,
  X,
  ArrowRight,
  ChefHat,
  Flame,
  Utensils,
  Wine,
} from "lucide-react";

/* ----------------------------- Types ----------------------------- */

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;
  availability: string;
}

interface Category {
  id: string;
  name: string;
}

/* ----------------------------- Drinks detection ----------------------------- */

// Any category whose name contains one of these words is shown under the "Drinks" tab.
// Add more words here if your drinks categories are named differently.
const DRINK_KEYWORDS = [
  "drink",
  "beverage",
  "wine",
  "cocktail",
  "mocktail",
  "juice",
  "beer",
  "soda",
  "smoothie",
  "liquor",
  "spirit",
  "champagne",
  "whisky",
  "whiskey",
  "water",
  "coffee",
  "tea",
  "malt",
  "bar",
];

const isDrinkCategoryName = (name?: string | null) => {
  if (!name) return false;
  const n = name.toLowerCase();
  return DRINK_KEYWORDS.some((k) => n.includes(k));
};

/* ----------------------------- Images ----------------------------- */

const img = (id: string, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

const IMAGES = {
  hero: img("photo-1517248135467-4c7edcad34c4", 2000),
  kitchen: img("photo-1556910103-1c02745aae4d", 1400),
  kitchenSmall: img("photo-1414235077428-338989a2e8c0", 800),
};

/* ----------------------------- Lazy image ----------------------------- */

/**
 * Lazy-loaded image with a shimmer placeholder and fade-in.
 * `contain` shows the WHOLE image (no cropping) on a soft blurred backdrop
 * made from the same picture, so there are never ugly empty bars.
 */
function LazyImage({
  src,
  alt,
  className = "",
  contain = false,
  onFail,
}: {
  src: string;
  alt: string;
  className?: string;
  contain?: boolean;
  onFail?: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // Handles images that were already cached before React attached onLoad
  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth > 0) setLoaded(true);
  }, [src]);

  return (
    <div className="absolute inset-0 overflow-hidden bg-charcoal-950">
      {!loaded && <div className="absolute inset-0 bg-charcoal-800 animate-pulse" />}

      {contain && (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 w-full h-full object-cover blur-2xl scale-125 transition-opacity duration-700 ${
            loaded ? "opacity-40" : "opacity-0"
          }`}
        />
      )}

      <img
        ref={ref}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={onFail}
        className={`relative w-full h-full transition-all duration-700 ${
          contain ? "object-contain" : "object-cover"
        } ${loaded ? "opacity-100" : "opacity-0"} ${className}`}
      />
    </div>
  );
}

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
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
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

/* ----------------------------- Data ----------------------------- */

const highlights = [
  { icon: ChefHat, label: "Chef-Crafted", text: "Prepared with care" },
  { icon: Flame, label: "Cooked Fresh", text: "Made to order" },
  { icon: Utensils, label: "Rich Variety", text: "Something for every taste" },
];

const kitchenSteps = [
  { n: "01", label: "Choose your swallow" },
  { n: "02", label: "Pick your soup" },
  { n: "03", label: "Add your protein" },
  { n: "04", label: "Select your seasoning" },
];

const triggerClass =
  "data-[state=active]:bg-gold-500 data-[state=active]:text-charcoal-950 text-cream-300 whitespace-nowrap px-5 py-2.5 rounded-md";

const mainTriggerClass =
  "data-[state=active]:bg-gold-500 data-[state=active]:text-charcoal-950 text-cream-200 whitespace-nowrap px-8 py-3 rounded-lg text-base font-semibold inline-flex items-center gap-2";

/* ----------------------------- Category browser ----------------------------- */

/**
 * Shows an "All" tab plus one tab per category for the given items,
 * with search filtering applied. Used for both the Menu and Drinks tabs.
 */
function CategoryBrowser({
  items,
  categories,
  query,
  emptyText,
}: {
  items: MenuItem[];
  categories: Category[];
  query: string;
  emptyText: string;
}) {
  const uncategorized = items.filter((item) => !item.categoryId);

  const q = query.trim().toLowerCase();
  const matches = (item: MenuItem) =>
    !q ||
    item.name.toLowerCase().includes(q) ||
    (item.description || "").toLowerCase().includes(q);

  const renderGrid = (list: MenuItem[], empty: string) => {
    const filtered = list.filter(matches);
    if (filtered.length === 0) {
      return (
        <div className="text-center py-20">
          <Search className="w-10 h-10 text-gold-500/60 mx-auto mb-4" />
          <p className="text-cream-400 text-lg">{q ? `No results match "${query}"` : empty}</p>
        </div>
      );
    }
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filtered.map((item, i) => (
          <Reveal key={item.id} delay={(i % 3) * 100}>
            <MenuCard item={item} />
          </Reveal>
        ))}
      </div>
    );
  };

  if (items.length === 0) {
    return (
      <div className="text-center py-20">
        <span className="text-5xl mb-4 block text-gold-500">&#127869;</span>
        <p className="text-cream-400 text-lg">{emptyText}</p>
      </div>
    );
  }

  // Only show categories that actually have items in this section
  const visibleCategories = categories.filter((cat) =>
    items.some((item) => item.categoryId === cat.id)
  );
  const showTabs = visibleCategories.length > 0;

  return (
    <Tabs defaultValue="all" className="w-full">
      {showTabs && (
        <div className="flex justify-center mb-10">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide max-w-full">
            <TabsList className="bg-charcoal-900 border border-charcoal-800 inline-flex h-auto p-1.5 gap-1 rounded-xl">
              <TabsTrigger value="all" className={triggerClass}>
                All
              </TabsTrigger>
              {visibleCategories.map((cat) => (
                <TabsTrigger key={cat.id} value={cat.id} className={triggerClass}>
                  {cat.name}
                </TabsTrigger>
              ))}
              {uncategorized.length > 0 && (
                <TabsTrigger value="uncategorized" className={triggerClass}>
                  Other
                </TabsTrigger>
              )}
            </TabsList>
          </div>
        </div>
      )}

      <TabsContent value="all">{renderGrid(items, emptyText)}</TabsContent>

      {visibleCategories.map((cat) => (
        <TabsContent key={cat.id} value={cat.id}>
          {renderGrid(
            items.filter((item) => item.categoryId === cat.id),
            "No items in this category yet"
          )}
        </TabsContent>
      ))}

      {uncategorized.length > 0 && showTabs && (
        <TabsContent value="uncategorized">{renderGrid(uncategorized, "No items here yet")}</TabsContent>
      )}
    </Tabs>
  );
}

/* ----------------------------- Page ----------------------------- */

export default function MenuPage() {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/menu").then((r) => r.json()),
      fetch("/api/menu-categories").then((r) => r.json()),
    ])
      .then(([menuData, catData]) => {
        if (menuData.menuItems) setMenuItems(menuData.menuItems);
        if (catData.categories) setCategories(catData.categories);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const availableItems = menuItems.filter((item) => item.availability === "available");

  // Split categories into food vs drinks
  const drinkCategories = categories.filter((c) => isDrinkCategoryName(c.name));
  const foodCategories = categories.filter((c) => !isDrinkCategoryName(c.name));
  const drinkCategoryIds = new Set(drinkCategories.map((c) => c.id));

  // Split items: drinks = in a drink category; everything else (incl. uncategorized) = food
  const drinkItems = availableItems.filter(
    (item) =>
      (item.categoryId && drinkCategoryIds.has(item.categoryId)) ||
      (!item.categoryId && isDrinkCategoryName(item.categoryName))
  );
  const foodItems = availableItems.filter((item) => !drinkItems.includes(item));

  return (
    <main className="bg-charcoal-950 min-h-screen overflow-x-hidden">
      <Header />

      {/* ============================ HERO ============================ */}
      <section className="relative h-[70vh] min-h-[480px] flex items-center justify-center pt-28 overflow-hidden">
        <img
          src={IMAGES.hero}
          alt="De Crab restaurant"
          loading="eager"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal-950/80 via-charcoal-950/55 to-charcoal-950" />
        <div className="relative z-10 text-center px-4">
          <span className="inline-flex items-center gap-2 text-gold-400 text-xs md:text-sm tracking-[0.35em] uppercase font-semibold mb-6">
            <span className="w-8 h-px bg-gold-500" />
            Restaurant
            <span className="w-8 h-px bg-gold-500" />
          </span>
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-cream-100 mb-5 tracking-tight">Our Menu</h1>
          <p className="text-lg md:text-2xl text-cream-200 max-w-2xl mx-auto font-light">
            Savor culinary excellence at our restaurant
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-10">
            <a href="#menu" className="btn-gold px-8 py-3.5 rounded-md font-semibold inline-flex items-center justify-center gap-2">
              Browse the Menu <ArrowRight className="w-5 h-5" />
            </a>
            <a
              href="/open-kitchen"
              className="px-8 py-3.5 rounded-md font-semibold text-cream-100 border border-cream-200/40 hover:border-gold-500 hover:text-gold-400 backdrop-blur-sm transition-all inline-flex items-center justify-center"
            >
              Open Kitchen
            </a>
          </div>
        </div>
      </section>

      {/* ============================ HIGHLIGHTS ============================ */}
      <section className="pb-4 bg-charcoal-950">
        <div className="max-w-5xl mx-auto px-4 md:px-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {highlights.map((h, i) => {
            const Icon = h.icon;
            return (
              <Reveal key={h.label} delay={i * 100}>
                <div className="flex items-center gap-4 p-5 rounded-xl bg-charcoal-900/60 ring-1 ring-charcoal-800 hover:ring-gold-500/40 transition-all h-full">
                  <div className="p-3 rounded-lg bg-gold-500/10 shrink-0">
                    <Icon className="w-6 h-6 text-gold-500" />
                  </div>
                  <div>
                    <p className="text-cream-100 font-semibold">{h.label}</p>
                    <p className="text-cream-500 text-sm">{h.text}</p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ============================ MENU / DRINKS ============================ */}
      <section id="menu" className="py-24 bg-charcoal-950 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <Reveal>
            <div className="text-center mb-12 max-w-2xl mx-auto">
              <span className="inline-flex items-center gap-2 text-gold-500 text-xs md:text-sm tracking-[0.3em] uppercase font-semibold mb-4">
                <span className="w-8 h-px bg-gold-500" />
                Taste
                <span className="w-8 h-px bg-gold-500" />
              </span>
              <h2 className="text-3xl md:text-5xl font-bold text-cream-100 tracking-tight">Explore Our Dishes</h2>
            </div>
          </Reveal>

          {loading ? (
            <div className="flex justify-center items-center py-20">
              <Loader2 className="w-8 h-8 text-gold-500 animate-spin" />
            </div>
          ) : availableItems.length > 0 ? (
            <Tabs defaultValue="food" className="w-full">
              {/* Main tabs: Menu / Drinks */}
              <div className="flex justify-center mb-8">
                <TabsList className="bg-charcoal-900 border border-charcoal-800 inline-flex h-auto p-1.5 gap-2 rounded-xl">
                  <TabsTrigger value="food" className={mainTriggerClass}>
                    <Utensils className="w-4 h-4" />
                    Menu
                  </TabsTrigger>
                  <TabsTrigger value="drinks" className={mainTriggerClass}>
                    <Wine className="w-4 h-4" />
                    Drinks
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Search (shared across both tabs) */}
              <div className="max-w-md mx-auto mb-6 relative">
                <Search className="w-5 h-5 text-cream-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search the menu..."
                  className="w-full h-12 pl-12 pr-11 rounded-full bg-charcoal-900 border border-charcoal-700 text-cream-100 placeholder:text-cream-500 focus:outline-none focus:border-gold-500 transition-colors"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-cream-400 hover:text-gold-400"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>

              <TabsContent value="food">
                <CategoryBrowser
                  items={foodItems}
                  categories={foodCategories}
                  query={query}
                  emptyText="No menu items available at the moment"
                />
              </TabsContent>

              <TabsContent value="drinks">
                <CategoryBrowser
                  items={drinkItems}
                  categories={drinkCategories}
                  query={query}
                  emptyText="No drinks available at the moment"
                />
              </TabsContent>
            </Tabs>
          ) : (
            <div className="text-center py-20">
              <span className="text-5xl mb-4 block text-gold-500">&#127869;</span>
              <p className="text-cream-400 text-lg">No menu items available at the moment</p>
            </div>
          )}
        </div>
      </section>

      {/* ============================ OPEN KITCHEN ============================ */}
      <section className="py-24 bg-gradient-to-b from-charcoal-950 to-charcoal-900 border-t border-gold-500/10">
        <div className="max-w-7xl mx-auto px-4 md:px-8 grid lg:grid-cols-2 gap-16 items-center">
          <Reveal>
            <div className="relative pb-10 pr-6 md:pr-10">
              <div className="relative aspect-[4/5] rounded-2xl overflow-hidden shadow-2xl ring-1 ring-gold-500/20">
                <LazyImage src={IMAGES.kitchen} alt="Open Kitchen" />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/50 to-transparent pointer-events-none" />
              </div>
              <div className="absolute bottom-0 right-0 w-1/2 aspect-square rounded-2xl overflow-hidden ring-8 ring-charcoal-950 shadow-2xl">
                <LazyImage src={IMAGES.kitchenSmall} alt="Fresh meal" />
              </div>
              <div className="absolute -top-5 -left-5 w-24 h-24 border-2 border-gold-500/40 rounded-2xl -z-10" />
            </div>
          </Reveal>

          <Reveal delay={150}>
            <span className="inline-flex items-center gap-2 text-gold-500 text-sm tracking-[0.3em] uppercase font-semibold mb-4">
              <span className="w-8 h-px bg-gold-500" /> Build Your Own
            </span>
            <h2 className="text-3xl md:text-5xl font-bold text-cream-100 mb-6 tracking-tight">Our Open Kitchen</h2>
            <p className="text-cream-300 text-lg leading-relaxed mb-8">
              Build your perfect meal from scratch. Choose your swallow, soup, protein, and seasoning — our chefs will cook it fresh just for you. Pickup only, non-refundable.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
              {kitchenSteps.map((s) => (
                <div key={s.n} className="flex items-center gap-4 p-4 rounded-xl bg-charcoal-900/70 ring-1 ring-charcoal-800">
                  <span className="text-gold-500 font-bold text-xl tabular-nums">{s.n}</span>
                  <span className="text-cream-200 text-sm md:text-base">{s.label}</span>
                </div>
              ))}
            </div>

            <a href="/open-kitchen" className="btn-gold px-8 py-4 rounded-md font-semibold inline-flex items-center gap-2">
              Explore Our Open Kitchen <ArrowRight className="w-5 h-5" />
            </a>
          </Reveal>
        </div>
      </section>

      <Footer />
    </main>
  );
}

/* ----------------------------- Menu card ----------------------------- */

function MenuCard({ item }: { item: MenuItem }) {
  const [failed, setFailed] = useState(false);
  const hasImage = !!item.imageUrl && !failed;

  return (
    <Card className="bg-charcoal-900 border-charcoal-800 overflow-hidden hover:border-gold-500/50 hover:-translate-y-1 hover:shadow-2xl hover:shadow-gold-500/5 transition-all duration-500 rounded-2xl h-full group">
      <div className="aspect-[4/3] relative overflow-hidden">
        {hasImage ? (
          <LazyImage
            src={item.imageUrl as string}
            alt={item.name}
            contain
            className="group-hover:scale-[1.03]"
            onFail={() => setFailed(true)}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-charcoal-800 to-charcoal-950 flex items-center justify-center">
            <span className="text-5xl">&#127869;</span>
          </div>
        )}
        {item.categoryName && (
          <span className="absolute top-3 left-3 z-10 text-xs px-3 py-1 rounded-full bg-gold-500/90 text-charcoal-950 font-medium backdrop-blur-sm">
            {item.categoryName}
          </span>
        )}
      </div>
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-3 gap-3">
          <h3 className="text-xl font-semibold text-cream-100">{item.name}</h3>
          <span className="text-gold-400 font-bold text-lg whitespace-nowrap">&#8358;{item.price.toLocaleString()}</span>
        </div>
        <div className="h-px w-10 bg-gold-500/60 mb-3" />
        <p className="text-cream-400 text-sm leading-relaxed">{item.description}</p>
      </CardContent>
    </Card>
  );
}
