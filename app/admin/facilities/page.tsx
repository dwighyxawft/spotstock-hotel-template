"use client";

import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader as Loader2, Image as ImageIcon, Plus, X } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

interface Facility {
  id: string;
  name: string;
  description?: string;
  images?: string[];
  isActive?: boolean;
  isOpen?: boolean;
}

export default function FacilitiesPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [newFacility, setNewFacility] = useState({ name: "", description: "", isActive: true, isOpen: true });
  const [saving, setSaving] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchFacilities = async () => {
      try {
        const response = await fetch("/api/facilities", { credentials: "include" });
        if (!response.ok) throw new Error("Failed to fetch");
        const data = await response.json();
        setFacilities(data.facilities || []);
      } catch (error) {
        toast.error("Failed to load facilities");
      } finally {
        setLoading(false);
      }
    };
    fetchFacilities();
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("name", newFacility.name);
      formData.append("description", newFacility.description);
      formData.append("isActive", String(newFacility.isActive));
      formData.append("isOpen", String(newFacility.isOpen));
      if (imageFile) formData.append("image", imageFile);

      const response = await fetch("/api/facilities", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      if (!response.ok) throw new Error("Failed to create");
      const data = await response.json();
      setFacilities([...facilities, data.facility]);
      setNewFacility({ name: "", description: "", isActive: true, isOpen: true });
      clearImage();
      toast.success("Facility created");
    } catch (error) {
      toast.error("Failed to create facility");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this facility?")) return;
    try {
      await fetch(`/api/facilities/${id}`, { method: "DELETE", credentials: "include" });
      setFacilities(facilities.filter((f) => f.id !== id));
      toast.success("Facility deleted");
    } catch (error) {
      toast.error("Failed to delete");
    }
  };

  const handleToggle = async (id: string, field: "isActive" | "isOpen", current: boolean) => {
    try {
      const response = await fetch(`/api/facilities/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: !current }),
      });
      if (!response.ok) throw new Error("Failed to update");
      const data = await response.json();
      setFacilities(facilities.map((f) => f.id === id ? data.facility : f));
      toast.success("Facility updated");
    } catch (error) {
      toast.error("Failed to update facility");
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
    <div className="min-h-screen bg-brown-950 p-8">
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-bold text-cream-100">Facilities</h1>
          <p className="text-cream-300 mt-2">Manage hotel facilities</p>
        </div>

        <Card className="bg-brown-900 border-brown-800 max-w-xl">
          <CardHeader><CardTitle className="text-cream-100">Add New Facility</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <Input value={newFacility.name} onChange={(e) => setNewFacility({ ...newFacility, name: e.target.value })} placeholder="Facility name" required className="bg-brown-950 border-brown-800 text-cream-100" />
              <Input value={newFacility.description} onChange={(e) => setNewFacility({ ...newFacility, description: e.target.value })} placeholder="Description" className="bg-brown-950 border-brown-800 text-cream-100" />
              <div>
                <label className="text-cream-300 text-sm block mb-1">Facility Image</label>
                <div className="flex items-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="facility-image"
                  />
                  <Button type="button" variant="outline" className="border-brown-800 text-cream-300" onClick={() => fileInputRef.current?.click()}>
                    <ImageIcon className="h-4 w-4 mr-2" />Choose Image
                  </Button>
                  {imagePreview && (
                    <div className="relative">
                      <img src={imagePreview} alt="Preview" className="h-20 w-20 object-cover rounded border border-brown-800" />
                      <button type="button" onClick={clearImage} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-3">
                  <Switch id="fac-active" checked={newFacility.isActive} onCheckedChange={(checked) => setNewFacility({ ...newFacility, isActive: checked })} />
                  <Label htmlFor="fac-active" className="text-cream-300 text-sm">Active</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Switch id="fac-open" checked={newFacility.isOpen} onCheckedChange={(checked) => setNewFacility({ ...newFacility, isOpen: checked })} />
                  <Label htmlFor="fac-open" className="text-cream-300 text-sm">Open</Label>
                </div>
              </div>
              <Button type="submit" disabled={saving} className="bg-gold-500 text-brown-950 hover:bg-gold-600 flex items-center gap-2">
                <Plus className="h-5 w-5" />{saving ? "Creating..." : "Add Facility"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {facilities.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {facilities.map((facility) => (
              <Card key={facility.id} className="bg-brown-900 border-brown-800 overflow-hidden">
                <div className="h-40 bg-brown-950 flex items-center justify-center">
                  {facility.images?.[0] ? (
                    <img src={facility.images[0]} alt={facility.name} className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="h-12 w-12 text-brown-800" />
                  )}
                </div>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-cream-100">{facility.name}</CardTitle>
                    <div className="flex gap-2">
                      <span className={`text-xs px-2 py-1 rounded ${facility.isActive !== false ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"}`}>{facility.isActive !== false ? "Active" : "Inactive"}</span>
                      <span className={`text-xs px-2 py-1 rounded ${facility.isOpen !== false ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"}`}>{facility.isOpen !== false ? "Open" : "Closed"}</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-cream-300 text-sm">{facility.description}</p>
                  <div className="flex items-center gap-2 mt-3">
                    <Button onClick={() => handleToggle(facility.id, "isActive", facility.isActive !== false)} variant="outline" size="sm" className="border-brown-800 text-cream-300">{facility.isActive !== false ? "Deactivate" : "Activate"}</Button>
                    <Button onClick={() => handleToggle(facility.id, "isOpen", facility.isOpen !== false)} variant="outline" size="sm" className="border-brown-800 text-cream-300">{facility.isOpen !== false ? "Close" : "Open"}</Button>
                    <Button onClick={() => handleDelete(facility.id)} variant="destructive" size="sm">Delete</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-cream-300">No facilities yet</p>
        )}
      </div>
    </div>
  );
}
