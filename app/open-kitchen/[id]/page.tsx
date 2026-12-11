"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader as Loader2, CircleCheck as CheckCircle2, Clock, Package, CircleAlert as AlertCircle, CreditCard, Building, User, Hash, ChefHat, Utensils, Sparkles, Phone, Mail, Calendar, Receipt, ShoppingBag, ArrowRight, Timer } from "lucide-react";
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
  items: OrderItem[];
  ingredientMode: string;
  amount: number;
  createdAt: string;
  updatedAt: string;
  transaction?: any;
  paymentStatus?: string;
}

const statusConfig: Record<string, { label: string; color: string; icon: any; bgColor: string; borderColor: string }> = {
  pending: { label: "Payment Pending", color: "text-yellow-400", icon: Clock, bgColor: "bg-yellow-500/10", borderColor: "border-yellow-500/30" },
  paid: { label: "Preparing Your Order", color: "text-blue-400", icon: ChefHat, bgColor: "bg-blue-500/10", borderColor: "border-blue-500/30" },
  ready_for_pickup: { label: "Ready for Pickup", color: "text-green-400", icon: CheckCircle2, bgColor: "bg-green-500/10", borderColor: "border-green-500/30" },
  picked_up: { label: "Order Completed", color: "text-gold-400", icon: Package, bgColor: "bg-gold-500/10", borderColor: "border-gold-500/30" },
  cancelled: { label: "Cancelled", color: "text-red-400", icon: AlertCircle, bgColor: "bg-red-500/10", borderColor: "border-red-500/30" },
};

const timelineSteps = [
  { key: "pending", label: "Payment", icon: Receipt },
  { key: "paid", label: "Preparing", icon: ChefHat },
  { key: "ready_for_pickup", label: "Ready", icon: CheckCircle2 },
  { key: "picked_up", label: "Picked Up", icon: Package },
];

function getStepIndex(status: string): number {
  const idx = timelineSteps.findIndex((s) => s.key === status);
  return idx === -1 ? 0 : idx;
}

