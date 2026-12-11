"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader as Loader2, ArrowLeft, Clock, CircleCheck as CheckCircle2, Package, CircleAlert as AlertCircle, ShoppingBag, CreditCard, Building, User, Hash, MapPin, ChefHat, Phone, Mail, Calendar, Receipt, Sparkles, Utensils, Circle as XCircle } from "lucide-react";
import { toast } from "sonner";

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
  transaction?: any;
  paymentStatus?: string;
}

const statusConfig: Record<string, { label: string; color: string; bgColor: string; borderColor: string; icon: any }> = {
  pending: { label: "Payment Pending", color: "text-yellow-400", bgColor: "bg-yellow-500/10", borderColor: "border-yellow-500/30", icon: Clock },
  paid: { label: "Paid - Preparing", color: "text-blue-400", bgColor: "bg-blue-500/10", borderColor: "border-blue-500/30", icon: ChefHat },
  ready_for_pickup: { label: "Ready for Pickup", color: "text-green-400", bgColor: "bg-green-500/10", borderColor: "border-green-500/30", icon: CheckCircle2 },
  picked_up: { label: "Completed", color: "text-gold-400", bgColor: "bg-gold-500/10", borderColor: "border-gold-500/30", icon: Package },
  cancelled: { label: "Cancelled", color: "text-red-400", bgColor: "bg-red-500/10", borderColor: "border-red-500/30", icon: AlertCircle },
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

export default function AdminCustomOrderDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [pickupCode, setPickupCode] = useState("");
  const [pickingUp, setPickingUp] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/custom-orders/${id}`)
      .then((r) => r.json())
      .then((data) => { if (data.order) setOrder(data.order); })
      .catch(() => toast.error("Failed to load order"))
      .finally(() => setLoading(false));
  }, [id]);

  const handlePickup = async () => {
    if (!pickupCode) { toast.error("Enter the pickup code"); return; }
    setPickingUp(true);
    try {
      const res = await fetch("/api/custom-orders/pickup", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, pickupCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setOrder(data.order);
      setPickupCode("");
      toast.success("Pickup confirmed! Order marked as picked up.");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setPickingUp(false);
    }
  };

  const updateStatus = async (status: string) => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/custom-orders/status/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setOrder(data.order);
      toast.success(`Order marked as ${status.replace("_", " ")}`);
    } catch { toast.error("Failed to update order"); }
    finally { setUpdating(false); }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-brown-950">
        <Loader2 className="h-12 w-12 text-gold-500 animate-spin" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-brown-950 p-8">
        <div className="max-w-4xl mx-auto text-center py-20">
          <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <p className="text-cream-300 text-xl mb-4">Order not found</p>
          <Link href="/admin/custom-orders"><Button className="bg-gold-500 text-brown-950">Back to Orders</Button></Link>
        </div>
      </div>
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
    <div className="min-h-screen bg-brown-950 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm">
          <Link href="/admin/custom-orders" className="text-cream-400 hover:text-gold-400 transition-colors flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Custom Orders
          </Link>
          <span className="text-cream-600">/</span>
          <span className="text-gold-400 font-mono">#{order.id.slice(0, 8).toUpperCase()}</span>
        </div>

        {/* Hero Header */}
        <div className={`relative overflow-hidden rounded-2xl border ${config.borderColor} ${config.bgColor} p-6 md:p-8`}>
          <div className="absolute top-0 right-0 w-64 h-64 bg-gold-500/5 rounded-full blur-3xl -mr-32 -mt-32" />
          <div className="relative flex flex-col md:flex-row md:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-brown-950/80 border border-brown-700 flex items-center justify-center flex-shrink-0">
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
          <div className="p-6 bg-brown-900 rounded-2xl border border-brown-800">
            <div className="flex items-center justify-between relative">
              <div className="absolute top-5 left-0 right-0 h-0.5 bg-brown-700" />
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
                          : "bg-brown-800 border-brown-700 text-cream-500"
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

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          {order.status === "pending" && order.paymentStatus === "pending" && (
            <Button disabled={updating} onClick={() => updateStatus("paid")} className="bg-green-600 hover:bg-green-700 text-white">
              {updating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              Mark as Paid
            </Button>
          )}
          {order.status === "paid" && (
            <Button disabled={updating} onClick={() => updateStatus("ready_for_pickup")} className="bg-blue-600 hover:bg-blue-700 text-white">
              {updating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ChefHat className="w-4 h-4 mr-2" />}
              Mark Ready for Pickup
            </Button>
          )}
          {(order.status === "pending" || order.status === "paid") && (
            <Button disabled={updating} onClick={() => updateStatus("cancelled")} className="bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/30">
              {updating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <XCircle className="w-4 h-4 mr-2" />}
              Cancel Order
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Order Items - takes 2 columns */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="bg-brown-900 border-brown-800 overflow-hidden">
              <div className="px-6 py-4 border-b border-brown-800 bg-brown-850 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-gold-500" />
                <h2 className="text-lg font-bold text-cream-100">Order Items</h2>
                <span className="ml-auto text-cream-400 text-sm">{items.length} item{items.length !== 1 ? "s" : ""}</span>
              </div>
              <CardContent className="p-0">
                <div className="divide-y divide-brown-800">
                  {eatableItem && eatableItem.eatable && (
                    <div className="flex items-center gap-4 p-4 hover:bg-brown-850 transition-colors">
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-brown-800 flex-shrink-0">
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
                    <div key={s.id} className="flex items-center gap-4 p-4 hover:bg-brown-850 transition-colors">
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-brown-800 flex-shrink-0">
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
                    <div key={a.id} className="flex items-center gap-4 p-4 hover:bg-brown-850 transition-colors">
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-brown-800 flex-shrink-0">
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
                  <div className="p-4 bg-brown-850 border-t border-brown-800">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="w-4 h-4 text-gold-500" />
                      <p className="text-cream-200 font-medium text-sm">Seasoning</p>
                    </div>
                    {ingredientMode === "custom" && ingredientItems.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {ingredientItems.map((i) => (
                          <span key={i.id} className="px-3 py-1 rounded-full bg-brown-800 border border-brown-700 text-cream-300 text-xs">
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
                <div className="flex items-center justify-between p-4 bg-brown-850 border-t border-brown-800">
                  <span className="text-cream-200 font-medium">Total Amount</span>
                  <span className="text-2xl font-bold text-gold-400">&#8358;{order.amount.toLocaleString()}</span>
                </div>
              </CardContent>
            </Card>

            {/* Pickup Code Verification Form */}
            {order.status === "ready_for_pickup" && (
              <Card className="bg-gradient-to-br from-gold-500/10 to-brown-900 border-gold-500/40 overflow-hidden">
                <div className="px-6 py-4 border-b border-gold-500/20 bg-gold-500/5">
                  <h2 className="text-lg font-bold text-gold-400 flex items-center gap-2">
                    <MapPin className="w-5 h-5" /> Confirm Pickup
                  </h2>
                </div>
                <CardContent className="p-6">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-gold-500/20 flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-gold-400" />
                    </div>
                    <div>
                      <p className="text-cream-200 font-medium text-sm mb-1">Customer is here for pickup</p>
                      <p className="text-cream-400 text-sm leading-relaxed">
                        Ask the customer for their pickup code and a valid ID. Enter the code below to verify and
                        mark this order as picked up. The code will be checked against our records before the order
                        is completed.
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="text-cream-400 text-xs uppercase tracking-wide font-medium mb-1.5 block">Pickup Code</label>
                      <input
                        value={pickupCode}
                        onChange={(e) => setPickupCode(e.target.value)}
                        placeholder="PICKUP-XXXXXXXX"
                        className="w-full px-4 py-3 bg-brown-950 border border-brown-700 text-cream-100 rounded-lg focus:outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 text-center tracking-wider font-mono transition-all"
                      />
                    </div>
                    <Button
                      onClick={handlePickup}
                      disabled={pickingUp || !pickupCode}
                      className="w-full bg-gold-500 text-brown-950 hover:bg-gold-600 font-semibold"
                    >
                      {pickingUp ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                      Verify & Confirm Pickup
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Status-specific info */}
            {order.status === "paid" && (
              <Card className="bg-gradient-to-br from-blue-500/10 to-brown-900 border-blue-500/30 overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                      <ChefHat className="w-6 h-6 text-blue-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-blue-400 mb-1">Order is Being Prepared</h3>
                      <p className="text-cream-300 text-sm leading-relaxed">
                        The kitchen is preparing this order. Once it's ready, mark it as ready for pickup. The customer
                        will receive an email with their pickup code.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {order.status === "pending" && (
              <Card className="bg-gradient-to-br from-yellow-500/10 to-brown-900 border-yellow-500/30 overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
                      <Clock className="w-6 h-6 text-yellow-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-yellow-400 mb-1">Awaiting Payment Confirmation</h3>
                      <p className="text-cream-300 text-sm leading-relaxed">
                        This order is pending payment verification. If payment has been confirmed, mark this order as
                        paid to move it to preparation.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {order.status === "picked_up" && (
              <Card className="bg-gradient-to-br from-gold-500/10 to-brown-900 border-gold-500/30 overflow-hidden">
                <CardContent className="p-6 text-center">
                  <div className="w-16 h-16 rounded-full bg-gold-500/20 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle2 className="w-8 h-8 text-gold-400" />
                  </div>
                  <h3 className="text-lg font-bold text-gold-400 mb-1">Order Completed</h3>
                  <p className="text-cream-300 text-sm">This order has been picked up and completed successfully.</p>
                </CardContent>
              </Card>
            )}

            {isCancelled && (
              <Card className="bg-gradient-to-br from-red-500/10 to-brown-900 border-red-500/30 overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center flex-shrink-0">
                      <XCircle className="w-6 h-6 text-red-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-red-400 mb-1">Order Cancelled</h3>
                      <p className="text-cream-300 text-sm leading-relaxed">
                        This order has been cancelled and will not be processed further.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right sidebar */}
          <div className="space-y-6">
            {/* Customer Info */}
            <Card className="bg-brown-900 border-brown-800 overflow-hidden">
              <div className="px-5 py-4 border-b border-brown-800 bg-brown-850">
                <h2 className="text-base font-bold text-cream-100 flex items-center gap-2">
                  <User className="w-4 h-4 text-gold-500" /> Customer Details
                </h2>
              </div>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-brown-800 flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-cream-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-cream-400 text-xs">Name</p>
                    <p className="text-cream-100 text-sm font-medium truncate">{order.customerName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-brown-800 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-4 h-4 text-cream-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-cream-400 text-xs">Email</p>
                    <p className="text-cream-100 text-sm font-medium truncate">{order.customerEmail}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-brown-800 flex items-center justify-center flex-shrink-0">
                    <Phone className="w-4 h-4 text-cream-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-cream-400 text-xs">Phone</p>
                    <p className="text-cream-100 text-sm font-medium truncate">{order.customerPhone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-brown-800 flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-4 h-4 text-cream-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-cream-400 text-xs">Order Date</p>
                    <p className="text-cream-100 text-sm font-medium">{new Date(order.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</p>
                  </div>
                </div>
                {order.pickupCode && (
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-gold-500/10 flex items-center justify-center flex-shrink-0">
                      <Hash className="w-4 h-4 text-gold-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-cream-400 text-xs">Pickup Code</p>
                      <p className="text-gold-400 text-sm font-mono">Set (hashed)</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Transaction Details */}
            {tx && (
              <Card className="bg-brown-900 border-brown-800 overflow-hidden">
                <div className="px-5 py-4 border-b border-brown-800 bg-brown-850">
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
                    <div className="pt-3 mt-3 border-t border-brown-800 space-y-2">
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
          </div>
        </div>

        <div className="text-center pt-2">
          <Link href="/admin/custom-orders">
            <Button variant="outline" className="bg-brown-900 border-brown-800 text-cream-200 hover:bg-brown-800">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to Orders
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
