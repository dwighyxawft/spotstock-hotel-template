"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus } from "lucide-react";
import { toast } from "sonner";

interface Room {
  id: string;
  name: string;
  price: number;
  capacity: number;
}

export default function ManualReservationPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [formData, setFormData] = useState({
    roomId: "",
    guestName: "",
    guestEmail: "",
    guestPhone: "",
    checkInDate: "",
    checkOutDate: "",
    numberOfGuests: "1",
  });

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const response = await fetch("/api/rooms", { credentials: "include" });
        if (!response.ok) throw new Error("Failed to fetch rooms");
        const data = await response.json();
        setRooms(data.rooms || []);
      } catch (error) {
        toast.error("Failed to load rooms");
      }
    };
    fetchRooms();
  }, []);

  const selectedRoom = rooms.find(r => r.id === formData.roomId);
  const computedPrice = (() => {
    if (!selectedRoom || !formData.checkInDate || !formData.checkOutDate) return 0;
    const checkIn = new Date(formData.checkInDate);
    const checkOut = new Date(formData.checkOutDate);
    const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
    return nights > 0 ? nights * selectedRoom.price : 0;
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.roomId) {
      toast.error("Please select a room");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/reservation/manual", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: formData.roomId,
          guestName: formData.guestName,
          guestEmail: formData.guestEmail,
          guestPhone: formData.guestPhone,
          checkInDate: formData.checkInDate,
          checkOutDate: formData.checkOutDate,
          numberOfGuests: Number(formData.numberOfGuests),
          totalPrice: computedPrice,
          status: "confirmed",
          paymentStatus: "paid",
        }),
      });
      if (!response.ok) throw new Error("Failed to create reservation");
      toast.success("Reservation created successfully");
      router.push("/admin/reservations");
    } catch (error) {
      toast.error("Failed to create reservation");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-brown-950 p-8">
      <div className="space-y-8 max-w-2xl">
        <div className="flex items-center gap-4">
          <Link href="/admin/reservations">
            <Button variant="ghost" className="text-gold-500"><ArrowLeft className="h-5 w-5" /></Button>
          </Link>
          <div>
            <h1 className="text-4xl font-bold text-cream-100">Manual Booking</h1>
            <p className="text-cream-300 mt-2">Create a reservation manually — transaction will be marked as paid automatically</p>
          </div>
        </div>

        <Card className="bg-brown-900 border-brown-800">
          <CardHeader><CardTitle className="text-cream-100">Guest Information</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="text-cream-300 text-sm">Room</Label>
                <Select value={formData.roomId} onValueChange={(value) => setFormData({ ...formData, roomId: value })}>
                  <SelectTrigger className="bg-brown-950 border-brown-800 text-cream-100 mt-1">
                    <SelectValue placeholder="Select a room" />
                  </SelectTrigger>
                  <SelectContent className="bg-brown-900 border-brown-800">
                    {rooms.map((room) => (
                      <SelectItem key={room.id} value={room.id} className="text-cream-100">
                        {room.name} - &#8358;{room.price.toLocaleString()}/night ({room.capacity} guests)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-cream-300 text-sm">Guest Name</Label>
                <Input value={formData.guestName} onChange={(e) => setFormData({ ...formData, guestName: e.target.value })} required className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-cream-300 text-sm">Email</Label>
                  <Input type="email" value={formData.guestEmail} onChange={(e) => setFormData({ ...formData, guestEmail: e.target.value })} required className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
                </div>
                <div>
                  <Label className="text-cream-300 text-sm">Phone</Label>
                  <Input value={formData.guestPhone} onChange={(e) => setFormData({ ...formData, guestPhone: e.target.value })} className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-cream-300 text-sm">Check-in Date</Label>
                  <Input type="date" value={formData.checkInDate} onChange={(e) => setFormData({ ...formData, checkInDate: e.target.value })} required className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
                </div>
                <div>
                  <Label className="text-cream-300 text-sm">Check-out Date</Label>
                  <Input type="date" value={formData.checkOutDate} onChange={(e) => setFormData({ ...formData, checkOutDate: e.target.value })} required className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-cream-300 text-sm">Number of Guests</Label>
                  <Input type="number" value={formData.numberOfGuests} onChange={(e) => setFormData({ ...formData, numberOfGuests: e.target.value })} required className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
                </div>
                <div>
                  <Label className="text-cream-300 text-sm">Total Price (&#8358;)</Label>
                  <Input value={computedPrice.toLocaleString()} disabled className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
                </div>
              </div>
              <Button type="submit" disabled={saving} className="bg-gold-500 text-brown-950 hover:bg-gold-600 flex items-center gap-2">
                <Plus className="h-5 w-5" />{saving ? "Creating..." : "Create Reservation"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
