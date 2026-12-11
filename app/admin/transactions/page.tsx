"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Loader as Loader2, CreditCard, ArrowLeft, Eye, RotateCcw, CircleCheck as CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface Transaction {
  id: string;
  reservationId: string;
  amount: number;
  paymentMethod: string;
  transactionReference: string;
  status: string;
  createdAt: string;
}

const statusOptions = ["pending", "paid", "failed", "refunded"];

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500/20 text-yellow-300",
  paid: "bg-green-500/20 text-green-300",
  failed: "bg-red-500/20 text-red-300",
  refunded: "bg-red-500/20 text-red-300",
};

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmPaidTx, setConfirmPaidTx] = useState<Transaction | null>(null);
  const [confirmingPaid, setConfirmingPaid] = useState(false);
  const [refunding, setRefunding] = useState<string | null>(null);

  useEffect(() => {
    fetchTransactions();
  }, []);

  async function fetchTransactions() {
    try {
      const response = await fetch("/api/transaction", { credentials: "include" });
      if (!response.ok) throw new Error("Failed to fetch");
      const data = await response.json();
      setTransactions(data.transactions || []);
    } catch (error) {
      toast.error("Failed to load transactions");
    } finally {
      setLoading(false);
    }
  }

  const handleConfirmPaid = async () => {
    if (!confirmPaidTx) return;
    setConfirmingPaid(true);
    try {
      const response = await fetch(`/api/transaction/${confirmPaidTx.id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "paid" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to confirm");
      setTransactions(prev => prev.map(t => t.id === confirmPaidTx.id ? { ...t, status: "paid" } : t));
      toast.success("Transaction confirmed as paid. Check-in token sent to guest.");
      setConfirmPaidTx(null);
    } catch (error: any) {
      toast.error(error.message || "Failed to confirm transaction");
    } finally {
      setConfirmingPaid(false);
    }
  };

  const handleRefund = async (txId: string) => {
    if (!confirm("Refund this transaction?")) return;
    setRefunding(txId);
    try {
      const response = await fetch(`/api/transaction/refund/${txId}`, {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Refund failed");
      setTransactions(prev => prev.map(t => t.id === txId ? { ...t, status: "refunded" } : t));
      toast.success("Transaction refunded successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to refund transaction");
    } finally {
      setRefunding(null);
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
    <div className="p-4 md:p-8">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-4xl font-bold text-cream-100">Transactions</h1>
          <p className="text-cream-300 mt-2 text-sm md:text-base">View and manage all payment transactions. Confirming a transaction as paid will send a check-in token to the guest.</p>
        </div>

        {transactions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brown-800">
                  <th className="text-left text-cream-200 font-semibold p-3">Reference</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Amount</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Method</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Status</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Date</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Actions</th>
                  <th className="text-left text-cream-200 font-semibold p-3">Reservation</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id} className="border-b border-brown-800 hover:bg-brown-900">
                    <td className="text-cream-100 p-3 font-mono">{tx.transactionReference || tx.id.slice(0, 8)}</td>
                    <td className="text-cream-100 p-3">&#8358;{tx.amount.toLocaleString()}</td>
                    <td className="text-cream-300 p-3 capitalize">{tx.paymentMethod || "N/A"}</td>
                    <td className="p-3">
                      <span className={`text-xs px-2 py-1 rounded capitalize ${statusColors[tx.status] || "bg-gray-500/20 text-gray-300"}`}>
                        {tx.status}
                      </span>
                    </td>
                    <td className="text-cream-300 p-3">{new Date(tx.createdAt).toLocaleDateString()}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        {tx.status === "pending" && (
                          <Button onClick={() => setConfirmPaidTx(tx)} size="sm" className="bg-green-600 hover:bg-green-700 text-white h-8">
                            <CheckCircle2 className="w-3 h-3 mr-1" /> Confirm Paid
                          </Button>
                        )}
                        {tx.status === "paid" && (
                          <Button onClick={() => handleRefund(tx.id)} disabled={refunding === tx.id} size="sm" variant="outline" className="border-red-800 text-red-300 hover:bg-red-900/20 h-8">
                            <RotateCcw className="w-3 h-3 mr-1" />
                            {refunding === tx.id ? "Refunding..." : "Refund"}
                          </Button>
                        )}
                      </div>
                    </td>
                    <td className="p-3">
                      {tx.reservationId && (
                        <Link href={`/admin/reservations/${tx.reservationId}`}>
                          <Button size="sm" variant="outline" className="border-brown-800 text-gold-500 flex items-center gap-1 h-8">
                            <Eye className="w-3 h-3" /> View
                          </Button>
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12">
            <CreditCard className="h-16 w-16 text-brown-800 mb-4" />
            <p className="text-cream-300 text-lg">No transactions yet</p>
          </div>
        )}
      </div>

      {/* Confirm Paid Modal */}
      <Dialog open={!!confirmPaidTx} onOpenChange={(open) => !open && setConfirmPaidTx(null)}>
        <DialogContent className="bg-brown-900 border-brown-800">
          <DialogHeader>
            <DialogTitle className="text-cream-100">Confirm Transaction as Paid</DialogTitle>
            <DialogDescription className="text-cream-300">
              You are about to confirm that this transaction has been paid. This will move the linked reservation to "Paid (Not Checked In)" and send a check-in token to the guest's email.
            </DialogDescription>
          </DialogHeader>
          {confirmPaidTx && (
            <div className="bg-brown-950 border border-brown-800 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-cream-300">Reference</span><span className="text-cream-100 font-mono">{confirmPaidTx.transactionReference || confirmPaidTx.id.slice(0, 8)}</span></div>
              <div className="flex justify-between"><span className="text-cream-300">Amount</span><span className="text-cream-100 font-semibold">&#8358;{confirmPaidTx.amount.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-cream-300">Method</span><span className="text-cream-100 capitalize">{confirmPaidTx.paymentMethod}</span></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmPaidTx(null)} className="border-brown-800 text-cream-300">Cancel</Button>
            <Button onClick={handleConfirmPaid} disabled={confirmingPaid} className="bg-green-600 hover:bg-green-700 text-white">
              {confirmingPaid ? "Confirming..." : "Confirm Paid"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
