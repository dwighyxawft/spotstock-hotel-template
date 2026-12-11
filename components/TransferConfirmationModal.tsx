"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CircleCheck as CheckCircle, Copy, Info, Loader as Loader2, MessageCircle, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { transferDetails } from "@/lib/transfer-details";

const WHATSAPP_PHONE = "2347080305347";
const COUNTDOWN_SECONDS = 5;

export interface TransferReservationData {
  roomId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfGuests: number;
  numAdults?: number;
  numChildren?: number;
}

export default function TransferConfirmationModal({
  isOpen,
  onClose,
  reservationData,
}: {
  isOpen: boolean;
  onClose: () => void;
  reservationData?: TransferReservationData | null;
}) {
  const router = useRouter();
  const [bankDetails, setBankDetails] = useState({
    acctName: "",
    acctNumber: "",
    bankName: "",
  });
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reservationId, setReservationId] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);

  const buildWhatsAppUrl = useCallback(() => {
    const message = `Hello De Crab Hotel & Suites, I just made a bank transfer for my reservation${reservationId ? ` (Ref: ${reservationId})` : ""}. I'm sending my proof of payment now.`;
    return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
  }, [reservationId]);

  useEffect(() => {
    if (!confirmed) return;
    setCountdown(COUNTDOWN_SECONDS);
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          window.location.href = buildWhatsAppUrl();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [confirmed, buildWhatsAppUrl]);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const handleConfirm = async () => {
    if (!bankDetails.acctName || !bankDetails.acctNumber || !bankDetails.bankName) {
      toast.error("Please fill in all your bank details");
      return;
    }

    if (!reservationData) {
      toast.error("Missing reservation details. Please fill the booking form first.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reservation/bank-transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reservationData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit reservation");

      setReservationId(data.reservation?.id || null);
      setConfirmed(true);
      toast.success("Transfer confirmed. Your reservation has been submitted for verification.");
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setBankDetails({ acctName: "", acctNumber: "", bankName: "" });
    setConfirmed(false);
    setSubmitting(false);
    setReservationId(null);
    onClose();
  };

  const handleViewReservation = () => {
    handleClose();
    if (reservationId) {
      router.push(`/reservation/${reservationId}`);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-charcoal-950 border-charcoal-800 text-cream-100 max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-cream-100">
            Bank Transfer Details
          </DialogTitle>
        </DialogHeader>

        {!confirmed ? (
          <>
            {/* Company Bank Details */}
            <div className="bg-charcoal-900 rounded-lg p-5 border border-charcoal-800 mb-6">
              <h3 className="text-lg font-semibold text-cream-100 mb-4">
                Transfer to this account
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-cream-400 text-sm">Account Name</p>
                    <p className="text-cream-100 font-medium">
                      {transferDetails.accountName}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        transferDetails.accountName,
                        "Account name"
                      )
                    }
                    className="text-gold-500 hover:text-gold-400 transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-cream-400 text-sm">Account Number</p>
                    <p className="text-cream-100 font-medium">
                      {transferDetails.accountNumber}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        transferDetails.accountNumber,
                        "Account number"
                      )
                    }
                    className="text-gold-500 hover:text-gold-400 transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-cream-400 text-sm">Bank</p>
                    <p className="text-cream-100 font-medium">
                      {transferDetails.bankName}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      copyToClipboard(transferDetails.bankName, "Bank name")
                    }
                    className="text-gold-500 hover:text-gold-400 transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Transfer Instructions */}
            <div className="bg-charcoal-900 rounded-lg p-5 border border-charcoal-800 mb-6">
              <h3 className="text-lg font-semibold text-cream-100 mb-4 flex items-center gap-2">
                <Info className="w-5 h-5 text-gold-500" />
                Instructions
              </h3>
              <ol className="list-decimal list-inside space-y-2 text-cream-400 text-sm">
                {transferDetails.instructions.map((instruction, index) => (
                  <li key={index}>{instruction}</li>
                ))}
              </ol>
            </div>

            {/* User Bank Details Form */}
            <div className="bg-charcoal-900 rounded-lg p-5 border border-charcoal-800 mb-6">
              <h3 className="text-lg font-semibold text-cream-100 mb-4">
                Your bank details
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-cream-200 mb-2 text-sm font-medium">
                    Account Name
                  </label>
                  <Input
                    type="text"
                    placeholder="Enter your account name"
                    value={bankDetails.acctName}
                    onChange={(e) =>
                      setBankDetails({ ...bankDetails, acctName: e.target.value })
                    }
                    className="bg-charcoal-950 border-charcoal-700 text-cream-100"
                  />
                </div>
                <div>
                  <label className="block text-cream-200 mb-2 text-sm font-medium">
                    Account Number
                  </label>
                  <Input
                    type="text"
                    placeholder="Enter your account number"
                    value={bankDetails.acctNumber}
                    onChange={(e) =>
                      setBankDetails({
                        ...bankDetails,
                        acctNumber: e.target.value,
                      })
                    }
                    className="bg-charcoal-950 border-charcoal-700 text-cream-100"
                  />
                </div>
                <div>
                  <label className="block text-cream-200 mb-2 text-sm font-medium">
                    Bank Name
                  </label>
                  <Input
                    type="text"
                    placeholder="Enter your bank name"
                    value={bankDetails.bankName}
                    onChange={(e) =>
                      setBankDetails({ ...bankDetails, bankName: e.target.value })
                    }
                    className="bg-charcoal-950 border-charcoal-700 text-cream-100"
                  />
                </div>
              </div>
            </div>

            <Button
              onClick={handleConfirm}
              disabled={submitting}
              className="w-full btn-gold py-4 text-lg"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5 mr-2" />
                  Confirm Transfer Made
                </>
              )}
            </Button>
          </>
        ) : (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-green-500" />
            </div>
            <h3 className="text-xl font-bold text-cream-100 mb-2">
              Transfer Confirmed!
            </h3>
            <p className="text-cream-400 mb-6">
              Your reservation has been submitted. To complete your booking,
              please send your proof of payment to our WhatsApp line below.
            </p>

            <div className="bg-charcoal-900 rounded-lg p-5 border border-charcoal-800 mb-6 text-left">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
                  <MessageCircle className="w-5 h-5 text-green-500" />
                </div>
                <div>
                  <p className="text-cream-100 font-semibold text-sm">
                    Send proof of payment
                  </p>
                  <p className="text-cream-400 text-xs">
                    WhatsApp us your transfer receipt
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between bg-charcoal-950 rounded-lg p-3 border border-charcoal-800">
                <span className="text-gold-400 font-medium text-sm">
                  +{WHATSAPP_PHONE}
                </span>
                <button
                  onClick={() => copyToClipboard(`+${WHATSAPP_PHONE}`, "WhatsApp number")}
                  className="text-gold-500 hover:text-gold-400 transition-colors"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-gold-500/10 rounded-lg p-4 border border-gold-500/30 mb-6">
              <p className="text-gold-400 font-bold text-2xl mb-1">
                Redirecting in {countdown}s
              </p>
              <p className="text-cream-400 text-sm">
                You will be redirected to WhatsApp automatically. Please send
                your proof of payment there to confirm your reservation.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                onClick={() => { window.location.href = buildWhatsAppUrl(); }}
                className="bg-green-600 hover:bg-green-700 text-white px-8 py-3"
              >
                <ExternalLink className="w-4 h-4 mr-2" />
                Open WhatsApp Now
              </Button>
              <Button
                onClick={handleViewReservation}
                className="btn-gold px-8 py-3"
              >
                View Reservation
              </Button>
              <Button
                onClick={handleClose}
                variant="outline"
                className="border-charcoal-700 text-cream-300 hover:bg-charcoal-800 px-8 py-3"
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
