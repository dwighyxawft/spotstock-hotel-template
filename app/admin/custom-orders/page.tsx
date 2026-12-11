"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader as Loader2, ArrowLeft, ShoppingBag, CircleCheck as CheckCircle2, Clock, Package, CircleAlert as AlertCircle, UtensilsCrossed, Eye } from "lucide-react";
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
  paymentStatus?: string;
}

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  pending: { label: "Payment Pending", color: "text-yellow-400 bg-yellow-500/20 border-yellow-500/30", icon: Clock },
  paid: { label: "Paid - Preparing", color: "text-blue-400 bg-blue-500/20 border-blue-500/30", icon: Clock },
  ready_for_pickup: { label: "Ready for Pickup", color: "text-green-400 bg-green-500/20 border-green-500/30", icon: CheckCircle2 },
  picked_up: { label: "Completed", color: "text-gold-400 bg-gold-500/20 border-gold-500/30", icon: Package },
  cancelled: { label: "Cancelled", color: "text-red-400 bg-red-500/20 border-red-500/30", icon: AlertCircle },
};

export default function AdminCustomOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  useEffect(() => { loadOrders(); }, []);

  const loadOrders = async () => {
    try {
      const res = await fetch("/api/custom-orders", { credentials: "include" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setOrders(data.orders || []);
    } catch { toast.error("Failed to load orders"); }
    finally { setLoading(false); }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/custom-orders/status/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      toast.success(`Order marked as ${status.replace("_", " ")}`);
      loadOrders();
    } catch { toast.error("Failed to update order"); }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-brown-950">
        <Loader2 className="h-12 w-12 text-gold-500 animate-spin" />
      </div>
    );
  }

  const filtered = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="min-h-screen bg-brown-950 p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Link href="/admin/dashboard"><Button variant="ghost" className="text-gold-500"><ArrowLeft className="h-5 w-5" /></Button></Link>
            <h1 className="text-3xl font-bold text-cream-100">Custom Orders</h1>
          </div>
          <div className="flex gap-3">
            <Link href="/admin/custom-orders/manual"><Button className="bg-gold-500 text-brown-950 hover:bg-gold-600"><ShoppingBag className="w-4 h-4 mr-2" /> Create Order</Button></Link>
            <Link href="/admin/open-kitchen"><Button variant="outline" className="bg-brown-900 border-brown-800 text-cream-200"><UtensilsCrossed className="w-4 h-4 mr-2" /> Manage Items</Button></Link>
          </div>
        </div>

        {/* Filter */}
        <div className="flex gap-2 flex-wrap">
          {["all", "pending", "paid", "ready_for_pickup", "picked_up", "cancelled"].map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${filter === f ? "bg-gold-500 text-brown-950" : "bg-brown-900 text-cream-300 border border-brown-800"}`}>
              {f.replace("_", " ")}
            </button>
          ))}
        </div>

        {/* Orders */}
        {filtered.length === 0 ? (
          <p className="text-cream-400 text-center py-12">No orders found</p>
        ) : (
          <div className="space-y-4">
            {filtered.map((order) => {
              const config = statusConfig[order.status] || statusConfig.pending;
              const Icon = config.icon;
              const items = order.items || [];
              const eatableItem = items.find((i: any) => i.itemType === "eatable");
              const soupItems = items.filter((i: any) => i.itemType === "soup");
              const additiveItems = items.filter((i: any) => i.itemType === "additive");
              return (
                <Card key={order.id} className="bg-brown-900 border-brown-800">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between flex-wrap gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className="text-cream-100 font-bold">#{order.id.slice(0, 8).toUpperCase()}</span>
                          <span className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${config.color}`}>
                            <Icon className="w-3 h-3" /> {config.label}
                          </span>
                        </div>
                        <p className="text-cream-300 text-sm">{order.customerName} | {order.customerEmail} | {order.customerPhone}</p>
                        <p className="text-cream-400 text-sm">
                          {eatableItem && eatableItem.eatable && `${eatableItem.eatable.name} x${eatableItem.quantity}`}
                          {soupItems.length > 0 && ` | Soups: ${soupItems.map((s) => s.soup?.name || "Soup").join(", ")}`}
                          {additiveItems.length > 0 && ` | Proteins: ${additiveItems.map((a) => a.additive?.name || "Protein").join(", ")}`}
                        </p>
                        <p className="text-gold-400 font-bold">&#8358;{order.amount.toLocaleString()}</p>
                      </div>
                      <div className="flex flex-col gap-2 items-end">
                        <Link href={`/admin/custom-orders/${order.id}`}><Button size="sm" variant="outline" className="bg-brown-950 border-brown-800 text-cream-300"><Eye className="w-4 h-4 mr-1" /> Details</Button></Link>
                        {order.status === "pending" && order.paymentStatus === "pending" && (
                          <Button size="sm" onClick={() => updateStatus(order.id, "paid")} className="bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30">Mark as Paid</Button>
                        )}
                        {order.status === "paid" && (
                          <Button size="sm" onClick={() => updateStatus(order.id, "ready_for_pickup")} className="bg-blue-500/20 text-blue-400 border border-blue-500/30 hover:bg-blue-500/30">Mark Ready for Pickup</Button>
                        )}
                        {order.status === "ready_for_pickup" && (
                          <Button size="sm" onClick={() => updateStatus(order.id, "picked_up")} className="bg-gold-500/20 text-gold-400 border border-gold-500/30 hover:bg-gold-500/30">Mark Picked Up</Button>
                        )}
                        {(order.status === "pending" || order.status === "paid") && (
                          <Button size="sm" onClick={() => updateStatus(order.id, "cancelled")} className="bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30">Cancel</Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
