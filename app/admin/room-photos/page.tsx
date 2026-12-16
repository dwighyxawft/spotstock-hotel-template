"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ImagePlus, Trash2, X, Loader as Loader2, Image as ImageIcon } from "lucide-react";

interface RoomMedia {
  id: number;
  name: string;
  images: string[];
}

export default function RoomPhotosPage() {
  const [rooms, setRooms] = useState<RoomMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeRoom, setActiveRoom] = useState<RoomMedia | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function fetchRooms() {
    try {
      const response = await fetch("/api/room-type-media", { credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to load rooms");
      setRooms(data.rooms || []);
      setLoadError("");
    } catch (error: any) {
      setLoadError(error?.message || "Could not load rooms. Please try again shortly.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchRooms();
  }, []);

  async function handleUpload(file: File) {
    if (!activeRoom) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("roomTypeId", String(activeRoom.id));
      formData.append("image", file);
      const response = await fetch("/api/room-type-media", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Upload failed");
      const images = data.images || [];
      setActiveRoom({ ...activeRoom, images });
      setRooms((prev) => prev.map((r) => (r.id === activeRoom.id ? { ...r, images } : r)));
      toast.success("Photo added");
    } catch (error: any) {
      toast.error(error.message || "Failed to upload photo");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleRemove(imageUrl: string) {
    if (!activeRoom) return;
    try {
      const response = await fetch("/api/room-type-media", {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomTypeId: activeRoom.id, imageUrl }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to remove photo");
      const images = data.images || [];
      setActiveRoom({ ...activeRoom, images });
      setRooms((prev) => prev.map((r) => (r.id === activeRoom.id ? { ...r, images } : r)));
      toast.success("Photo removed");
    } catch (error: any) {
      toast.error(error.message || "Failed to remove photo");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-10 w-10 text-gold-500 animate-spin" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="p-4 md:p-8">
        <Card className="bg-brown-900 border-brown-800">
          <CardContent className="p-8 text-center">
            <ImageIcon className="w-10 h-10 text-gold-500 mx-auto mb-4" />
            <p className="text-cream-300">{loadError}</p>
            <Button onClick={fetchRooms} variant="outline" className="mt-4 border-brown-800 text-cream-300">
              Try again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-cream-100">Room photos</h1>
        <p className="text-cream-400 text-sm mt-1">
          Upload photos for each room type. These photos appear on the public rooms pages.
        </p>
      </div>

      {rooms.length === 0 ? (
        <Card className="bg-brown-900 border-brown-800">
          <CardContent className="p-8 text-center text-cream-300">
            No rooms are published in the hotel system yet. Photos can be added once rooms appear.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rooms.map((room) => (
            <Card key={room.id} className="bg-brown-900 border-brown-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-cream-100 text-base">{room.name}</CardTitle>
                <CardDescription className="text-cream-400 text-xs">
                  {room.images.length} photo{room.images.length === 1 ? "" : "s"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-2 mb-4 min-h-[72px]">
                  {room.images.length === 0 ? (
                    <div className="col-span-3 flex items-center justify-center rounded-lg border border-dashed border-brown-800 p-4 text-cream-500 text-xs">
                      No photos yet
                    </div>
                  ) : (
                    room.images.map((img) => (
                      <div key={img} className="relative aspect-square rounded-lg overflow-hidden border border-brown-800">
                        <img src={img} alt={room.name} className="w-full h-full object-cover" />
                      </div>
                    ))
                  )}
                </div>
                <Button
                  onClick={() => setActiveRoom(room)}
                  variant="outline"
                  size="sm"
                  className="w-full border-brown-800 text-cream-300 hover:bg-brown-800"
                >
                  <ImagePlus className="w-4 h-4 mr-2" /> Manage photos
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!activeRoom} onOpenChange={(open) => !open && setActiveRoom(null)}>
        <DialogContent className="bg-brown-900 border-brown-800 max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-cream-100">{activeRoom?.name} — photos</DialogTitle>
            <DialogDescription className="text-cream-400">
              The first photo is used as the room's cover image on the website.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {activeRoom?.images.map((img) => (
              <div key={img} className="relative aspect-square rounded-lg overflow-hidden border border-brown-800 group">
                <img src={img} alt={activeRoom.name} className="w-full h-full object-cover" />
                <button
                  onClick={() => handleRemove(img)}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-red-600/90 text-white opacity-90 hover:opacity-100 transition-opacity"
                  title="Remove photo"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4">
            <Input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
              }}
              className="bg-brown-950 border-brown-800 text-cream-100"
            />
            {uploading && (
              <p className="text-cream-400 text-sm mt-2 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Uploading...
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
