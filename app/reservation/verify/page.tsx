"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Loader as Loader2, CircleCheck as CheckCircle, Circle as XCircle } from "lucide-react";

function VerifyContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const reference = searchParams.get("reference");
  const orderType = searchParams.get("type");
  const orderId = searchParams.get("orderId");
  const [status, setStatus] = useState<"loading" | "success" | "failed">("loading");
  const [reservationId, setReservationId] = useState<string | null>(null);
  const [customOrderId, setCustomOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (!reference) {
      setStatus("failed");
      return;
    }

    const verify = async () => {
      try {
        const params = new URLSearchParams({ reference });
        if (orderType) params.set("type", orderType);
        if (orderId) params.set("orderId", orderId);
        const res = await fetch(`/api/transaction/verify?${params.toString()}`);
        const data = await res.json();

        if (data.verified) {
          setStatus("success");
          setReservationId(data.reservationId || null);
          setCustomOrderId(data.customOrderId || data.orderId || null);
        } else {
          setStatus("failed");
        }
      } catch (error) {
        setStatus("failed");
      }
    };

    verify();
  }, [reference, orderType, orderId]);

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-brown-950 flex items-center justify-center px-4">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 text-gold-500 animate-spin mx-auto" />
          <h1 className="text-2xl font-bold text-cream-100">Verifying Payment...</h1>
          <p className="text-cream-300">Please wait while we confirm your payment.</p>
        </div>
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div className="min-h-screen bg-brown-950 flex items-center justify-center px-4">
        <div className="text-center space-y-4 max-w-md">
          <XCircle className="h-16 w-16 text-red-500 mx-auto" />
          <h1 className="text-2xl font-bold text-cream-100">Payment Verification Failed</h1>
          <p className="text-cream-300">We could not verify your payment. If you believe this is an error, please contact us.</p>
          <Link href="/">
            <Button className="bg-gold-500 text-brown-950 hover:bg-gold-600">Back to Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  const isCustomOrder = orderType === "custom-order" || customOrderId;

  return (
    <div className="min-h-screen bg-brown-950 flex items-center justify-center px-4">
      <div className="text-center space-y-4 max-w-md">
        <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
        <h1 className="text-2xl font-bold text-cream-100">Payment Successful!</h1>
        {isCustomOrder ? (
          <>
            <p className="text-cream-300">Your custom order has been confirmed. Thank you for ordering from De Crab Hotel & Suites Open Kitchen.</p>
            {customOrderId ? (
              <Button onClick={() => router.push(`/open-kitchen/${customOrderId}`)} className="bg-gold-500 text-brown-950 hover:bg-gold-600">
                View Your Order
              </Button>
            ) : (
              <Link href="/open-kitchen">
                <Button className="bg-gold-500 text-brown-950 hover:bg-gold-600">Back to Open Kitchen</Button>
              </Link>
            )}
          </>
        ) : (
          <>
            <p className="text-cream-300">Your reservation has been confirmed. Thank you for booking with De Crab Hotel & Suites.</p>
            {reservationId ? (
              <Button onClick={() => router.push(`/reservation/${reservationId}`)} className="bg-gold-500 text-brown-950 hover:bg-gold-600">
                View Reservation
              </Button>
            ) : (
              <Link href="/">
                <Button className="bg-gold-500 text-brown-950 hover:bg-gold-600">Back to Home</Button>
              </Link>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-brown-950 flex items-center justify-center">
        <Loader2 className="h-12 w-12 text-gold-500 animate-spin" />
      </div>
    }>
      <VerifyContent />
    </Suspense>
  );
}
