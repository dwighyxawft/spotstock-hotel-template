"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader as Loader2, Check, ChevronRight, ChevronLeft, UtensilsCrossed, Soup as SoupIcon, Drumstick, FlaskConical, ShoppingBag, ArrowLeft, Info, X, CreditCard, Banknote } from "lucide-react";
import { toast } from "sonner";

interface Eatable { id: string; name: string; measuredIn: string; pricePerMeasurement: string; image?: string | null; availability: string; }
interface Soup { id: string; name: string; image?: string | null; price?: string | null; availability: string; }
interface Additive { id: string; name: string; image?: string | null; price: string; availability: string; }
interface Ingredient { id: string; title: string; }

type Phase = "eatable" | "soup" | "additive" | "ingredient" | "checkout";

const SOUP_EXTRA_FIRST = 500;
const SOUP_EXTRA_ADDITIONAL = 300;

export default function AdminManualCustomOrderPage() {
  const router = useRouter();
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
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "transfer">("cash");
  const [transferAcctName, setTransferAcctName] = useState("");
  const [transferAcctNumber, setTransferAcctNumber] = useState("");
  const [transferBankName, setTransferBankName] = useState("");
  const [markAsPaid, setMarkAsPaid] = useState(true);
  const [submitting, setSubmitting] = useState(false);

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

  const soupExtraCharge = useMemo(() => {
    const freeSoups = selectedSoups.filter((s) => !s.soup.price || Number(s.soup.price) === 0);
    if (freeSoups.length === 0) return 0;
    let extraCharge = 0;
    freeSoups.forEach((s) => {
      if (s.quantity > 1) {
        const extraPortions = s.quantity - 1;
        extraCharge += SOUP_EXTRA_FIRST + (extraPortions - 1) * SOUP_EXTRA_ADDITIONAL;
      }
    });
    if (freeSoups.length >= 2) {
      extraCharge += SOUP_EXTRA_FIRST;
      if (freeSoups.length > 2) {
        extraCharge += (freeSoups.length - 2) * SOUP_EXTRA_ADDITIONAL;
      }
    }
    return extraCharge;
  }, [selectedSoups]);

  const totalAmount = useMemo(() => {
    let total = 0;
    if (selectedEatable) total += Number(selectedEatable.pricePerMeasurement) * eatableQty;
    selectedSoups.forEach((s) => {
      if (s.soup.price && Number(s.soup.price) > 0) total += Number(s.soup.price) * s.quantity;
    });
    total += soupExtraCharge;
    selectedAdditives.forEach((a) => { total += Number(a.additive.price) * a.quantity; });
    return total;
  }, [selectedEatable, eatableQty, selectedSoups, selectedAdditives, soupExtraCharge]);

  const phases: Phase[] = ["eatable", "soup", "additive", "ingredient", "checkout"];
  const phaseIndex = phases.indexOf(phase);

  const handleNext = () => {
    if (phase === "eatable" && !selectedEatable) { toast.error("Please select an eatable"); return; }
    if (phaseIndex < phases.length - 1) setPhase(phases[phaseIndex + 1]);
  };
  const handleBack = () => { if (phaseIndex > 0) setPhase(phases[phaseIndex - 1]); };

  const toggleSoup = (soup: Soup) => {
    const existing = selectedSoups.find((s) => s.soup.id === soup.id);
    if (existing) setSelectedSoups(selectedSoups.filter((s) => s.soup.id !== soup.id));
    else setSelectedSoups([...selectedSoups, { soup, quantity: 1 }]);
  };
  const updateSoupQty = (id: string, qty: number) => {
    setSelectedSoups(selectedSoups.map((s) => (s.soup.id === id ? { ...s, quantity: Math.max(1, qty) } : s)));
  };
  const toggleAdditive = (additive: Additive) => {
    const existing = selectedAdditives.find((a) => a.additive.id === additive.id);
    if (existing) setSelectedAdditives(selectedAdditives.filter((a) => a.additive.id !== additive.id));
    else setSelectedAdditives([...selectedAdditives, { additive, quantity: 1 }]);
  };
  const updateAdditiveQty = (id: string, qty: number) => {
    setSelectedAdditives(selectedAdditives.map((a) => (a.additive.id === id ? { ...a, quantity: Math.max(1, qty) } : a)));
  };
  const toggleIngredient = (ingredient: Ingredient, level: "low" | "moderate" | "high") => {
    const existing = selectedIngredients.find((i) => i.ingredient.id === ingredient.id);
    if (existing) setSelectedIngredients(selectedIngredients.filter((i) => i.ingredient.id !== ingredient.id));
    else setSelectedIngredients([...selectedIngredients, { ingredient, level }]);
  };

  const handleSubmit = async () => {
    if (!customerName || !customerEmail || !customerPhone) { toast.error("Please fill in all customer details"); return; }
    if (paymentMethod === "transfer" && (!transferAcctName || !transferAcctNumber || !transferBankName)) {
      toast.error("Please fill in all transfer details");
      return;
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
        paymentMethod: "manual",
        status: markAsPaid ? "paid" : "pending",
        transferDetails: paymentMethod === "transfer" ? {
          acctName: transferAcctName,
          acctNumber: transferAcctNumber,
          bankName: transferBankName,
        } : undefined,
      };

      // Override paymentMethod for the backend
      const backendPayload = { ...payload, paymentMethod };

      const res = await fetch("/api/custom-orders", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(backendPayload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create order");

      toast.success("Order created successfully");
      router.push(`/admin/custom-orders/${data.order.id}`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-brown-950">
        <Loader2 className="h-12 w-12 text-gold-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brown-950 p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/admin/custom-orders"><Button variant="ghost" className="text-gold-500"><ArrowLeft className="h-5 w-5" /></Button></Link>
          <h1 className="text-3xl font-bold text-cream-100">Create Custom Order</h1>
        </div>

        {/* Progress Stepper */}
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
                <div className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${isActive ? "bg-gold-500 text-brown-950" : isDone ? "bg-gold-500/20 text-gold-400" : "bg-brown-900 text-cream-500"}`}>
                  {isDone ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  <span className="text-sm font-medium hidden md:inline">{step.label}</span>
                </div>
                {idx < 4 && <ChevronRight className="w-4 h-4 text-cream-500 mx-1 hidden md:block" />}
              </div>
            );
          })}
        </div>

        {/* Total Bar */}
        <div className="sticky top-0 z-30 bg-brown-900/95 backdrop-blur-sm border-y border-gold-500/20 px-4 py-3 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-cream-300 text-sm">
              {selectedEatable && <span className="mr-2">{selectedEatable.name} x{eatableQty}</span>}
              {selectedSoups.length > 0 && <span className="mr-2">{selectedSoups.length} soup(s)</span>}
              {selectedAdditives.length > 0 && <span className="mr-2">{selectedAdditives.length} protein(s)</span>}
              {!selectedEatable && selectedSoups.length === 0 && selectedAdditives.length === 0 && "No items selected"}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-cream-400 text-sm">Total:</span>
              <span className="text-gold-400 font-bold text-lg">&#8358;{totalAmount.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Phase 1: Eatable */}
        {phase === "eatable" && (
          <div>
            <h2 className="text-xl font-bold text-cream-100 mb-4">Select Eatable</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {eatables.map((eatable) => {
                const isSelected = selectedEatable?.id === eatable.id;
                return (
                  <Card key={eatable.id} className={`bg-brown-900 cursor-pointer transition-all ${isSelected ? "border-gold-500 ring-2 ring-gold-500/40" : "border-brown-800 hover:border-gold-500/40"}`}
                    onClick={() => { setSelectedEatable(eatable); setEatableQty(1); }}>
                    <div className="aspect-square overflow-hidden rounded-t-lg">
                      {eatable.image ? <img src={eatable.image} alt={eatable.name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-brown-950 flex items-center justify-center"><UtensilsCrossed className="w-10 h-10 text-gold-500/30" /></div>}
                    </div>
                    <CardContent className="p-3">
                      <h3 className="text-cream-100 font-semibold">{eatable.name}</h3>
                      <p className="text-cream-400 text-sm">Per {eatable.measuredIn}</p>
                      <p className="text-gold-400 font-bold">&#8358;{Number(eatable.pricePerMeasurement).toLocaleString()}</p>
                      {isSelected && (
                        <div className="mt-2 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <Button size="sm" variant="outline" className="bg-brown-950 border-brown-700 text-cream-100" onClick={() => setEatableQty(Math.max(1, eatableQty - 1))}>-</Button>
                          <span className="text-cream-100 font-semibold w-8 text-center">{eatableQty}</span>
                          <Button size="sm" variant="outline" className="bg-brown-950 border-brown-700 text-cream-100" onClick={() => setEatableQty(eatableQty + 1)}>+</Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Phase 2: Soup */}
        {phase === "soup" && (
          <div>
            <h2 className="text-xl font-bold text-cream-100 mb-2">Select Soup(s)</h2>
            <p className="text-cream-400 mb-4 text-sm">Multiple soups are dished separately. Free soups in multiple portions/types incur extra charges.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {soups.map((soup) => {
                const selected = selectedSoups.find((s) => s.soup.id === soup.id);
                return (
                  <Card key={soup.id} className={`bg-brown-900 cursor-pointer transition-all ${selected ? "border-gold-500 ring-2 ring-gold-500/40" : "border-brown-800 hover:border-gold-500/40"}`}
                    onClick={() => toggleSoup(soup)}>
                    <div className="aspect-square overflow-hidden rounded-t-lg">
                      {soup.image ? <img src={soup.image} alt={soup.name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-brown-950 flex items-center justify-center"><SoupIcon className="w-10 h-10 text-gold-500/30" /></div>}
                    </div>
                    <CardContent className="p-3">
                      <h3 className="text-cream-100 font-semibold">{soup.name}</h3>
                      {soup.price && Number(soup.price) > 0 ? <p className="text-gold-400 font-bold">&#8358;{Number(soup.price).toLocaleString()}</p> : <p className="text-green-400 text-sm">Free</p>}
                      {selected && (
                        <div className="mt-2 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <Button size="sm" variant="outline" className="bg-brown-950 border-brown-700 text-cream-100" onClick={() => updateSoupQty(soup.id, selected.quantity - 1)}>-</Button>
                          <span className="text-cream-100 font-semibold w-8 text-center">{selected.quantity}</span>
                          <Button size="sm" variant="outline" className="bg-brown-950 border-brown-700 text-cream-100" onClick={() => updateSoupQty(soup.id, selected.quantity + 1)}>+</Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
            {soupExtraCharge > 0 && (
              <div className="mt-4 p-3 bg-gold-500/10 border border-gold-500/20 rounded-lg">
                <p className="text-gold-400 text-sm font-medium">Extra charge for free soups: &#8358;{soupExtraCharge.toLocaleString()}</p>
              </div>
            )}
          </div>
        )}

        {/* Phase 3: Additive */}
        {phase === "additive" && (
          <div>
            <h2 className="text-xl font-bold text-cream-100 mb-4">Select Protein(s)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {additives.map((additive) => {
                const selected = selectedAdditives.find((a) => a.additive.id === additive.id);
                return (
                  <Card key={additive.id} className={`bg-brown-900 cursor-pointer transition-all ${selected ? "border-gold-500 ring-2 ring-gold-500/40" : "border-brown-800 hover:border-gold-500/40"}`}
                    onClick={() => toggleAdditive(additive)}>
                    <div className="aspect-square overflow-hidden rounded-t-lg">
                      {additive.image ? <img src={additive.image} alt={additive.name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-brown-950 flex items-center justify-center"><Drumstick className="w-10 h-10 text-gold-500/30" /></div>}
                    </div>
                    <CardContent className="p-3">
                      <h3 className="text-cream-100 font-semibold">{additive.name}</h3>
                      <p className="text-gold-400 font-bold">&#8358;{Number(additive.price).toLocaleString()}</p>
                      {selected && (
                        <div className="mt-2 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <Button size="sm" variant="outline" className="bg-brown-950 border-brown-700 text-cream-100" onClick={() => updateAdditiveQty(additive.id, selected.quantity - 1)}>-</Button>
                          <span className="text-cream-100 font-semibold w-8 text-center">{selected.quantity}</span>
                          <Button size="sm" variant="outline" className="bg-brown-950 border-brown-700 text-cream-100" onClick={() => updateAdditiveQty(additive.id, selected.quantity + 1)}>+</Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Phase 4: Ingredient */}
        {phase === "ingredient" && (
          <div>
            <h2 className="text-xl font-bold text-cream-100 mb-4">Seasoning</h2>
            <div className="flex gap-3 mb-6">
              <button onClick={() => { setIngredientMode("default"); setSelectedIngredients([]); }}
                className={`px-6 py-3 rounded-lg font-semibold transition-all ${ingredientMode === "default" ? "bg-gold-500 text-brown-950" : "bg-brown-900 text-cream-300 border border-brown-800"}`}>
                Default (Chef's Choice)
              </button>
              <button onClick={() => setIngredientMode("custom")}
                className={`px-6 py-3 rounded-lg font-semibold transition-all ${ingredientMode === "custom" ? "bg-gold-500 text-brown-950" : "bg-brown-900 text-cream-300 border border-brown-800"}`}>
                Customize
              </button>
            </div>
            {ingredientMode === "custom" && ingredients.length > 0 && (
              <div className="space-y-3">
                {ingredients.map((ing) => {
                  const selected = selectedIngredients.find((i) => i.ingredient.id === ing.id);
                  return (
                    <Card key={ing.id} className="bg-brown-900 border-brown-800">
                      <CardContent className="p-4 flex items-center justify-between flex-wrap gap-3">
                        <span className="text-cream-100 font-medium">{ing.title}</span>
                        <div className="flex gap-2">
                          {(["low", "moderate", "high"] as const).map((level) => (
                            <button key={level}
                              onClick={() => toggleIngredient(ing, level)}
                              className={`px-4 py-2 rounded-md text-sm font-medium capitalize transition-all ${selected?.level === level ? "bg-gold-500 text-brown-950" : "bg-brown-950 text-cream-400 border border-brown-700"}`}>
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

        {/* Phase 5: Checkout */}
        {phase === "checkout" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-brown-900 border-brown-800">
              <CardContent className="p-6">
                <h2 className="text-lg font-bold text-cream-100 mb-4">Order Summary</h2>
                <div className="space-y-2 text-sm">
                  {selectedEatable && (
                    <div className="flex justify-between text-cream-300">
                      <span>{selectedEatable.name} x {eatableQty}</span>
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
                      <span>Extra charge (free soups)</span>
                      <span className="text-gold-400">&#8358;{soupExtraCharge.toLocaleString()}</span>
                    </div>
                  )}
                  {selectedAdditives.map((a) => (
                    <div key={a.additive.id} className="flex justify-between text-cream-300">
                      <span>{a.additive.name} x {a.quantity}</span>
                      <span className="text-gold-400">&#8358;{(Number(a.additive.price) * a.quantity).toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-lg font-bold pt-3 border-t border-brown-700">
                    <span className="text-cream-100">Total</span>
                    <span className="text-gold-400">&#8358;{totalAmount.toLocaleString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-brown-900 border-brown-800">
              <CardContent className="p-6">
                <h2 className="text-lg font-bold text-cream-100 mb-4">Customer & Payment Details</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-cream-200 mb-1">Customer Name</label>
                    <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer name"
                      className="w-full px-4 py-3 bg-brown-950 border border-brown-700 text-cream-100 rounded-lg focus:outline-none focus:border-gold-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-cream-200 mb-1">Email</label>
                    <input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="customer@email.com"
                      className="w-full px-4 py-3 bg-brown-950 border border-brown-700 text-cream-100 rounded-lg focus:outline-none focus:border-gold-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-cream-200 mb-1">Phone</label>
                    <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="08012345678"
                      className="w-full px-4 py-3 bg-brown-950 border border-brown-700 text-cream-100 rounded-lg focus:outline-none focus:border-gold-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-cream-200 mb-2">Payment Method</label>
                    <div className="flex gap-3">
                      <button onClick={() => setPaymentMethod("cash")}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-semibold transition-all ${paymentMethod === "cash" ? "bg-gold-500 text-brown-950" : "bg-brown-950 text-cream-300 border border-brown-700"}`}>
                        <Banknote className="w-4 h-4" /> Cash
                      </button>
                      <button onClick={() => setPaymentMethod("transfer")}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-semibold transition-all ${paymentMethod === "transfer" ? "bg-gold-500 text-brown-950" : "bg-brown-950 text-cream-300 border border-brown-700"}`}>
                        <CreditCard className="w-4 h-4" /> Transfer
                      </button>
                    </div>
                  </div>
                  {paymentMethod === "transfer" && (
                    <div className="space-y-3 p-4 bg-brown-950 rounded-lg border border-brown-700">
                      <p className="text-cream-400 text-sm font-medium">Transfer Details</p>
                      <div>
                        <label className="block text-xs text-cream-400 mb-1">Sender Account Name</label>
                        <input value={transferAcctName} onChange={(e) => setTransferAcctName(e.target.value)} placeholder="John Doe"
                          className="w-full px-3 py-2 bg-brown-900 border border-brown-700 text-cream-100 rounded-lg focus:outline-none focus:border-gold-500 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs text-cream-400 mb-1">Account Number</label>
                        <input value={transferAcctNumber} onChange={(e) => setTransferAcctNumber(e.target.value)} placeholder="0123456789"
                          className="w-full px-3 py-2 bg-brown-900 border border-brown-700 text-cream-100 rounded-lg focus:outline-none focus:border-gold-500 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs text-cream-400 mb-1">Bank Name</label>
                        <input value={transferBankName} onChange={(e) => setTransferBankName(e.target.value)} placeholder="Access Bank"
                          className="w-full px-3 py-2 bg-brown-900 border border-brown-700 text-cream-100 rounded-lg focus:outline-none focus:border-gold-500 text-sm" />
                      </div>
                    </div>
                  )}
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={markAsPaid} onChange={(e) => setMarkAsPaid(e.target.checked)} className="w-4 h-4 accent-gold-500" />
                    <span className="text-cream-300 text-sm">Mark as paid (generates pickup code and emails customer)</span>
                  </label>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button onClick={handleBack} disabled={phaseIndex === 0}
            variant="outline" className="bg-brown-900 border-brown-700 text-cream-200 hover:bg-brown-800 disabled:opacity-30">
            <ChevronLeft className="w-4 h-4 mr-1" /> Back
          </Button>
          {phase !== "checkout" ? (
            <Button onClick={handleNext} className="bg-gold-500 text-brown-950 hover:bg-gold-600">
              Next <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={submitting || !customerName || !customerEmail || !customerPhone}
              className="bg-gold-500 text-brown-950 hover:bg-gold-600 disabled:opacity-50">
              {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ShoppingBag className="w-4 h-4 mr-2" />}
              Create Order
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
