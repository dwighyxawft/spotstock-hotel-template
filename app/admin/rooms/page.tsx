"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader as Loader2, Bed, Plus } from "lucide-react";
import { toast } from "sonner";

interface Room {
  id: string;
  name: string;
  description?: string;
  price: number;
  capacity: number;
  images?: string[];
  available?: boolean;
}

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const response = await fetch("/api/rooms", { credentials: "include" });
        if (!response.ok) throw new Error("Failed to fetch rooms");
        const data = await response.json();
        setRooms(data.rooms || []);
      } catch (error) {
        toast.error("Failed to load rooms");
      } finally {
        setLoading(false);
      }
    };
    fetchRooms();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-brown-950">
        <Loader2 className="h-12 w-12 text-gold-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brown-950 p-8">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-cream-100">Rooms</h1>
            <p className="text-cream-300 mt-2">Manage your property rooms</p>
          </div>
          <Link href="/admin/rooms/create">
            <Button className="bg-gold-500 text-brown-950 hover:bg-gold-600 flex items-center gap-2">
              <Plus className="h-5 w-5" />Create Room
            </Button>
          </Link>
        </div>

        {rooms.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => (
              <Card key={room.id} className="bg-brown-900 border-brown-800 hover:border-gold-500 transition-colors overflow-hidden">
                <div className="h-48 bg-brown-950 flex items-center justify-center overflow-hidden">
                  {room.images?.[0] ? (
                    <img src={room.images[0]} alt={room.name} className="w-full h-full object-cover" />
                  ) : (
                    <Bed className="h-16 w-16 text-brown-800" />
                  )}
                </div>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-cream-100">{room.name}</CardTitle>
                    <span className={`text-xs px-2 py-1 rounded ${room.available !== false ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"}`}>
                      {room.available !== false ? "Available" : "Unavailable"}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold text-cream-100">&#8358;{room.price.toLocaleString()}</span>
                    <span className="text-cream-300">/night</span>
                  </div>
                  <p className="text-sm text-cream-300">{room.capacity} Guests</p>
                  <Link href={`/admin/rooms/${room.id}`} className="block">
                    <Button className="w-full bg-gold-500 text-brown-950 hover:bg-gold-600">View Details</Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12">
            <Bed className="h-16 w-16 text-brown-800 mb-4" />
            <p className="text-cream-300 text-lg mb-4">No rooms created yet</p>
            <Link href="/admin/rooms/create">
              <Button className="bg-gold-500 text-brown-950 hover:bg-gold-600">Create First Room</Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
