"use client";

import React, { useState, useEffect, useCallback } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { siteImages } from "@/lib/site-images";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader as Loader2, Clock, ChefHat, CircleCheck as CheckCircle2, Utensils, Soup as SoupIcon, Drumstick, ShoppingBag, User, Phone, Mail, ArrowRight, Timer } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

interface OrderItem {
  id: string;
  itemType: string;
  eatableId: string | null;
  soupId: string | null;
  additiveId: string | null;
  ingredientId: string | null;
  quantity: number;
  level: string | null;
  priceAtOrderTime: string;
  eatable?: any;
  soup?: any;
  additive?: any;
  ingredient?: any;
}

interface Order {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status: string;
  pickupCode: string | null;
  amount: number;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  ingredientMode: string;
  transaction?: any;
  paymentStatus?: string;
}

const PREP_DURATION_MS = 2 * 60 * 60 * 1000;

function getCountdown(updatedAt: string): { expired: boolean; msLeft: number; text: string } {
  const paidTime = new Date(updatedAt).getTime();
  const deadline = paidTime + PREP_DURATION_MS;
  const now = Date.now();
  const msLeft = deadline - now;
  if (msLeft <= 0) return { expired: true, msLeft: 0, text: "Almost Ready" };
  const totalMin = Math.floor(msLeft / 60000);
  const hours = Math.floor(totalMin / 60);
  const minutes = totalMin % 60;
  const seconds = Math.floor((msLeft % 60000) / 1000);
  return { expired: false, msLeft, text: `${hours}h ${minutes}m ${seconds}s` };
}

