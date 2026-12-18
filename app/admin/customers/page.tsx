"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader as Loader2, Users, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  spotstockSubject: string;
  spotstockStatus: string;
  spotstockLinkedAt: string | null;
  spotstockLastError: string | null;
  bookingCount: number;
  createdAt: string;
}

const statusFilters = [
  { value: "", label: "All" },
  { value: "linked", label: "Linked" },
  { value: "conflict", label: "Conflict" },
  { value: "failed", label: "Failed" },
  { value: "not_linked", label: "Not linked" },
];

const statusColors: Record<string, string> = {
  linked: "bg-green-500/20 text-green-300",
  conflict: "bg-yellow-500/20 text-yellow-300",
  failed: "bg-red-500/20 text-red-300",
  not_linked: "bg-gray-500/20 text-gray-300",
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [linkStatus, setLinkStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (linkStatus) params.set("linkStatus", linkStatus);
      if (search) params.set("search", search);
      params.set("page", String(page));
      const res = await fetch(`/api/customers?${params.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setCustomers(data.customers || []);
      setHasMore(data.hasMore ?? false);
      setTotal(data.total ?? 0);
    } catch {
      toast.error("Failed to load customers");
    } finally {
      setLoading(false);
    }
  }, [linkStatus, search, page]);

  useEffect(() => {
    load();
  }, [load]);

  const retryOnboarding = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "retry-onboarding" }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Action failed");
      }
      toast.success("Onboarding retried");
      await load();
    } catch (e: any) {
      toast.error(e.message || "Action failed");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="p-4 md:p-8">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-4xl font-bold text-cream-100">Customers</h1>
          <p className="text-cream-300 mt-2 text-sm md:text-base">
            Local copy. The master record lives in SpotStock.
          </p>
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          {statusFilters.map((s) => (
            <Button
              key={s.value}
              onClick={() => { setLinkStatus(s.value); setPage(1); }}
              variant={linkStatus === s.value ? "default" : "outline"}
              size="sm"
              className={linkStatus === s.value ? "bg-gold-500 text-brown-950" : "border-brown-800 text-cream-300"}
            >
              {s.label}
            </Button>
          ))}
          <Input
            placeholder="Search name, email or phone"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="bg-brown-950 border-brown-800 text-cream-100 max-w-xs"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-10 w-10 text-gold-500 animate-spin" />
          </div>
        ) : customers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brown-800">
                  <th className="text-left text-cream-200 font-semibold p-3">Customer</th>
                  <th className="text-left text-cream-200 font-semibold p-3">SpotStock link</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Linked at</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Bookings</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Created</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-b border-brown-800 hover:bg-brown-900 align-top">
                    <td className="p-3">
                      <Link href={`/admin/customers/${c.id}`} className="text-cream-100 font-medium hover:text-gold-400">
                        {c.name}
                      </Link>
                      <p className="text-cream-400 text-xs">{c.email}</p>
                      <p className="text-cream-400 text-xs">{c.phone}</p>
                    </td>
                    <td className="p-3">
                      <span className={`text-xs px-2 py-1 rounded ${statusColors[c.spotstockStatus] || "bg-gray-500/20 text-gray-300"}`}>
                        {c.spotstockStatus.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="p-3 text-cream-300 text-xs">
                      {c.spotstockLinkedAt ? new Date(c.spotstockLinkedAt).toLocaleString() : "-"}
                    </td>
                    <td className="p-3 text-cream-100">{c.bookingCount}</td>
                    <td className="p-3 text-cream-300 text-xs">{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td className="p-3">
                      {c.spotstockStatus === "conflict" ? (
                        <p className="text-yellow-300 text-xs max-w-[180px]">Staff must link this customer in SpotStock (Customer links)</p>
                      ) : (
                        <Button
                          onClick={() => retryOnboarding(c.id)}
                          disabled={busyId === c.id || c.spotstockStatus === "linked"}
                          size="sm"
                          variant="outline"
                          className="border-brown-800 text-gold-500 h-8"
                        >
                          <RefreshCw className="w-3 h-3 mr-1" /> Retry onboarding
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-between items-center mt-4">
              <Button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} size="sm" className="bg-gold-500 text-brown-950 hover:bg-gold-600">Previous</Button>
              <span className="text-cream-300 text-sm">{total} total</span>
              <Button onClick={() => setPage((p) => (hasMore ? p + 1 : p))} disabled={!hasMore} size="sm" className="bg-gold-500 text-brown-950 hover:bg-gold-600">Next</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12">
            <Users className="h-16 w-16 text-brown-800 mb-4" />
            <p className="text-cream-300 text-lg">No customers found</p>
          </div>
        )}
      </div>
    </div>
  );
}
