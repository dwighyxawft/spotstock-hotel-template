"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Plus, Image as ImageIcon, X } from "lucide-react";
import { toast } from "sonner";

interface Amenity { id: string; name: string; }
interface Feature { id: string; name: string; }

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

export default function CreateRoomPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    experienceDescription: "",
    bedType: "Standard",
    price: "",
    capacity: "2",
    availableCount: "1",
  });
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [amenitiesRes, featuresRes] = await Promise.all([
          fetch("/api/amenities", { credentials: "include" }),
          fetch("/api/features", { credentials: "include" }),
        ]);
        const amenitiesData = await amenitiesRes.json();
        const featuresData = await featuresRes.json();
        setAmenities(amenitiesData.amenities || []);
        setFeatures(featuresData.features || []);
      } catch (error) {
        toast.error("Failed to load amenities and features");
      }
    };
    fetchData();
  }, []);

  const handleImagesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const compressed: File[] = [];
    for (const file of files) {
      const cf = await compressImage(file);
      compressed.push(cf);
    }
    setImageFiles(prev => [...prev, ...compressed]);
    setImagePreviews(prev => [...prev, ...compressed.map(f => URL.createObjectURL(f))]);
  };

  const removeImage = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const toggleAmenity = (name: string) => {
    setSelectedAmenities(prev => prev.includes(name) ? prev.filter(a => a !== name) : [...prev, name]);
  };

  const toggleFeature = (id: string) => {
    setSelectedFeatures(prev => prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (imageFiles.length < 3) {
      toast.error("Please select at least 3 room images");
      return;
    }
    if (imageFiles.length > 5) {
      toast.error("Maximum 5 images allowed");
      return;
    }
    setSaving(true);
    try {
      const uploadData = new FormData();
      uploadData.append("name", formData.name);
      uploadData.append("description", formData.description);
      uploadData.append("experienceDescription", formData.experienceDescription);
      uploadData.append("bedType", formData.bedType);
      uploadData.append("price", formData.price);
      uploadData.append("capacity", formData.capacity);
      uploadData.append("availableCount", formData.availableCount);
      uploadData.append("amenities", JSON.stringify(selectedAmenities));
      uploadData.append("featureIds", JSON.stringify(selectedFeatures));
      imageFiles.forEach(file => uploadData.append("images", file));

      const response = await fetch("/api/rooms", {
        method: "POST",
        credentials: "include",
        body: uploadData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to create room");
      toast.success("Room created successfully");
      router.push("/admin/rooms");
    } catch (error: any) {
      toast.error(error.message || "Failed to create room");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-brown-950 p-4 md:p-8">
      <div className="space-y-6 max-w-2xl">
        <div className="flex items-center gap-4">
          <Link href="/admin/rooms">
            <Button variant="ghost" className="text-gold-500"><ArrowLeft className="h-5 w-5" /></Button>
          </Link>
          <div>
            <h1 className="text-2xl md:text-4xl font-bold text-cream-100">Create Room</h1>
            <p className="text-cream-300 mt-2 text-sm md:text-base">Add a new room to your property</p>
          </div>
        </div>

        <Card className="bg-brown-900 border-brown-800">
          <CardHeader><CardTitle className="text-cream-100">Room Details</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label className="text-cream-300 text-sm">Room Name</Label>
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
              </div>
              <div>
                <Label className="text-cream-300 text-sm">Description</Label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full bg-brown-950 border border-brown-800 text-cream-100 rounded p-2 mt-1 min-h-[80px]" />
              </div>
              <div>
                <Label className="text-cream-300 text-sm">Experience Description</Label>
                <textarea value={formData.experienceDescription} onChange={(e) => setFormData({ ...formData, experienceDescription: e.target.value })} placeholder="Describe the experience of staying in this room..." className="w-full bg-brown-950 border border-brown-800 text-cream-100 rounded p-2 mt-1 min-h-[80px]" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-cream-300 text-sm">Price (&#8358;/night)</Label>
                  <Input type="number" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} required className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
                </div>
                <div>
                  <Label className="text-cream-300 text-sm">Capacity (guests)</Label>
                  <Input type="number" value={formData.capacity} onChange={(e) => setFormData({ ...formData, capacity: e.target.value })} required className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-cream-300 text-sm">Bed Type</Label>
                  <Input value={formData.bedType} onChange={(e) => setFormData({ ...formData, bedType: e.target.value })} placeholder="e.g. King, Queen, Twin" required className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
                </div>
                <div>
                  <Label className="text-cream-300 text-sm">Available Count</Label>
                  <Input type="number" value={formData.availableCount} onChange={(e) => setFormData({ ...formData, availableCount: e.target.value })} required min="0" className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
                </div>
              </div>

              <div>
                <Label className="text-cream-300 text-sm block mb-2">Room Images (Min 3, Max 5)</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImagesChange}
                  className="hidden"
                  id="room-images"
                />
                <Button type="button" variant="outline" className="border-brown-800 text-cream-300 mb-3" onClick={() => fileInputRef.current?.click()}>
                  <ImageIcon className="h-4 w-4 mr-2" />Choose Images
                </Button>
                <span className="text-cream-400 text-xs ml-2">{imageFiles.length}/5 selected</span>
                {imagePreviews.length > 0 && (
                  <div className="flex flex-wrap gap-3 mt-3">
                    {imagePreviews.map((preview, index) => (
                      <div key={index} className="relative">
                        <img src={preview} alt={`Preview ${index + 1}`} className="h-24 w-24 object-cover rounded border border-brown-800" />
                        <button type="button" onClick={() => removeImage(index)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1">
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {amenities.length > 0 && (
                <div>
                  <Label className="text-cream-300 text-sm block mb-2">Amenities</Label>
                  <div className="flex flex-wrap gap-3">
                    {amenities.map((amenity) => (
                      <div key={amenity.id} className="flex items-center gap-2">
                        <Checkbox
                          id={`amenity-${amenity.id}`}
                          checked={selectedAmenities.includes(amenity.name)}
                          onCheckedChange={() => toggleAmenity(amenity.name)}
                        />
                        <Label htmlFor={`amenity-${amenity.id}`} className="text-cream-300 text-sm cursor-pointer">{amenity.name}</Label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {features.length > 0 && (
                <div>
                  <Label className="text-cream-300 text-sm block mb-2">Features</Label>
                  <div className="flex flex-wrap gap-3">
                    {features.map((feature) => (
                      <div key={feature.id} className="flex items-center gap-2">
                        <Checkbox
                          id={`feature-${feature.id}`}
                          checked={selectedFeatures.includes(feature.id)}
                          onCheckedChange={() => toggleFeature(feature.id)}
                        />
                        <Label htmlFor={`feature-${feature.id}`} className="text-cream-300 text-sm cursor-pointer">{feature.name}</Label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Button type="submit" disabled={saving} className="bg-gold-500 text-brown-950 hover:bg-gold-600 flex items-center gap-2 w-full sm:w-auto">
                <Plus className="h-5 w-5" />{saving ? "Creating..." : "Create Room"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
