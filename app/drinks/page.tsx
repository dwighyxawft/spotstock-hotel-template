"use client";

import React, { useState, useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { siteImages } from "@/lib/site-images";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Loader as Loader2 } from "lucide-react";

interface Drink {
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

export default function DrinksPage() {
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/drinks").then((r) => r.json()).catch(() => ({})),
      fetch("/api/drink-categories").then((r) => r.json()).catch(() => ({})),
    ])
      .then(([drinksData, catData]) => {
        if (drinksData.drinks) setDrinks(drinksData.drinks);
        if (catData.categories) setCategories(catData.categories);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const availableDrinks = drinks.filter((d) => d.availability === "available");

  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />

      {/* Hero Section */}
      <section className="relative h-[60vh] flex items-center justify-center pt-28">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${siteImages.bar})` }} />
        <div className="absolute inset-0 bg-charcoal-950/70" />
        <div className="relative z-10 text-center px-4">
          <div className="gold-divider mb-6" />
          <h1 className="text-5xl md:text-7xl font-bold text-cream-100 mb-4">Our Drinks</h1>
          <p className="text-xl md:text-2xl text-cream-300 max-w-2xl mx-auto">Premium beverages crafted for your enjoyment</p>
        </div>
      </section>

      {/* Drinks with Category Tabs */}
      <section className="py-24 bg-charcoal-950">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          {loading ? (
            <div className="flex justify-center items-center py-20">
              <Loader2 className="w-8 h-8 text-gold-500 animate-spin" />
            </div>
          ) : availableDrinks.length > 0 ? (
            <Tabs defaultValue="all" className="w-full">
              <div className="flex justify-center mb-8 overflow-x-auto">
                <TabsList className="bg-charcoal-900 border border-charcoal-800 flex-wrap">
                  <TabsTrigger value="all" className="data-[state=active]:bg-gold-500 data-[state=active]:text-charcoal-950 text-cream-300">
                    All
                  </TabsTrigger>
                  {categories.map((cat) => (
                    <TabsTrigger key={cat.id} value={cat.id} className="data-[state=active]:bg-gold-500 data-[state=active]:text-charcoal-950 text-cream-300">
                      {cat.name}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>

              <TabsContent value="all">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {availableDrinks.map((drink) => (
                    <DrinkCard key={drink.id} drink={drink} />
                  ))}
                </div>
              </TabsContent>

              {categories.map((cat) => {
                const items = availableDrinks.filter((d) => d.categoryId === cat.id);
                return (
                  <TabsContent key={cat.id} value={cat.id}>
                    {items.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {items.map((drink) => (
                          <DrinkCard key={drink.id} drink={drink} />
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-20">
                        <p className="text-cream-400 text-lg">No drinks in this category yet</p>
                      </div>
                    )}
                  </TabsContent>
                );
              })}
            </Tabs>
          ) : (
            <div className="text-center py-20">
              <span className="text-5xl mb-4 block text-gold-500">&#127864;</span>
              <p className="text-cream-400 text-lg">No drinks available at the moment</p>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
}

function DrinkCard({ drink }: { drink: Drink }) {
  return (
    <Card className="bg-charcoal-900 border-charcoal-800 overflow-hidden hover:border-gold-500/40 transition-all duration-300">
      <div className="aspect-[4/3] overflow-hidden relative">
        {drink.imageUrl ? (
          <img src={drink.imageUrl} alt={drink.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-charcoal-800 to-charcoal-950 flex items-center justify-center">
            <span className="text-5xl">&#127864;</span>
          </div>
        )}
        {drink.categoryName && (
          <span className="absolute top-2 left-2 text-xs px-2 py-1 rounded-full bg-gold-500/90 text-charcoal-950 font-medium">
            {drink.categoryName}
          </span>
        )}
      </div>
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-xl font-semibold text-cream-100">{drink.name}</h3>
          <span className="text-gold-400 font-bold text-lg whitespace-nowrap ml-3">&#8358;{drink.price.toLocaleString()}</span>
        </div>
        <p className="text-cream-400 text-sm leading-relaxed">{drink.description}</p>
      </CardContent>
    </Card>
  );
}
