"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader as Loader2, Plus, Pencil, X } from "lucide-react";
import { toast } from "sonner";

interface Amenity { id: string; name: string; }
interface Feature { id: string; name: string; }

export default function AmenitiesFeaturesPage() {
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [loading, setLoading] = useState(true);
  const [newAmenity, setNewAmenity] = useState({ name: "" });
  const [newFeature, setNewFeature] = useState({ title: "" });
  const [saving, setSaving] = useState(false);

  const [editAmenity, setEditAmenity] = useState<Amenity | null>(null);
  const [editAmenityName, setEditAmenityName] = useState("");
  const [editFeature, setEditFeature] = useState<Feature | null>(null);
  const [editFeatureName, setEditFeatureName] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [amenitiesRes, featuresRes] = await Promise.all([
        fetch("/api/amenities", { credentials: "include" }),
        fetch("/api/features", { credentials: "include" }),
      ]);
      if (!amenitiesRes.ok || !featuresRes.ok) throw new Error("Failed to fetch");
      const amenitiesData = await amenitiesRes.json();
      const featuresData = await featuresRes.json();
      setAmenities(amenitiesData.amenities || []);
      setFeatures(featuresData.features || []);
    } catch (error) {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  const handleCreateAmenity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/amenities", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAmenity),
      });
      if (!response.ok) throw new Error("Failed to create");
      toast.success("Amenity added");
      setNewAmenity({ name: "" });
      await fetchData();
    } catch (error) {
      toast.error("Failed to add amenity");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateFeature = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/features", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newFeature),
      });
      if (!response.ok) throw new Error("Failed to create");
      toast.success("Feature added");
      setNewFeature({ title: "" });
      await fetchData();
    } catch (error) {
      toast.error("Failed to add feature");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateAmenity = async () => {
    if (!editAmenity) return;
    try {
      const response = await fetch(`/api/amenities/${editAmenity.id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editAmenityName }),
      });
      if (!response.ok) throw new Error("Failed to update");
      toast.success("Amenity updated");
      setEditAmenity(null);
      await fetchData();
    } catch (error) {
      toast.error("Failed to update amenity");
    }
  };

  const handleUpdateFeature = async () => {
    if (!editFeature) return;
    try {
      const response = await fetch(`/api/features/${editFeature.id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editFeatureName }),
      });
      if (!response.ok) throw new Error("Failed to update");
      toast.success("Feature updated");
      setEditFeature(null);
      await fetchData();
    } catch (error) {
      toast.error("Failed to update feature");
    }
  };

  const handleDeleteAmenity = async (id: string) => {
    if (!confirm("Delete this amenity?")) return;
    try {
      await fetch(`/api/amenities/${id}`, { method: "DELETE", credentials: "include" });
      toast.success("Amenity deleted");
      await fetchData();
    } catch (error) {
      toast.error("Failed to delete");
    }
  };

  const handleDeleteFeature = async (id: string) => {
    if (!confirm("Delete this feature?")) return;
    try {
      await fetch(`/api/features/${id}`, { method: "DELETE", credentials: "include" });
      toast.success("Feature deleted");
      await fetchData();
    } catch (error) {
      toast.error("Failed to delete");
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
          <h1 className="text-4xl font-bold text-cream-100">Amenities & Features</h1>
          <p className="text-cream-300 mt-2">Manage room amenities and features</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card className="bg-brown-900 border-brown-800">
            <CardHeader><CardTitle className="text-cream-100">Amenities</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleCreateAmenity} className="flex gap-2 mb-6">
                <Input value={newAmenity.name} onChange={(e) => setNewAmenity({ name: e.target.value })} placeholder="Amenity name" required className="bg-brown-950 border-brown-800 text-cream-100" />
                <Button type="submit" disabled={saving} className="bg-gold-500 text-brown-950 hover:bg-gold-600 flex items-center gap-2">
                  <Plus className="h-4 w-4" />Add
                </Button>
              </form>
              <div className="space-y-2">
                {amenities.map((amenity) => (
                  <div key={amenity.id} className="flex items-center justify-between p-3 bg-brown-950 rounded border border-brown-800">
                    {editAmenity?.id === amenity.id ? (
                      <div className="flex items-center gap-2 flex-1">
                        <Input value={editAmenityName} onChange={(e) => setEditAmenityName(e.target.value)} className="bg-brown-900 border-brown-800 text-cream-100 h-8" />
                        <Button onClick={handleUpdateAmenity} size="sm" className="bg-gold-500 text-brown-950 h-8">Save</Button>
                        <Button onClick={() => setEditAmenity(null)} size="sm" variant="ghost" className="text-cream-300 h-8"><X className="h-4 w-4" /></Button>
                      </div>
                    ) : (
                      <>
                        <p className="text-cream-100 font-medium">{amenity.name}</p>
                        <div className="flex gap-1">
                          <Button onClick={() => { setEditAmenity(amenity); setEditAmenityName(amenity.name); }} variant="ghost" size="sm" className="text-cream-300 hover:text-gold-500">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button onClick={() => handleDeleteAmenity(amenity.id)} variant="destructive" size="sm">Delete</Button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
                {amenities.length === 0 && <p className="text-cream-300 text-sm">No amenities yet</p>}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-brown-900 border-brown-800">
            <CardHeader><CardTitle className="text-cream-100">Features</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleCreateFeature} className="flex gap-2 mb-6">
                <Input value={newFeature.title} onChange={(e) => setNewFeature({ title: e.target.value })} placeholder="Feature title" required className="bg-brown-950 border-brown-800 text-cream-100" />
                <Button type="submit" disabled={saving} className="bg-gold-500 text-brown-950 hover:bg-gold-600 flex items-center gap-2">
                  <Plus className="h-4 w-4" />Add
                </Button>
              </form>
              <div className="space-y-2">
                {features.map((feature) => (
                  <div key={feature.id} className="flex items-center justify-between p-3 bg-brown-950 rounded border border-brown-800">
                    {editFeature?.id === feature.id ? (
                      <div className="flex items-center gap-2 flex-1">
                        <Input value={editFeatureName} onChange={(e) => setEditFeatureName(e.target.value)} className="bg-brown-900 border-brown-800 text-cream-100 h-8" />
                        <Button onClick={handleUpdateFeature} size="sm" className="bg-gold-500 text-brown-950 h-8">Save</Button>
                        <Button onClick={() => setEditFeature(null)} size="sm" variant="ghost" className="text-cream-300 h-8"><X className="h-4 w-4" /></Button>
                      </div>
                    ) : (
                      <>
                        <p className="text-cream-100 font-medium">{feature.name}</p>
                        <div className="flex gap-1">
                          <Button onClick={() => { setEditFeature(feature); setEditFeatureName(feature.name); }} variant="ghost" size="sm" className="text-cream-300 hover:text-gold-500">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button onClick={() => handleDeleteFeature(feature.id)} variant="destructive" size="sm">Delete</Button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
                {features.length === 0 && <p className="text-cream-300 text-sm">No features yet</p>}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