export default function CustomOrderDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setTick] = useState(0);

  useEffect(() => {
    const ticker = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(ticker);
  }, []);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/custom-orders/${id}`)
      .then((r) => r.json())
      .then((data) => { if (data.order) setOrder(data.order); })
      .catch(() => toast.error("Failed to load order"))
      .finally(() => setLoading(false));
  }, [id]);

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

  if (!order) {
    return (
      <main className="bg-charcoal-950 min-h-screen">
        <Header />
        <div className="flex flex-col items-center justify-center min-h-[60vh] pt-28 px-4">
          <AlertCircle className="w-16 h-16 text-red-400 mb-4" />
          <p className="text-cream-300 text-xl mb-4">Order not found</p>
          <Link href="/open-kitchen"><Button className="btn-gold">Back to Open Kitchen</Button></Link>
        </div>
        <Footer />
      </main>
    );
  }

  const config = statusConfig[order.status] || statusConfig.pending;
  const StatusIcon = config.icon;
  const items = order.items || [];
  const eatableItem = items.find((i) => i.itemType === "eatable");
  const soupItems = items.filter((i) => i.itemType === "soup");
  const additiveItems = items.filter((i) => i.itemType === "additive");
  const ingredientItems = items.filter((i) => i.itemType === "ingredient");
  const ingredientMode = order.ingredientMode || "default";
  const tx = order.transaction;
  const currentStep = getStepIndex(order.status);
  const isCancelled = order.status === "cancelled";

  return (
    <main className="bg-charcoal-950 min-h-screen">
      <Header />
      <div className="pt-28 pb-16 max-w-5xl mx-auto px-4 md:px-8">
        {/* Hero Header */}
        <div className={`relative overflow-hidden rounded-2xl border ${config.borderColor} ${config.bgColor} p-6 md:p-8 mb-6`}>
          <div className="absolute top-0 right-0 w-64 h-64 bg-gold-500/5 rounded-full blur-3xl -mr-32 -mt-32" />
          <div className="relative flex flex-col md:flex-row md:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-charcoal-900/80 border border-charcoal-700 flex items-center justify-center flex-shrink-0">
              <StatusIcon className={`w-8 h-8 ${config.color}`} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-cream-400 text-xs font-medium uppercase tracking-widest">Custom Order</span>
                <span className="text-gold-500/40">•</span>
                <span className="text-cream-400 text-xs font-mono">#{order.id.slice(0, 8).toUpperCase()}</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-cream-100">{config.label}</h1>
              <p className="text-cream-400 text-sm mt-1">
                Placed on {new Date(order.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })} at{" "}
                {new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="text-cream-400 text-xs uppercase tracking-widest">Total</span>
              <span className="text-3xl font-bold text-gold-400">&#8358;{order.amount.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Status Timeline */}
        {!isCancelled && (
          <div className="mb-6 p-6 bg-charcoal-900 rounded-2xl border border-charcoal-800">
            <div className="flex items-center justify-between relative">
              <div className="absolute top-5 left-0 right-0 h-0.5 bg-charcoal-700" />
              <div
                className="absolute top-5 left-0 h-0.5 bg-gradient-to-r from-gold-500 to-gold-400 transition-all duration-500"
                style={{ width: `${(currentStep / (timelineSteps.length - 1)) * 100}%` }}
              />
              {timelineSteps.map((step, idx) => {
                const StepIcon = step.icon;
                const isComplete = idx <= currentStep;
                const isCurrent = idx === currentStep;
                return (
                  <div key={step.key} className="relative flex flex-col items-center gap-2 z-10">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                        isComplete
                          ? "bg-gold-500 border-gold-500 text-brown-950"
                          : "bg-charcoal-800 border-charcoal-700 text-cream-500"
                      } ${isCurrent ? "ring-4 ring-gold-500/20 scale-110" : ""}`}
                    >
                      <StepIcon className="w-4 h-4" />
                    </div>
                    <span className={`text-xs font-medium ${isComplete ? "text-cream-100" : "text-cream-500"}`}>{step.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {isCancelled && (
          <div className="mb-6 p-6 bg-red-500/10 rounded-2xl border border-red-500/30 flex items-center gap-4">
            <AlertCircle className="w-10 h-10 text-red-400 flex-shrink-0" />
            <div>
              <p className="text-red-400 font-bold text-lg">This order has been cancelled</p>
              <p className="text-cream-400 text-sm">If you believe this is an error, please contact us for assistance.</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Order Items - takes 2 columns */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="bg-charcoal-900 border-charcoal-800 overflow-hidden">
              <div className="px-6 py-4 border-b border-charcoal-800 bg-charcoal-850 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-gold-500" />
                <h2 className="text-lg font-bold text-cream-100">Order Items</h2>
                <span className="ml-auto text-cream-400 text-sm">{items.length} item{items.length !== 1 ? "s" : ""}</span>
              </div>
              <CardContent className="p-0">
                <div className="divide-y divide-charcoal-800">
                  {eatableItem && eatableItem.eatable && (
                    <div className="flex items-center gap-4 p-4 hover:bg-charcoal-850 transition-colors">
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-charcoal-800 flex-shrink-0">
                        {eatableItem.eatable.image ? (
                          <img src={eatableItem.eatable.image} alt={eatableItem.eatable.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center"><Utensils className="w-5 h-5 text-cream-500" /></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-cream-100 font-medium truncate">{eatableItem.eatable.name}</p>
                        <p className="text-cream-400 text-sm">{eatableItem.quantity} {eatableItem.eatable.measuredIn} &#215; &#8358;{Number(eatableItem.priceAtOrderTime).toLocaleString()}</p>
                      </div>
                      <p className="text-gold-400 font-semibold whitespace-nowrap">&#8358;{(Number(eatableItem.priceAtOrderTime) * eatableItem.quantity).toLocaleString()}</p>
                    </div>
                  )}
                  {soupItems.map((s) => (
                    <div key={s.id} className="flex items-center gap-4 p-4 hover:bg-charcoal-850 transition-colors">
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-charcoal-800 flex-shrink-0">
                        {s.soup?.image ? (
                          <img src={s.soup.image} alt={s.soup?.name || "Soup"} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center"><Utensils className="w-5 h-5 text-cream-500" /></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-cream-100 font-medium truncate">{s.soup?.name || "Soup"}</p>
                        <p className="text-cream-400 text-sm">{s.quantity} &#215; {Number(s.priceAtOrderTime) > 0 ? `&#8358;${Number(s.priceAtOrderTime).toLocaleString()}` : "Free"}</p>
                      </div>
                      <p className="text-gold-400 font-semibold whitespace-nowrap">
                        {Number(s.priceAtOrderTime) > 0 ? `&#8358;${(Number(s.priceAtOrderTime) * s.quantity).toLocaleString()}` : "Free"}
                      </p>
                    </div>
                  ))}
                  {additiveItems.map((a) => (
                    <div key={a.id} className="flex items-center gap-4 p-4 hover:bg-charcoal-850 transition-colors">
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-charcoal-800 flex-shrink-0">
                        {a.additive?.image ? (
                          <img src={a.additive.image} alt={a.additive?.name || "Protein"} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center"><Utensils className="w-5 h-5 text-cream-500" /></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-cream-100 font-medium truncate">{a.additive?.name || "Protein"}</p>
                        <p className="text-cream-400 text-sm">{a.quantity} &#215; &#8358;{Number(a.priceAtOrderTime).toLocaleString()}</p>
                      </div>
                      <p className="text-gold-400 font-semibold whitespace-nowrap">&#8358;{(Number(a.priceAtOrderTime) * a.quantity).toLocaleString()}</p>
                    </div>
                  ))}
                </div>

                {/* Seasoning Section */}
                {(ingredientMode === "custom" || ingredientMode === "default") && (
                  <div className="p-4 bg-charcoal-850 border-t border-charcoal-800">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="w-4 h-4 text-gold-500" />
                      <p className="text-cream-200 font-medium text-sm">Seasoning</p>
                    </div>
                    {ingredientMode === "custom" && ingredientItems.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {ingredientItems.map((i) => (
                          <span key={i.id} className="px-3 py-1 rounded-full bg-charcoal-800 border border-charcoal-700 text-cream-300 text-xs">
                            {i.ingredient?.title || "Ingredient"}: <span className="text-gold-400">{i.level}</span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-cream-400 text-sm">Chef's choice (default seasoning)</p>
                    )}
                  </div>
                )}

                {/* Total */}
                <div className="flex items-center justify-between p-4 bg-charcoal-850 border-t border-charcoal-800">
                  <span className="text-cream-200 font-medium">Total Amount</span>
                  <span className="text-2xl font-bold text-gold-400">&#8358;{order.amount.toLocaleString()}</span>
                </div>
              </CardContent>
            </Card>

            {/* Status-specific info card */}
            {order.status === "ready_for_pickup" && (
              <Card className="bg-gradient-to-br from-green-500/10 to-charcoal-900 border-green-500/30 overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 className="w-6 h-6 text-green-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-green-400 mb-1">Your Order is Ready!</h3>
                      <p className="text-cream-300 text-sm leading-relaxed">
                        Your custom order has been prepared and is ready for pickup. Please come to our kitchen with a valid ID
                        and your pickup code. Show these to our staff when you arrive to collect your order.
                      </p>
                      <div className="mt-3 p-3 bg-charcoal-950/50 rounded-lg border border-green-500/20">
                        <p className="text-cream-400 text-xs uppercase tracking-wide mb-1">Pickup Code</p>
                        <p className="text-gold-400 font-mono text-lg tracking-wider">
                          {order.pickupCode || "Check your email for the code"}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {order.status === "paid" && (() => {
              const PREP_MS = 2 * 60 * 60 * 1000;
              const paidTime = new Date(order.updatedAt).getTime();
              const deadline = paidTime + PREP_MS;
              const msLeft = deadline - Date.now();
              const expired = msLeft <= 0;
              const totalMin = Math.max(0, Math.floor(msLeft / 60000));
              const hours = Math.floor(totalMin / 60);
              const minutes = totalMin % 60;
              const seconds = Math.max(0, Math.floor((msLeft % 60000) / 1000));
              const countdownText = expired ? null : `${hours}h ${minutes}m ${seconds}s`;
              return (
              <Card className={`bg-gradient-to-br ${expired ? "from-orange-500/10 to-charcoal-900 border-orange-500/30" : "from-blue-500/10 to-charcoal-900 border-blue-500/30"} overflow-hidden`}>
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${expired ? "bg-orange-500/20" : "bg-blue-500/20"}`}>
                      {expired ? <Timer className="w-6 h-6 text-orange-400" /> : <ChefHat className="w-6 h-6 text-blue-400" />}
                    </div>
                    <div className="flex-1">
                      <h3 className={`text-lg font-bold mb-1 ${expired ? "text-orange-400" : "text-blue-400"}`}>
                        {expired ? "Almost Ready!" : "Your Order is Being Prepared"}
                      </h3>
                      <p className="text-cream-300 text-sm leading-relaxed mb-3">
                        {expired
                          ? "Your order is taking a little longer than expected and should be ready any moment now. Please bear with us."
                          : "Our chefs are now preparing your custom order from scratch. It will be ready within 2 hours. You'll receive an email notification with your pickup code once it's ready for collection."}
                      </p>
                      {!expired && (
                        <div className="flex items-center gap-2 p-3 bg-charcoal-950/50 rounded-lg border border-blue-500/20">
                          <Clock className="w-5 h-5 text-gold-400" />
                          <span className="text-cream-400 text-xs uppercase tracking-wide">Ready in</span>
                          <span className="text-gold-400 font-mono text-lg tabular-nums tracking-wider">{countdownText}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
              );
            })()}

            {order.status === "pending" && order.paymentStatus === "pending" && tx && (tx.paymentMethod === "transfer" || tx.channel === "transfer") && (
              <Card className="bg-gradient-to-br from-yellow-500/10 to-charcoal-900 border-yellow-500/30 overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
                      <Clock className="w-6 h-6 text-yellow-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-yellow-400 mb-1">Payment Verification in Progress</h3>
                      <p className="text-cream-300 text-sm leading-relaxed">
                        We're verifying your bank transfer payment. Once confirmed, your order will move to preparation
                        and you'll receive an email with your pickup code.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {order.status === "picked_up" && (
              <Card className="bg-gradient-to-br from-gold-500/10 to-charcoal-900 border-gold-500/30 overflow-hidden">
                <CardContent className="p-6 text-center">
                  <div className="w-16 h-16 rounded-full bg-gold-500/20 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle2 className="w-8 h-8 text-gold-400" />
                  </div>
                  <h3 className="text-lg font-bold text-gold-400 mb-1">Order Completed</h3>
                  <p className="text-cream-300 text-sm">Thank you for your order! We hope you enjoyed your meal. Come back soon!</p>
                  <Link href="/open-kitchen" className="inline-block mt-4">
                    <Button className="btn-gold">Place Another Order <ArrowRight className="w-4 h-4 ml-2" /></Button>
                  </Link>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right sidebar - Customer info & Transaction */}
          <div className="space-y-6">
            {/* Customer Info */}
            <Card className="bg-charcoal-900 border-charcoal-800 overflow-hidden">
              <div className="px-5 py-4 border-b border-charcoal-800 bg-charcoal-850">
                <h2 className="text-base font-bold text-cream-100 flex items-center gap-2">
                  <User className="w-4 h-4 text-gold-500" /> Customer Details
                </h2>
              </div>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-charcoal-800 flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-cream-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-cream-400 text-xs">Name</p>
                    <p className="text-cream-100 text-sm font-medium truncate">{order.customerName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-charcoal-800 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-4 h-4 text-cream-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-cream-400 text-xs">Email</p>
                    <p className="text-cream-100 text-sm font-medium truncate">{order.customerEmail}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-charcoal-800 flex items-center justify-center flex-shrink-0">
                    <Phone className="w-4 h-4 text-cream-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-cream-400 text-xs">Phone</p>
                    <p className="text-cream-100 text-sm font-medium truncate">{order.customerPhone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-charcoal-800 flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-4 h-4 text-cream-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-cream-400 text-xs">Order Date</p>
                    <p className="text-cream-100 text-sm font-medium">{new Date(order.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Transaction Details */}
            {tx && (
              <Card className="bg-charcoal-900 border-charcoal-800 overflow-hidden">
                <div className="px-5 py-4 border-b border-charcoal-800 bg-charcoal-850">
                  <h2 className="text-base font-bold text-cream-100 flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-gold-500" /> Payment Details
                  </h2>
                </div>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-cream-400 text-sm">Reference</span>
                    <span className="text-cream-100 text-sm font-mono">{tx.reference || "N/A"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-cream-400 text-sm">Method</span>
                    <span className="text-cream-100 text-sm capitalize">{tx.paymentMethod || tx.channel || "N/A"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-cream-400 text-sm">Status</span>
                    <span className={`text-sm font-medium capitalize ${(tx.status || "").includes("success") ? "text-green-400" : (tx.status || "").includes("pending") ? "text-yellow-400" : "text-cream-300"}`}>
                      {tx.status || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-cream-400 text-sm">Amount</span>
                    <span className="text-gold-400 text-sm font-bold">&#8358;{tx.amount?.toLocaleString()}</span>
                  </div>

                  {(tx.paymentMethod === "transfer" || tx.channel === "transfer") && (tx.acctName || tx.acctNumber || tx.bankName) && (
                    <div className="pt-3 mt-3 border-t border-charcoal-800 space-y-2">
                      <p className="text-gold-500 text-xs font-semibold uppercase tracking-wider">Sender Account Details</p>
                      {tx.acctName && (
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-cream-500 flex-shrink-0" />
                          <span className="text-cream-400 text-xs">Name:</span>
                          <span className="text-cream-100 text-sm">{tx.acctName}</span>
                        </div>
                      )}
                      {tx.acctNumber && (
                        <div className="flex items-center gap-2">
                          <Hash className="w-3.5 h-3.5 text-cream-500 flex-shrink-0" />
                          <span className="text-cream-400 text-xs">Number:</span>
                          <span className="text-cream-100 text-sm font-mono">{tx.acctNumber}</span>
                        </div>
                      )}
                      {tx.bankName && (
                        <div className="flex items-center gap-2">
                          <Building className="w-3.5 h-3.5 text-cream-500 flex-shrink-0" />
                          <span className="text-cream-400 text-xs">Bank:</span>
                          <span className="text-cream-100 text-sm">{tx.bankName}</span>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Help card */}
            <Card className="bg-gradient-to-br from-charcoal-900 to-charcoal-850 border-charcoal-700 overflow-hidden">
              <CardContent className="p-5">
                <h3 className="text-cream-100 font-bold text-sm mb-2 flex items-center gap-2">
                  <Phone className="w-4 h-4 text-gold-500" /> Need Help?
                </h3>
                <p className="text-cream-400 text-xs leading-relaxed mb-3">
                  If you have any questions about your order, feel free to reach out to us. We're here to help!
                </p>
                <Link href="/contact">
                  <Button variant="outline" size="sm" className="w-full border-charcoal-700 text-cream-200 hover:bg-charcoal-800">
                    Contact Us
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link href="/open-kitchen">
            <Button variant="outline" className="bg-charcoal-900 border-charcoal-700 text-cream-200 hover:bg-charcoal-800">
              <ArrowRight className="w-4 h-4 mr-2 rotate-180" /> Back to Open Kitchen
            </Button>
          </Link>
        </div>
      </div>
      <Footer />
    </main>
  );
}
