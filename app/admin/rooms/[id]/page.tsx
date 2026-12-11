"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious,
} from "@/components/ui/carousel";
import {
  ArrowLeft, Trash, BedDouble, Users, Pencil, Image as ImageIcon, X, Loader as Loader2,
} from "lucide-react";
import { toast } from "sonner";

interface Room {
  id: string;
  name: string;
  description?: string;
  experienceDescription?: string;
  bedType?: string;
  price: number;
  capacity: number;
  guestsAllowed?: number;
  availableCount?: number;
  images?: string[];
  amenities?: string[];
  features?: string[];
  available?: boolean;
}

interface Reservation {
  id: string;
  guestName: string;
  guestEmail: string;
  checkInDate: string;
  checkOutDate: string;
  status: string;
  totalPrice: number;
  numberOfGuests: number;
  paymentStatus?: string;
}

async function compressImage(file: File, maxWidth = 1280, quality = 0.7): Promise<File> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      let width = img.width;
      let height = img.height;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(img, 0, 0, width, height);
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }));
        } else {
          resolve(file);
        }
      }, "image/jpeg", quality);
    };
    img.onerror = () => resolve(file);
    img.src = URL.createObjectURL(file);
  });
}

export default function RoomDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Edit details modal
  const [editDetailsOpen, setEditDetailsOpen] = useState(false);
  const [editData, setEditData] = useState<Partial<Room>>({});
  const [savingDetails, setSavingDetails] = useState(false);

  // Edit all images modal
  const [editAllImagesOpen, setEditAllImagesOpen] = useState(false);
  const [newImageFiles, setNewImageFiles] = useState<File[]>([]);
  const [newImagePreviews, setNewImagePreviews] = useState<string[]>([]);
  const [savingAllImages, setSavingAllImages] = useState(false);
  const allImagesInputRef = useRef<HTMLInputElement>(null);

  // Edit single image modal
  const [editSingleImageOpen, setEditSingleImageOpen] = useState(false);
  const [singleImageTarget, setSingleImageTarget] = useState<string>("");
  const [singleImageFile, setSingleImageFile] = useState<File | null>(null);
  const [singleImagePreview, setSingleImagePreview] = useState<string | null>(null);
  const [savingSingleImage, setSavingSingleImage] = useState(false);
  const singleImageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchRoom();
  }, [id]);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/reservation/room/${id}`, { credentials: "include" })
      .then((r) => r.json())
      .then((data) => setReservations(data.reservations || []))
      .catch(() => {});
  }, [id]);

  async function fetchRoom() {
    try {
      const response = await fetch(`/api/rooms/${id}`, { credentials: "include" });
      if (!response.ok) throw new Error("Failed to fetch room");
      const data = await response.json();
      setRoom(data.room);
    } catch (error) {
      toast.error("Failed to load room details");
    } finally {
      setLoading(false);
    }
  }

  const openEditDetails = () => {
    if (!room) return;
    setEditData({
      name: room.name,
      description: room.description,
      experienceDescription: room.experienceDescription,
      bedType: room.bedType,
      price: room.price,
      capacity: room.capacity,
      availableCount: room.availableCount,
    });
    setEditDetailsOpen(true);
  };

  const handleSaveDetails = async () => {
    setSavingDetails(true);
    try {
      const response = await fetch(`/api/rooms/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editData.name,
          description: editData.description,
          experienceDescription: editData.experienceDescription,
          bedType: editData.bedType,
          price: Number(editData.price),
          capacity: Number(editData.capacity),
          availableCount: Number(editData.availableCount),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to update");
      setRoom(data.room);
      setEditDetailsOpen(false);
      toast.success("Room details updated");
    } catch (error: any) {
      toast.error(error.message || "Failed to update room");
    } finally {
      setSavingDetails(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this room? This action cannot be undone.")) return;
    try {
      const response = await fetch(`/api/rooms/${id}`, { method: "DELETE", credentials: "include" });
      if (!response.ok) throw new Error("Failed to delete room");
      toast.success("Room deleted successfully");
      router.push("/admin/rooms");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete room");
    }
  };

  // All images modal handlers
  const handleAllImagesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const compressed: File[] = [];
    for (const file of files) {
      const cf = await compressImage(file);
      compressed.push(cf);
    }
    setNewImageFiles(prev => [...prev, ...compressed]);
    setNewImagePreviews(prev => [...prev, ...compressed.map(f => URL.createObjectURL(f))]);
  };

  const removeNewImage = (index: number) => {
    setNewImageFiles(prev => prev.filter((_, i) => i !== index));
    setNewImagePreviews(prev => prev.filter((_, i) => i !== index));
    if (allImagesInputRef.current) allImagesInputRef.current.value = "";
  };

  const openEditAllImages = () => {
    setNewImageFiles([]);
    setNewImagePreviews([]);
    setEditAllImagesOpen(true);
  };

  const handleSaveAllImages = async () => {
    if (newImageFiles.length < 3) {
      toast.error("Please select at least 3 images");
      return;
    }
    if (newImageFiles.length > 5) {
      toast.error("Maximum 5 images allowed");
      return;
    }
    setSavingAllImages(true);
    try {
      const formData = new FormData();
      newImageFiles.forEach(file => formData.append("images", file));
      const response = await fetch(`/api/rooms/images/${id}`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to update images");
      await fetchRoom();
      setEditAllImagesOpen(false);
      toast.success("Room images updated");
    } catch (error: any) {
      toast.error(error.message || "Failed to update images");
    } finally {
      setSavingAllImages(false);
    }
  };

  // Single image modal handlers
  const openEditSingleImage = (imageUrl: string) => {
    setSingleImageTarget(imageUrl);
    setSingleImageFile(null);
    setSingleImagePreview(null);
    setEditSingleImageOpen(true);
  };

  const handleSingleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSingleImageFile(file);
      setSingleImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSaveSingleImage = async () => {
    if (!singleImageFile || !singleImageTarget) return;
    setSavingSingleImage(true);
    try {
      const compressed = await compressImage(singleImageFile);
      const formData = new FormData();
      formData.append("imageUrl", singleImageTarget);
      formData.append("image", compressed);
      const response = await fetch(`/api/rooms/image/${id}`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to update image");
      await fetchRoom();
      setEditSingleImageOpen(false);
      toast.success("Image updated");
    } catch (error: any) {
      toast.error(error.message || "Failed to update image");
    } finally {
      setSavingSingleImage(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-brown-950">
        <Loader2 className="h-12 w-12 text-gold-500 animate-spin" />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-brown-950 p-4 md:p-8">
        <p className="text-cream-300">Room not found</p>
      </div>
    );
  }

  const totalPages = Math.ceil(reservations.length / pageSize);
  const paginatedReservations = reservations.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="min-h-screen bg-brown-950 p-4 md:p-8">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4 flex-wrap">
          <Link href="/admin/rooms">
            <Button variant="ghost" className="text-gold-500"><ArrowLeft className="h-5 w-5" /></Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl md:text-4xl font-bold text-cream-100">{room.name}</h1>
            <p className="text-cream-300 mt-2 text-sm md:text-base">Room Details & Management</p>
          </div>
          <Button onClick={handleDelete} variant="destructive" className="flex items-center gap-2">
            <Trash className="h-4 w-4" />Delete Room
          </Button>
        </div>

        {/* Room Details + Image Carousel */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Image Carousel */}
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-cream-100">Room Images</CardTitle>
                <Button onClick={openEditAllImages} variant="outline" size="sm" className="border-brown-800 text-cream-300 flex items-center gap-1">
                  <ImageIcon className="h-3 w-3" />Replace All
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {room.images && room.images.length > 0 ? (
                <Carousel className="w-full">
                  <CarouselContent>
                    {room.images.map((img, idx) => (
                      <CarouselItem key={idx}>
                        <div className="group relative aspect-video bg-brown-950 rounded-lg overflow-hidden">
                          <img src={img} alt={`${room.name} ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            onClick={() => openEditSingleImage(img)}
                            className="absolute inset-0 bg-brown-950/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                          >
                            <span className="flex items-center gap-2 text-cream-100 bg-gold-500 text-brown-950 px-4 py-2 rounded-lg font-medium">
                              <Pencil className="w-4 h-4" />Edit This Image
                            </span>
                          </button>
                        </div>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                  {room.images.length > 1 && (
                    <>
                      <CarouselPrevious className="text-gold-500" />
                      <CarouselNext className="text-gold-500" />
                    </>
                  )}
                </Carousel>
              ) : (
                <div className="flex flex-col items-center justify-center py-12">
                  <ImageIcon className="h-16 w-16 text-brown-800 mb-4" />
                  <p className="text-cream-300">No images uploaded</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Room Details */}
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-cream-100">Room Details</CardTitle>
                <Button onClick={openEditDetails} variant="outline" size="sm" className="border-brown-800 text-cream-300 flex items-center gap-1">
                  <Pencil className="h-3 w-3" />Edit Details
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-brown-950 rounded-lg p-3 text-center border border-brown-800">
                  <BedDouble className="w-5 h-5 text-gold-500 mx-auto mb-1" />
                  <p className="text-cream-300 text-xs">Bed Type</p>
                  <p className="text-cream-100 font-semibold text-sm">{room.bedType || "Standard"}</p>
                </div>
                <div className="bg-brown-950 rounded-lg p-3 text-center border border-brown-800">
                  <Users className="w-5 h-5 text-gold-500 mx-auto mb-1" />
                  <p className="text-cream-300 text-xs">Guests Allowed</p>
                  <p className="text-cream-100 font-semibold text-sm">{room.guestsAllowed || room.capacity}</p>
                </div>
                <div className="bg-brown-950 rounded-lg p-3 text-center border border-brown-800">
                  <p className="text-gold-500 text-xl font-bold">{room.availableCount ?? 0}</p>
                  <p className="text-cream-300 text-xs mt-1">Available Count</p>
                </div>
                <div className="bg-brown-950 rounded-lg p-3 text-center border border-brown-800">
                  <p className="text-gold-500 text-xl font-bold">&#8358;{room.price.toLocaleString()}</p>
                  <p className="text-cream-300 text-xs mt-1">Per Night</p>
                </div>
              </div>

              <div>
                <h3 className="text-cream-100 text-sm font-semibold mb-1">Description</h3>
                <p className="text-cream-300 text-sm leading-relaxed">{room.description || "No description available."}</p>
              </div>

              {room.experienceDescription && (
                <div className="p-3 bg-brown-950 rounded-lg border border-brown-800">
                  <h3 className="text-gold-500 text-sm font-semibold uppercase tracking-wider mb-1">Experience Description</h3>
                  <p className="text-cream-300 leading-relaxed text-sm">{room.experienceDescription}</p>
                </div>
              )}

              {room.amenities && room.amenities.length > 0 && (
                <div>
                  <h3 className="text-cream-100 text-sm font-semibold mb-2">Amenities</h3>
                  <div className="flex flex-wrap gap-2">
                    {room.amenities.map((a, i) => (
                      <span key={i} className="text-xs px-3 py-1 rounded-full bg-brown-950 text-cream-200 border border-brown-800">{a}</span>
                    ))}
                  </div>
                </div>
              )}
              {room.features && room.features.length > 0 && (
                <div>
                  <h3 className="text-cream-100 text-sm font-semibold mb-2">Features</h3>
                  <div className="flex flex-wrap gap-2">
                    {room.features.map((f, i) => (
                      <span key={i} className="text-xs px-3 py-1 rounded-full bg-brown-950 text-cream-200 border border-brown-800">{f}</span>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Reservations */}
        <Card className="bg-brown-900 border-brown-800">
          <CardHeader><CardTitle className="text-cream-100">Reservations for This Room ({reservations.length})</CardTitle></CardHeader>
          <CardContent>
            {reservations.length > 0 ? (
              <>
                {/* Desktop table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-brown-800">
                        <th className="text-left text-cream-200 font-semibold p-3">Guest</th>
                        <th className="text-left text-cream-200 font-semibold p-3">Check-in</th>
                        <th className="text-left text-cream-200 font-semibold p-3">Check-out</th>
                        <th className="text-left text-cream-200 font-semibold p-3">Status</th>
                        <th className="text-left text-cream-200 font-semibold p-3">Payment</th>
                        <th className="text-left text-cream-200 font-semibold p-3">Amount</th>
                        <th className="text-left text-cream-200 font-semibold p-3">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedReservations.map((res) => (
                        <tr key={res.id} className="border-b border-brown-800 hover:bg-brown-950">
                          <td className="text-cream-100 p-3">{res.guestName}</td>
                          <td className="text-cream-300 p-3">{new Date(res.checkInDate).toLocaleDateString()}</td>
                          <td className="text-cream-300 p-3">{new Date(res.checkOutDate).toLocaleDateString()}</td>
                          <td className="p-3"><span className="text-xs px-2 py-1 rounded capitalize bg-brown-950 text-cream-200">{res.status.replace("_", " ")}</span></td>
                          <td className="p-3"><span className={`text-xs px-2 py-1 rounded ${res.paymentStatus === "paid" ? "bg-green-500/20 text-green-300" : "bg-yellow-500/20 text-yellow-300"}`}>{res.paymentStatus || "pending"}</span></td>
                          <td className="text-cream-100 p-3">&#8358;{res.totalPrice.toLocaleString()}</td>
                          <td className="p-3">
                            <Link href={`/admin/reservations/${res.id}`}>
                              <Button size="sm" variant="outline" className="border-brown-800 text-gold-500">View Details</Button>
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* Mobile cards */}
                <div className="md:hidden space-y-3">
                  {paginatedReservations.map((res) => (
                    <div key={res.id} className="bg-brown-950 border border-brown-800 rounded-lg p-4 space-y-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-cream-100 font-semibold">{res.guestName}</p>
                          <p className="text-cream-300 text-xs">{new Date(res.checkInDate).toLocaleDateString()} - {new Date(res.checkOutDate).toLocaleDateString()}</p>
                        </div>
                        <span className="text-gold-500 font-bold text-sm">&#8358;{res.totalPrice.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs px-2 py-1 rounded capitalize bg-brown-900 text-cream-200">{res.status.replace("_", " ")}</span>
                        <span className={`text-xs px-2 py-1 rounded ${res.paymentStatus === "paid" ? "bg-green-500/20 text-green-300" : "bg-yellow-500/20 text-yellow-300"}`}>{res.paymentStatus || "pending"}</span>
                        <Link href={`/admin/reservations/${res.id}`}>
                          <Button size="sm" variant="outline" className="border-brown-800 text-gold-500 ml-auto">View</Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-4">
                    <Button size="sm" variant="outline" disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)} className="border-brown-800 text-cream-300">Previous</Button>
                    <span className="text-cream-300 text-sm">Page {currentPage} of {totalPages}</span>
                    <Button size="sm" variant="outline" disabled={currentPage === totalPages} onClick={() => setCurrentPage(currentPage + 1)} className="border-brown-800 text-cream-300">Next</Button>
                  </div>
                )}
              </>
            ) : (
              <p className="text-cream-300 text-center py-8">No reservations for this room yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit Details Modal */}
      <Dialog open={editDetailsOpen} onOpenChange={setEditDetailsOpen}>
        <DialogContent className="bg-brown-900 border-brown-800 max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-cream-100">Edit Room Details</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-cream-300 text-sm">Room Name</Label>
              <Input value={editData.name || ""} onChange={(e) => setEditData({ ...editData, name: e.target.value })} className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
            </div>
            <div>
              <Label className="text-cream-300 text-sm">Description</Label>
              <textarea value={editData.description || ""} onChange={(e) => setEditData({ ...editData, description: e.target.value })} className="w-full bg-brown-950 border border-brown-800 text-cream-100 rounded p-2 mt-1 min-h-[60px]" />
            </div>
            <div>
              <Label className="text-cream-300 text-sm">Experience Description</Label>
              <textarea value={editData.experienceDescription || ""} onChange={(e) => setEditData({ ...editData, experienceDescription: e.target.value })} className="w-full bg-brown-950 border border-brown-800 text-cream-100 rounded p-2 mt-1 min-h-[60px]" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-cream-300 text-sm">Price (&#8358;/night)</Label>
                <Input type="number" value={editData.price || 0} onChange={(e) => setEditData({ ...editData, price: Number(e.target.value) })} className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
              </div>
              <div>
                <Label className="text-cream-300 text-sm">Capacity</Label>
                <Input type="number" value={editData.capacity || 1} onChange={(e) => setEditData({ ...editData, capacity: Number(e.target.value) })} className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-cream-300 text-sm">Bed Type</Label>
                <Input value={editData.bedType || ""} onChange={(e) => setEditData({ ...editData, bedType: e.target.value })} className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
              </div>
              <div>
                <Label className="text-cream-300 text-sm">Available Count</Label>
                <Input type="number" value={editData.availableCount ?? 0} onChange={(e) => setEditData({ ...editData, availableCount: Number(e.target.value) })} min="0" className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDetailsOpen(false)} className="border-brown-800 text-cream-300">Cancel</Button>
            <Button onClick={handleSaveDetails} disabled={savingDetails} className="bg-gold-500 text-brown-950 hover:bg-gold-600">
              {savingDetails ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit All Images Modal */}
      <Dialog open={editAllImagesOpen} onOpenChange={setEditAllImagesOpen}>
        <DialogContent className="bg-brown-900 border-brown-800 max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-cream-100">Replace All Room Images</DialogTitle>
          </DialogHeader>
          <div>
            <p className="text-cream-300 text-sm mb-3">This will delete all current images and replace them with the new set. Select 3-5 images.</p>
            <input ref={allImagesInputRef} type="file" accept="image/*" multiple onChange={handleAllImagesChange} className="hidden" id="all-images-input" />
            <Button type="button" variant="outline" className="border-brown-800 text-cream-300 mb-3" onClick={() => allImagesInputRef.current?.click()}>
              <ImageIcon className="h-4 w-4 mr-2" />Choose Images
            </Button>
            <span className="text-cream-400 text-xs ml-2">{newImageFiles.length}/5 selected</span>
            {newImagePreviews.length > 0 && (
              <div className="flex flex-wrap gap-3 mt-3">
                {newImagePreviews.map((preview, index) => (
                  <div key={index} className="relative">
                    <img src={preview} alt={`Preview ${index + 1}`} className="h-20 w-20 object-cover rounded border border-brown-800" />
                    <button type="button" onClick={() => removeNewImage(index)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditAllImagesOpen(false)} className="border-brown-800 text-cream-300">Cancel</Button>
            <Button onClick={handleSaveAllImages} disabled={savingAllImages} className="bg-gold-500 text-brown-950 hover:bg-gold-600">
              {savingAllImages ? "Uploading..." : "Replace All Images"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Single Image Modal */}
      <Dialog open={editSingleImageOpen} onOpenChange={setEditSingleImageOpen}>
        <DialogContent className="bg-brown-900 border-brown-800 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-cream-100">Edit Single Image</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-cream-300 text-sm block mb-2">Current Image</Label>
              {singleImageTarget && (
                <img src={singleImageTarget} alt="Current" className="w-full h-40 object-cover rounded border border-brown-800" />
              )}
            </div>
            <div>
              <Label className="text-cream-300 text-sm block mb-2">New Image</Label>
              <input ref={singleImageInputRef} type="file" accept="image/*" onChange={handleSingleImageChange} className="hidden" id="single-image-input" />
              <Button type="button" variant="outline" className="border-brown-800 text-cream-300" onClick={() => singleImageInputRef.current?.click()}>
                <ImageIcon className="h-4 w-4 mr-2" />Choose New Image
              </Button>
              {singleImagePreview && (
                <img src={singleImagePreview} alt="New preview" className="w-full h-40 object-cover rounded border border-brown-800 mt-3" />
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditSingleImageOpen(false)} className="border-brown-800 text-cream-300">Cancel</Button>
            <Button onClick={handleSaveSingleImage} disabled={savingSingleImage || !singleImageFile} className="bg-gold-500 text-brown-950 hover:bg-gold-600">
              {savingSingleImage ? "Uploading..." : "Update Image"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
