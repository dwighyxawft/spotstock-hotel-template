"use client";

import React, { useState, useEffect, useMemo } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { siteImages } from "@/lib/site-images";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader as Loader2, Check, ChevronRight, ChevronLeft, UtensilsCrossed, Soup as SoupIcon, Drumstick, FlaskConical, ShoppingBag, CircleAlert as AlertCircle, X, Info } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

interface Eatable {
  id: string;
  name: string;
  measuredIn: string;
  pricePerMeasurement: string;
  image?: string | null;
  availability: string;
}
interface Soup {
  id: string;
  name: string;
  image?: string | null;
  price?: string | null;
  availability: string;
}
interface Additive {
  id: string;
  name: string;
  image?: string | null;
  price: string;
  availability: string;
}
interface Ingredient {
  id: string;
  title: string;
}

type Phase = "eatable" | "soup" | "additive" | "ingredient" | "checkout";

const SOUP_EXTRA_FIRST = 500;
const SOUP_EXTRA_ADDITIONAL = 300;

export default function OpenKitchenPage() {
  const [eatables, setEatables] = useState<Eatable[]>([]);
  const [soups, setSoups] = useState<Soup[]>([]);
  const [additives, setAdditives] = useState<Additive[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [phase, setPhase] = useState<Phase>("eatable");

  const [selectedEatable, setSelectedEatable] = useState<Eatable | null>(null);
  const [eatableQty, setEatableQty] = useState(1);
  const [selectedSoups, setSelectedSoups] = useState<{ soup: Soup; quantity: number }[]>([]);
  const [selectedAdditives, setSelectedAdditives] = useState<{ additive: Additive; quantity: number }[]>([]);
  const [ingredientMode, setIngredientMode] = useState<"default" | "custom">("default");
  const [selectedIngredients, setSelectedIngredients] = useState<{ ingredient: Ingredient; level: "low" | "moderate" | "high" }[]>([]);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"online" | "transfer">("online");
  const [submitting, setSubmitting] = useState(false);

  // Transfer modal
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferAcctName, setTransferAcctName] = useState("");
  const [transferAcctNumber, setTransferAcctNumber] = useState("");
  const [transferBankName, setTransferBankName] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/custom-eatables").then((r) => r.json()),
      fetch("/api/soups").then((r) => r.json()),
      fetch("/api/additives").then((r) => r.json()),
      fetch("/api/custom-ingredients").then((r) => r.json()),
    ])
      .then(([eData, sData, aData, iData]) => {
        if (eData.eatables) setEatables(eData.eatables.filter((e: Eatable) => e.availability === "available"));
        if (sData.soups) setSoups(sData.soups.filter((s: Soup) => s.availability === "available"));
        if (aData.additives) setAdditives(aData.additives.filter((a: Additive) => a.availability === "available"));
        if (iData.ingredients) setIngredients(iData.ingredients);
      })
      .catch(() => toast.error("Failed to load menu items"))
      .finally(() => setLoading(false));
  }, []);

  // Complex soup pricing: free soups incur extra charges when multiple counts/types selected
  const soupExtraCharge = useMemo(() => {
    const freeSoups = selectedSoups.filter((s) => !s.soup.price || Number(s.soup.price) === 0);
    if (freeSoups.length === 0) return 0;

    // Count total free soup portions (each soup type with qty > 1 adds portions)
    let extraCharge = 0;
    freeSoups.forEach((s) => {
      if (s.quantity > 1) {
        // First extra portion incurs SOUP_EXTRA_FIRST, subsequent ones SOUP_EXTRA_ADDITIONAL
        const extraPortions = s.quantity - 1;
        extraCharge += SOUP_EXTRA_FIRST + (extraPortions - 1) * SOUP_EXTRA_ADDITIONAL;
      }
    });

    // Multiple different free soup types also incur charges
    if (freeSoups.length >= 2) {
      // First additional soup type: SOUP_EXTRA_FIRST
      extraCharge += SOUP_EXTRA_FIRST;
      // Each additional soup type beyond the second: SOUP_EXTRA_ADDITIONAL
      if (freeSoups.length > 2) {
        extraCharge += (freeSoups.length - 2) * SOUP_EXTRA_ADDITIONAL;
      }
    }

    return extraCharge;
  }, [selectedSoups]);

  const totalAmount = useMemo(() => {
    let total = 0;
    if (selectedEatable) {
      total += Number(selectedEatable.pricePerMeasurement) * eatableQty;
    }
    // Paid soups: just price * quantity
    selectedSoups.forEach((s) => {
      if (s.soup.price && Number(s.soup.price) > 0) {
        total += Number(s.soup.price) * s.quantity;
      }
    });
    // Free soups extra charge
    total += soupExtraCharge;
    selectedAdditives.forEach((a) => { total += Number(a.additive.price) * a.quantity; });
    return total;
  }, [selectedEatable, eatableQty, selectedSoups, selectedAdditives, soupExtraCharge]);

  const phases: Phase[] = ["eatable", "soup", "additive", "ingredient", "checkout"];
  const phaseIndex = phases.indexOf(phase);

  const handleNext = () => {
    if (phase === "eatable" && !selectedEatable) {
      toast.error("Please select an eatable to continue");
      return;
    }
    if (phaseIndex < phases.length - 1) setPhase(phases[phaseIndex + 1]);
  };
  const handleBack = () => {
    if (phaseIndex > 0) setPhase(phases[phaseIndex - 1]);
  };

  const toggleSoup = (soup: Soup) => {
    const existing = selectedSoups.find((s) => s.soup.id === soup.id);
    if (existing) {
      setSelectedSoups(selectedSoups.filter((s) => s.soup.id !== soup.id));
    } else {
      setSelectedSoups([...selectedSoups, { soup, quantity: 1 }]);
    }
  };
  const updateSoupQty = (id: string, qty: number) => {
    setSelectedSoups(selectedSoups.map((s) => (s.soup.id === id ? { ...s, quantity: Math.max(1, qty) } : s)));
  };

  const toggleAdditive = (additive: Additive) => {
    const existing = selectedAdditives.find((a) => a.additive.id === additive.id);
    if (existing) {
      setSelectedAdditives(selectedAdditives.filter((a) => a.additive.id !== additive.id));
    } else {
      setSelectedAdditives([...selectedAdditives, { additive, quantity: 1 }]);
    }
  };
  const updateAdditiveQty = (id: string, qty: number) => {
    setSelectedAdditives(selectedAdditives.map((a) => (a.additive.id === id ? { ...a, quantity: Math.max(1, qty) } : a)));
  };

  const toggleIngredient = (ingredient: Ingredient, level: "low" | "moderate" | "high") => {
    const existing = selectedIngredients.find((i) => i.ingredient.id === ingredient.id);
    if (existing) {
      setSelectedIngredients(selectedIngredients.filter((i) => i.ingredient.id !== ingredient.id));
    } else {
      setSelectedIngredients([...selectedIngredients, { ingredient, level }]);
    }
  };

  const handleSubmit = async () => {
    if (!customerName || !customerEmail || !customerPhone) {
      toast.error("Please fill in all customer details");
      return;
    }

    if (paymentMethod === "transfer") {
      if (!transferAcctName || !transferAcctNumber || !transferBankName) {
        setShowTransferModal(true);
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        customerName,
        customerEmail,
        customerPhone,
        eatableId: selectedEatable ? selectedEatable.id : null,
        eatableQuantity: eatableQty,
        soups: selectedSoups.map((s) => ({ id: s.soup.id, quantity: s.quantity })),
        additives: selectedAdditives.map((a) => ({ id: a.additive.id, quantity: a.quantity })),
        ingredientMode,
        ingredients: ingredientMode === "custom" ? selectedIngredients.map((i) => ({ id: i.ingredient.id, level: i.level })) : [],
        amount: totalAmount,
        paymentMethod: paymentMethod === "online" ? "paystack" : "transfer",
        transferDetails: paymentMethod === "transfer" ? {
          acctName: transferAcctName,
          acctNumber: transferAcctNumber,
          bankName: transferBankName,
        } : undefined,
      };

      const res = await fetch("/api/custom-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create order");

      if (paymentMethod === "online" && data.authUrl) {
        toast.success("Order created! Redirecting to payment gateway...");
        window.location.href = data.authUrl;
      } else if (paymentMethod === "online") {
        throw new Error("Payment gateway URL was not returned. Please check your Paystack configuration or try bank transfer instead.");
      } else {
        window.location.href = `/open-kitchen/${data.order.id}`;
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransferSubmit = () => {
    if (!transferAcctName || !transferAcctNumber || !transferBankName) {
      toast.error("Please fill in all transfer details");
      return;
    }
    setShowTransferModal(false);
    handleSubmit();
  };

  if (loading) {
    return (
      <main className="bg-charcoal-950 min-h-screen">
        <Header />
        <div className="flex justify-center items-center min-h-[60vh] pt-28">
          <Loader2 className="w-10 h-10 text-gold-500 animate-spin" />
        </div>
        <Footer />
      </main>
    );
  }

  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />

      {/* Hero */}
      <section className="relative h-[50vh] flex items-center justify-center pt-28">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${siteImages.dining})` }} />
        <div className="absolute inset-0 bg-charcoal-950/75" />
        <div className="relative z-10 text-center px-4">
          <div className="gold-divider mb-6" />
          <h1 className="text-4xl md:text-6xl font-bold text-cream-100 mb-4">Our Open Kitchen</h1>
          <p className="text-lg md:text-xl text-cream-300 max-w-2xl mx-auto">Build your perfect meal from scratch. Pick your swallow, soup, protein, and seasoning.</p>
        </div>
      </section>

      {/* Marquee */}
      <div className="bg-gold-500/10 border-y border-gold-500/20 py-3 overflow-hidden">
        <div className="marquee-track flex gap-8 whitespace-nowrap">
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className="text-gold-400 text-sm font-semibold tracking-wider flex items-center gap-2">
              <AlertCircle className="w-4 h-4" /> Custom orders are for PICKUP ONLY and are NON-REFUNDABLE
            </span>
          ))}
        </div>
      </div>

      {/* Progress Stepper */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <div className="flex items-center justify-center gap-2 md:gap-4 flex-wrap">
          {([
            { key: "eatable", label: "Eatable", icon: UtensilsCrossed },
            { key: "soup", label: "Soup", icon: SoupIcon },
            { key: "additive", label: "Protein", icon: Drumstick },
            { key: "ingredient", label: "Seasoning", icon: FlaskConical },
            { key: "checkout", label: "Checkout", icon: ShoppingBag },
          ] as const).map((step, idx) => {
            const isActive = phase === step.key;
            const isDone = phaseIndex > idx;
            const Icon = step.icon;
            return (
              <div key={step.key} className="flex items-center">
                <div className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${isActive ? "bg-gold-500 text-charcoal-950" : isDone ? "bg-gold-500/20 text-gold-400" : "bg-charcoal-900 text-cream-500"}`}>
                  {isDone ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  <span className="text-sm font-medium hidden md:inline">{step.label}</span>
                </div>
                {idx < 4 && <ChevronRight className="w-4 h-4 text-cream-500 mx-1 hidden md:block" />}
              </div>
            );
          })}
        </div>
      </div>

      {/* Total Cost Bar - shown during all phases */}
      <div className="sticky top-0 z-30 bg-charcoal-900/95 backdrop-blur-sm border-y border-gold-500/20 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3 text-sm">
            <ShoppingBag className="w-5 h-5 text-gold-500" />
            <span className="text-cream-300">
              {selectedEatable && <span className="mr-2">{selectedEatable.name} x{eatableQty}</span>}
              {selectedSoups.length > 0 && <span className="mr-2">{selectedSoups.length} soup{selectedSoups.length > 1 ? "s" : ""}</span>}
              {selectedAdditives.length > 0 && <span className="mr-2">{selectedAdditives.length} protein{selectedAdditives.length > 1 ? "s" : ""}</span>}
              {!selectedEatable && selectedSoups.length === 0 && selectedAdditives.length === 0 && <span className="text-cream-500">No items selected yet</span>}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-cream-400 text-sm">Total:</span>
            <span className="text-gold-400 font-bold text-lg">&#8358;{totalAmount.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 pb-24">
        {/* Phase 1: Eatable */}
        {phase === "eatable" && (
          <div>
            <h2 className="text-2xl font-bold text-cream-100 mb-2">Choose Your Eatable</h2>
            <p className="text-cream-400 mb-6">Select one swallow or grain. Specify the number of wraps or scoops.</p>
            {eatables.length === 0 ? (
              <p className="text-cream-500 text-center py-20">No eatables available at the moment</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {eatables.map((eatable) => {
                  const isSelected = selectedEatable?.id === eatable.id;
                  return (
                    <Card key={eatable.id} className={`bg-charcoal-900 cursor-pointer transition-all ${isSelected ? "border-gold-500 ring-2 ring-gold-500/40" : "border-charcoal-800 hover:border-gold-500/40"}`}
                      onClick={() => { setSelectedEatable(eatable); setEatableQty(1); }}>
                      <div className="aspect-square overflow-hidden">
                        {eatable.image ? (
                          <img src={eatable.image} alt={eatable.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-charcoal-800 to-charcoal-950 flex items-center justify-center">
                            <UtensilsCrossed className="w-12 h-12 text-gold-500/50" />
                          </div>
                        )}
                      </div>
                      <CardContent className="p-4">
                        <h3 className="text-cream-100 font-semibold">{eatable.name}</h3>
                        <p className="text-cream-400 text-sm">Measured in: {eatable.measuredIn}</p>
                        <p className="text-gold-400 font-bold mt-1">&#8358;{Number(eatable.pricePerMeasurement).toLocaleString()} <span className="text-xs text-cream-500 font-normal">per {eatable.measuredIn}</span></p>
                        {isSelected && (
                          <div className="mt-3 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            <Button size="sm" variant="outline" className="bg-charcoal-950 border-charcoal-700 text-cream-100" onClick={() => setEatableQty(Math.max(1, eatableQty - 1))}>-</Button>
                            <span className="text-cream-100 font-semibold w-8 text-center">{eatableQty}</span>
                            <Button size="sm" variant="outline" className="bg-charcoal-950 border-charcoal-700 text-cream-100" onClick={() => setEatableQty(eatableQty + 1)}>+</Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Phase 2: Soup */}
        {phase === "soup" && (
          <div>
            <h2 className="text-2xl font-bold text-cream-100 mb-2">Choose Your Soup</h2>
            <p className="text-cream-400 mb-4">You can choose multiple soups. Each soup will be dished separately.</p>

            {/* Soup notice marquee */}
            <div className="bg-blue-500/10 border-y border-blue-500/20 py-2 mb-6 overflow-hidden">
              <div className="marquee-track flex gap-8 whitespace-nowrap">
                {Array.from({ length: 4 }).map((_, i) => (
                  <span key={i} className="text-blue-300 text-sm font-medium flex items-center gap-2">
                    <Info className="w-4 h-4" /> Multiple soups are dished separately. Free soups ordered in multiple portions or types incur extra charges: first extra &#8358;500, each additional &#8358;300.
                  </span>
                ))}
              </div>
            </div>

            {soups.length === 0 ? (
              <p className="text-cream-500 text-center py-20">No soups available at the moment</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {soups.map((soup) => {
                  const selected = selectedSoups.find((s) => s.soup.id === soup.id);
                  return (
                    <Card key={soup.id} className={`bg-charcoal-900 cursor-pointer transition-all ${selected ? "border-gold-500 ring-2 ring-gold-500/40" : "border-charcoal-800 hover:border-gold-500/40"}`}
                      onClick={() => toggleSoup(soup)}>
                      <div className="aspect-square overflow-hidden">
                        {soup.image ? (
                          <img src={soup.image} alt={soup.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-charcoal-800 to-charcoal-950 flex items-center justify-center">
                            <SoupIcon className="w-12 h-12 text-gold-500/50" />
                          </div>
                        )}
                      </div>
                      <CardContent className="p-4">
                        <h3 className="text-cream-100 font-semibold">{soup.name}</h3>
                        {soup.price && Number(soup.price) > 0 ? (
                          <p className="text-gold-400 font-bold mt-1">&#8358;{Number(soup.price).toLocaleString()}</p>
                        ) : (
                          <p className="text-green-400 text-sm mt-1">Free</p>
                        )}
                        {selected && (
                          <div className="mt-3 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            <Button size="sm" variant="outline" className="bg-charcoal-950 border-charcoal-700 text-cream-100" onClick={() => updateSoupQty(soup.id, selected.quantity - 1)}>-</Button>
                            <span className="text-cream-100 font-semibold w-8 text-center">{selected.quantity}</span>
                            <Button size="sm" variant="outline" className="bg-charcoal-950 border-charcoal-700 text-cream-100" onClick={() => updateSoupQty(soup.id, selected.quantity + 1)}>+</Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Soup extra charge info */}
            {soupExtraCharge > 0 && (
              <div className="mt-4 p-4 bg-gold-500/10 border border-gold-500/20 rounded-lg">
                <p className="text-gold-400 text-sm font-medium flex items-center gap-2">
                  <Info className="w-4 h-4" /> Extra charge for free soups: &#8358;{soupExtraCharge.toLocaleString()}
                </p>
                <p className="text-cream-400 text-xs mt-1">First extra portion/type: &#8358;500. Each additional: &#8358;300.</p>
              </div>
            )}
          </div>
        )}

        {/* Phase 3: Additives */}
        {phase === "additive" && (
          <div>
            <h2 className="text-2xl font-bold text-cream-100 mb-2">Choose Your Protein</h2>
            <p className="text-cream-400 mb-6">Select multiple proteins and specify quantity for each.</p>
            {additives.length === 0 ? (
              <p className="text-cream-500 text-center py-20">No proteins available at the moment</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {additives.map((additive) => {
                  const selected = selectedAdditives.find((a) => a.additive.id === additive.id);
                  return (
                    <Card key={additive.id} className={`bg-charcoal-900 cursor-pointer transition-all ${selected ? "border-gold-500 ring-2 ring-gold-500/40" : "border-charcoal-800 hover:border-gold-500/40"}`}
                      onClick={() => toggleAdditive(additive)}>
                      <div className="aspect-square overflow-hidden">
                        {additive.image ? (
                          <img src={additive.image} alt={additive.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-charcoal-800 to-charcoal-950 flex items-center justify-center">
                            <Drumstick className="w-12 h-12 text-gold-500/50" />
                          </div>
                        )}
                      </div>
                      <CardContent className="p-4">
                        <h3 className="text-cream-100 font-semibold">{additive.name}</h3>
                        <p className="text-gold-400 font-bold mt-1">&#8358;{Number(additive.price).toLocaleString()}</p>
                        {selected && (
                          <div className="mt-3 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            <Button size="sm" variant="outline" className="bg-charcoal-950 border-charcoal-700 text-cream-100" onClick={() => updateAdditiveQty(additive.id, selected.quantity - 1)}>-</Button>
                            <span className="text-cream-100 font-semibold w-8 text-center">{selected.quantity}</span>
                            <Button size="sm" variant="outline" className="bg-charcoal-950 border-charcoal-700 text-cream-100" onClick={() => updateAdditiveQty(additive.id, selected.quantity + 1)}>+</Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Phase 4: Ingredients */}
        {phase === "ingredient" && (
          <div>
            <h2 className="text-2xl font-bold text-cream-100 mb-2">Choose Your Seasoning</h2>
            <p className="text-cream-400 mb-6">Let the chef decide, or customize your seasoning preferences.</p>
            <div className="flex gap-3 mb-6">
              <button onClick={() => { setIngredientMode("default"); setSelectedIngredients([]); }}
                className={`px-6 py-3 rounded-lg font-semibold transition-all ${ingredientMode === "default" ? "bg-gold-500 text-charcoal-950" : "bg-charcoal-900 text-cream-300 border border-charcoal-800"}`}>
                Default (Chef's Choice)
              </button>
              <button onClick={() => setIngredientMode("custom")}
                className={`px-6 py-3 rounded-lg font-semibold transition-all ${ingredientMode === "custom" ? "bg-gold-500 text-charcoal-950" : "bg-charcoal-900 text-cream-300 border border-charcoal-800"}`}>
                Customize
              </button>
            </div>
            {ingredientMode === "custom" && (
              <div>
                {ingredients.length === 0 ? (
                  <p className="text-cream-500 text-center py-12">No ingredients available to customize</p>
                ) : (
                  <div className="space-y-3">
                    {ingredients.map((ing) => {
                      const selected = selectedIngredients.find((i) => i.ingredient.id === ing.id);
                      return (
                        <Card key={ing.id} className="bg-charcoal-900 border-charcoal-800">
                          <CardContent className="p-4 flex items-center justify-between flex-wrap gap-3">
                            <span className="text-cream-100 font-medium">{ing.title}</span>
                            <div className="flex gap-2">
                              {(["low", "moderate", "high"] as const).map((level) => (
                                <button key={level}
                                  onClick={() => toggleIngredient(ing, level)}
                                  className={`px-4 py-2 rounded-md text-sm font-medium capitalize transition-all ${selected?.level === level ? "bg-gold-500 text-charcoal-950" : "bg-charcoal-950 text-cream-400 border border-charcoal-700"}`}>
                                  {level}
                                </button>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Phase 5: Checkout */}
        {phase === "checkout" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Order Summary */}
            <Card className="bg-charcoal-900 border-charcoal-800">
              <CardContent className="p-6">
                <h2 className="text-xl font-bold text-cream-100 mb-4">Order Summary</h2>
                <div className="space-y-3 text-sm">
                  {selectedEatable && (
                    <div className="flex justify-between text-cream-300">
                      <span>{selectedEatable.name} x {eatableQty} {selectedEatable.measuredIn}</span>
                      <span className="text-gold-400">&#8358;{(Number(selectedEatable.pricePerMeasurement) * eatableQty).toLocaleString()}</span>
                    </div>
                  )}
                  {selectedSoups.map((s) => (
                    <div key={s.soup.id} className="flex justify-between text-cream-300">
                      <span>{s.soup.name} x {s.quantity}</span>
                      <span className="text-gold-400">{s.soup.price && Number(s.soup.price) > 0 ? `&#8358;${(Number(s.soup.price) * s.quantity).toLocaleString()}` : "Free"}</span>
                    </div>
                  ))}
                  {soupExtraCharge > 0 && (
                    <div className="flex justify-between text-cream-300">
                      <span>Extra charge for free soups</span>
                      <span className="text-gold-400">&#8358;{soupExtraCharge.toLocaleString()}</span>
                    </div>
                  )}
                  {selectedAdditives.map((a) => (
                    <div key={a.additive.id} className="flex justify-between text-cream-300">
                      <span>{a.additive.name} x {a.quantity}</span>
                      <span className="text-gold-400">&#8358;{(Number(a.additive.price) * a.quantity).toLocaleString()}</span>
                    </div>
                  ))}
                  {ingredientMode === "custom" && selectedIngredients.length > 0 && (
                    <div className="text-cream-400 pt-2 border-t border-charcoal-800">
                      <p className="font-medium mb-1">Seasoning:</p>
                      {selectedIngredients.map((i) => (
                        <p key={i.ingredient.id} className="text-sm">{i.ingredient.title}: {i.level}</p>
                      ))}
                    </div>
                  )}
                  {ingredientMode === "default" && (
                    <p className="text-cream-400 pt-2 border-t border-charcoal-800">Seasoning: Chef's choice (default)</p>
                  )}
                  <div className="flex justify-between text-lg font-bold pt-3 border-t border-charcoal-700">
                    <span className="text-cream-100">Total</span>
                    <span className="text-gold-400">&#8358;{totalAmount.toLocaleString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Customer Details */}
            <Card className="bg-charcoal-900 border-charcoal-800">
              <CardContent className="p-6">
                <h2 className="text-xl font-bold text-cream-100 mb-4">Your Details</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-cream-200 mb-1">Full Name</label>
                    <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Your name"
                      className="w-full px-4 py-3 bg-charcoal-950 border border-charcoal-700 text-cream-100 rounded-lg focus:outline-none focus:border-gold-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-cream-200 mb-1">Email</label>
                    <input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="your@email.com"
                      className="w-full px-4 py-3 bg-charcoal-950 border-charcoal-700 text-cream-100 rounded-lg focus:outline-none focus:border-gold-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-cream-200 mb-1">Phone</label>
                    <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="08012345678"
                      className="w-full px-4 py-3 bg-charcoal-950 border border-charcoal-700 text-cream-100 rounded-lg focus:outline-none focus:border-gold-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-cream-200 mb-2">Payment Method</label>
                    <div className="flex gap-3">
                      <button type="button" onClick={() => setPaymentMethod("online")}
                        className={`flex-1 px-4 py-3 rounded-lg font-semibold transition-all ${paymentMethod === "online" ? "bg-gold-500 text-charcoal-950" : "bg-charcoal-950 text-cream-300 border border-charcoal-700"}`}>
                        Pay Online
                      </button>
                      <button type="button" onClick={() => setPaymentMethod("transfer")}
                        className={`flex-1 px-4 py-3 rounded-lg font-semibold transition-all ${paymentMethod === "transfer" ? "bg-gold-500 text-charcoal-950" : "bg-charcoal-950 text-cream-300 border border-charcoal-700"}`}>
                        Bank Transfer
                      </button>
                    </div>
                  </div>
                  {paymentMethod === "transfer" && (
                    <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                      <p className="text-blue-300 text-sm">You will need to provide your bank transfer details (account name, account number, and bank name) after clicking "Place Order".</p>
                    </div>
                  )}
                  <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <p className="text-red-300 text-sm">Custom orders are for pickup only and are non-refundable once payment is confirmed.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between mt-8">
          <Button onClick={handleBack} disabled={phaseIndex === 0}
            variant="outline" className="bg-charcoal-900 border-charcoal-700 text-cream-200 hover:bg-charcoal-800 disabled:opacity-30">
            <ChevronLeft className="w-4 h-4 mr-1" /> Back
          </Button>
          {phase !== "checkout" ? (
            <Button onClick={handleNext} className="btn-gold">
              Next <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={submitting || !customerName || !customerEmail || !customerPhone}
              className="btn-gold disabled:opacity-50">
              {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ShoppingBag className="w-4 h-4 mr-2" />}
              {paymentMethod === "online" ? "Pay Now" : "Place Order"}
            </Button>
          )}
        </div>
      </div>

      {/* Transfer Details Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <Card className="bg-charcoal-900 border-gold-500/30 max-w-md w-full">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-cream-100">Bank Transfer Details</h2>
                <Button size="sm" variant="ghost" onClick={() => setShowTransferModal(false)} className="text-cream-400"><X className="w-5 h-5" /></Button>
              </div>
              <p className="text-cream-300 text-sm mb-4">Please enter the details of the account you used to make the transfer. This will be saved with your order for verification.</p>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-cream-200 mb-1">Sender Account Name</label>
                  <input value={transferAcctName} onChange={(e) => setTransferAcctName(e.target.value)} placeholder="John Doe"
                    className="w-full px-4 py-3 bg-charcoal-950 border border-charcoal-700 text-cream-100 rounded-lg focus:outline-none focus:border-gold-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-cream-200 mb-1">Account Number</label>
                  <input value={transferAcctNumber} onChange={(e) => setTransferAcctNumber(e.target.value)} placeholder="0123456789"
                    className="w-full px-4 py-3 bg-charcoal-950 border border-charcoal-700 text-cream-100 rounded-lg focus:outline-none focus:border-gold-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-cream-200 mb-1">Bank Name</label>
                  <input value={transferBankName} onChange={(e) => setTransferBankName(e.target.value)} placeholder="Access Bank"
                    className="w-full px-4 py-3 bg-charcoal-950 border border-charcoal-700 text-cream-100 rounded-lg focus:outline-none focus:border-gold-500" />
                </div>
              </div>
              <div className="mt-6 flex gap-3">
                <Button onClick={handleTransferSubmit} disabled={submitting} className="flex-1 btn-gold">
                  {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Confirm & Place Order
                </Button>
                <Button variant="outline" onClick={() => setShowTransferModal(false)} className="bg-charcoal-950 border-charcoal-700 text-cream-300">Cancel</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Footer />
    </main>
  );
}