export default function ActiveOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [, setTick] = useState(0);

  const fetchOrders = useCallback(() => {
    fetch("/api/custom-orders/active")
      .then((r) => r.json())
      .then((data) => { if (data.orders) setOrders(data.orders); })
      .catch(() => toast.error("Failed to load orders"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchOrders();
    const refreshInterval = setInterval(fetchOrders, 30000);
    return () => clearInterval(refreshInterval);
  }, [fetchOrders]);

  useEffect(() => {
    const ticker = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(ticker);
  }, []);

  const getItemsSummary = (items: OrderItem[]) => {
    const parts: string[] = [];
    const eatable = items.find((i) => i.itemType === "eatable");
    if (eatable?.eatable) parts.push(`${eatable.eatable.name} x${eatable.quantity}`);
    const soups = items.filter((i) => i.itemType === "soup");
    soups.forEach((s) => parts.push(`${s.soup?.name || "Soup"} x${s.quantity}`));
    const additives = items.filter((i) => i.itemType === "additive");
    additives.forEach((a) => parts.push(`${a.additive?.name || "Protein"} x${a.quantity}`));
    return parts;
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

      <section className="relative h-[35vh] flex items-center justify-center pt-28">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${siteImages.dining})` }} />
        <div className="absolute inset-0 bg-charcoal-950/75" />
        <div className="relative z-10 text-center px-4">
          <div className="gold-divider mb-6" />
          <h1 className="text-3xl md:text-5xl font-bold text-cream-100 mb-3">Active Custom Orders</h1>
          <p className="text-lg text-cream-300 max-w-2xl mx-auto">Track orders being prepared and ready for pickup in real time.</p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 pb-24">
        {orders.length === 0 ? (
          <div className="text-center py-24">
            <ShoppingBag className="w-16 h-16 text-charcoal-700 mx-auto mb-4" />
            <p className="text-cream-400 text-xl mb-2">No active orders right now</p>
            <p className="text-cream-500 text-sm mb-6">Orders being prepared or ready for pickup will appear here.</p>
            <Link href="/open-kitchen">
              <Button className="btn-gold">Place an Order <ArrowRight className="w-4 h-4 ml-2" /></Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {orders.map((order) => {
              const isReady = order.status === "ready_for_pickup";
              const countdown = isReady ? null : getCountdown(order.updatedAt);
              const isAlmostReady = countdown?.expired;
              const items = getItemsSummary(order.items);
              const eatable = order.items.find((i) => i.itemType === "eatable");

              return (
                <Link key={order.id} href={`/open-kitchen/${order.id}`}>
                  <Card className={`bg-charcoal-900 border-charcoal-800 hover:border-gold-500/50 transition-all duration-300 overflow-hidden group h-full ${
                    isReady ? "border-green-500/40" : isAlmostReady ? "border-orange-500/40" : ""
                  }`}>
                    {/* Status banner */}
                    <div className={`px-5 py-3 flex items-center justify-between ${
                      isReady
                        ? "bg-green-500/10 border-b border-green-500/20"
                        : isAlmostReady
                        ? "bg-orange-500/10 border-b border-orange-500/20"
                        : "bg-blue-500/10 border-b border-blue-500/20"
                    }`}>
                      <div className="flex items-center gap-2">
                        {isReady ? (
                          <CheckCircle2 className="w-5 h-5 text-green-400" />
                        ) : isAlmostReady ? (
                          <Timer className="w-5 h-5 text-orange-400" />
                        ) : (
                          <ChefHat className="w-5 h-5 text-blue-400" />
                        )}
                        <span className={`font-semibold text-sm ${
                          isReady ? "text-green-400" : isAlmostReady ? "text-orange-400" : "text-blue-400"
                        }`}>
                          {isReady ? "Ready for Pickup" : isAlmostReady ? "Almost Ready" : "Preparing"}
                        </span>
                      </div>
                      {countdown && !countdown.expired && (
                        <div className="flex items-center gap-1.5 text-cream-200 font-mono text-sm tabular-nums">
                          <Clock className="w-4 h-4 text-gold-400" />
                          {countdown.text}
                        </div>
                      )}
                    </div>

                    <CardContent className="p-5 space-y-4">
                      {/* Order ID & amount */}
                      <div className="flex items-center justify-between">
                        <span className="text-cream-500 text-xs font-mono">#{order.id.slice(0, 8).toUpperCase()}</span>
                        <span className="text-gold-400 font-bold text-lg">&#8358;{order.amount.toLocaleString()}</span>
                      </div>

                      {/* Customer */}
                      <div className="space-y-2 pt-3 border-t border-charcoal-800">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-cream-500 flex-shrink-0" />
                          <span className="text-cream-100 text-sm font-medium truncate">{order.customerName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-cream-500 flex-shrink-0" />
                          <span className="text-cream-300 text-sm truncate">{order.customerPhone}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Mail className="w-4 h-4 text-cream-500 flex-shrink-0" />
                          <span className="text-cream-300 text-sm truncate">{order.customerEmail}</span>
                        </div>
                      </div>

                      {/* Items */}
                      <div className="pt-3 border-t border-charcoal-800">
                        <p className="text-cream-500 text-xs uppercase tracking-wider mb-2">Order Items</p>
                        <div className="space-y-1.5">
                          {eatable?.eatable?.image && (
                            <div className="flex items-center gap-2">
                              <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0">
                                <img src={eatable.eatable.image} alt={eatable.eatable.name} className="w-full h-full object-cover" />
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {items.slice(0, 3).map((item, idx) => (
                                  <span key={idx} className="text-cream-300 text-xs px-2 py-0.5 bg-charcoal-800 rounded-full">{item}</span>
                                ))}
                                {items.length > 3 && (
                                  <span className="text-cream-500 text-xs px-2 py-0.5">+{items.length - 3} more</span>
                                )}
                              </div>
                            </div>
                          )}
                          {!eatable?.eatable?.image && items.map((item, idx) => (
                            <span key={idx} className="block text-cream-300 text-xs px-2 py-1 bg-charcoal-800 rounded-lg">{item}</span>
                          ))}
                          {items.length === 0 && (
                            <span className="text-cream-500 text-xs">No items</span>
                          )}
                        </div>
                      </div>

                      {/* View link */}
                      <div className="pt-3 border-t border-charcoal-800 flex items-center justify-between">
                        <span className="text-cream-500 text-xs">
                          {new Date(order.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                        </span>
                        <span className="text-gold-400 text-sm font-medium flex items-center gap-1 group-hover:gap-2 transition-all">
                          View Details <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
}
