"use client";

import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader as Loader2, Wine, Plus, Image as ImageIcon, Pencil, Trash2, X, Eye } from "lucide-react";
import { toast } from "sonner";

interface Drink {
  id: string;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;
  availability: string;
}

interface Category {
  id: string;
  name: string;
}

export default function DrinksPage() {
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [newDrink, setNewDrink] = useState({ name: "", description: "", price: "", categoryId: "", availability: "available" });
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [viewDrink, setViewDrink] = useState<Drink | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState({ name: "", description: "", price: "", categoryId: "", availability: "available" });
  const [editSaving, setEditSaving] = useState(false);
  const [editImageFile, setEditImageFile] = useState<File | null>(null);
  const [editImageSaving, setEditImageSaving] = useState(false);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchDrinks();
    fetchCategories();
  }, []);

  async function fetchDrinks() {
    try {
      const response = await fetch("/api/drinks", { credentials: "include" });
      if (!response.ok) throw new Error("Failed to fetch");
      const data = await response.json();
      setDrinks(data.drinks || []);
    } catch (error) {
      toast.error("Failed to load drinks");
    } finally {
      setLoading(false);
    }
  }

  async function fetchCategories() {
    try {
      const response = await fetch("/api/drink-categories", { credentials: "include" });
      const data = await response.json();
      setCategories(data.categories || []);
    } catch (error) {
      // categories may not exist yet
    }
  }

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
      formData.append("name", newDrink.name);
      formData.append("description", newDrink.description);
      formData.append("price", newDrink.price);
      if (newDrink.categoryId) formData.append("categoryId", newDrink.categoryId);
      formData.append("availability", newDrink.availability);
      if (imageFile) formData.append("image", imageFile);

      const response = await fetch("/api/drinks", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      if (!response.ok) throw new Error("Failed to create");
      toast.success("Drink added");
      setNewDrink({ name: "", description: "", price: "", categoryId: "", availability: "available" });
      clearImage();
      setCreateOpen(false);
      await fetchDrinks();
    } catch (error) {
      toast.error("Failed to add drink");
    } finally {
      setSaving(false);
    }
  };

  const openView = (drink: Drink) => {
    setViewDrink(drink);
    setEditMode(false);
    setEditData({
      name: drink.name,
      description: drink.description || "",
      price: String(drink.price),
      categoryId: drink.categoryId || "",
      availability: drink.availability || "available",
    });
    setEditImageFile(null);
  };

  const handleEditImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setEditImageFile(file);
      handleUpdateImage(file);
    }
  };

  const handleUpdateImage = async (file: File) => {
    if (!viewDrink) return;
    setEditImageSaving(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const response = await fetch(`/api/drinks/${viewDrink.id}/image`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      if (!response.ok) throw new Error("Failed to update image");
      toast.success("Image updated");
      await fetchDrinks();
      const updated = await fetch(`/api/drinks/${viewDrink.id}`).then(r => r.json());
      if (updated.drink) setViewDrink(updated.drink);
    } catch (error) {
      toast.error("Failed to update image");
    } finally {
      setEditImageSaving(false);
      if (editFileInputRef.current) editFileInputRef.current.value = "";
    }
  };

  const handleUpdateDetails = async () => {
    if (!viewDrink) return;
    setEditSaving(true);
    try {
      const response = await fetch(`/api/drinks/${viewDrink.id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editData.name,
          description: editData.description,
          price: Number(editData.price),
          categoryId: editData.categoryId || null,
          availability: editData.availability,
        }),
      });
      if (!response.ok) throw new Error("Failed to update");
      toast.success("Drink updated");
      setEditMode(false);
      await fetchDrinks();
      const updated = await fetch(`/api/drinks/${viewDrink.id}`).then(r => r.json());
      if (updated.drink) setViewDrink(updated.drink);
    } catch (error) {
      toast.error("Failed to update drink");
    } finally {
      setEditSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this item? The image will also be deleted.")) return;
    try {
      await fetch(`/api/drinks/${id}`, { method: "DELETE", credentials: "include" });
      toast.success("Drink deleted");
      setViewDrink(null);
      await fetchDrinks();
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
    <div className="p-4 md:p-8">
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl md:text-4xl font-bold text-cream-100">Drinks Menu</h1>
            <p className="text-cream-300 mt-2 text-sm md:text-base">Manage bar and drink offerings</p>
          </div>
          <Button onClick={() => setCreateOpen(true)} className="bg-gold-500 text-brown-950 hover:bg-gold-600 flex items-center gap-2">
            <Plus className="h-5 w-5" /> Add Drink
          </Button>
        </div>

        {drinks.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {drinks.map((drink) => (
              <Card key={drink.id} className="bg-brown-900 border-brown-800 overflow-hidden cursor-pointer hover:border-gold-500/40 transition-all" onClick={() => openView(drink)}>
                <div className="h-40 bg-brown-950 flex items-center justify-center relative">
                  {drink.imageUrl ? (
                    <img src={drink.imageUrl} alt={drink.name} className="w-full h-full object-cover" />
                  ) : (
                    <Wine className="h-12 w-12 text-brown-800" />
                  )}
                  <span className={`absolute top-2 right-2 text-xs px-2 py-1 rounded-full font-medium ${drink.availability === "available" ? "bg-green-500/90 text-white" : "bg-red-500/90 text-white"}`}>
                    {drink.availability}
                  </span>
                </div>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-cream-100">{drink.name}</CardTitle>
                    <span className="text-gold-500 font-bold whitespace-nowrap ml-2">&#8358;{drink.price.toLocaleString()}</span>
                  </div>
                  {drink.categoryName && <span className="text-xs text-gold-400 bg-gold-500/10 px-2 py-1 rounded-full inline-block">{drink.categoryName}</span>}
                </CardHeader>
                <CardContent>
                  <p className="text-cream-300 text-sm mb-3 line-clamp-2">{drink.description}</p>
                  <Button onClick={(e) => { e.stopPropagation(); openView(drink); }} variant="outline" size="sm" className="border-brown-800 text-cream-300 hover:text-gold-400 w-full">
                    <Eye className="h-3 w-3 mr-1" /> View Details
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12">
            <Wine className="h-16 w-16 text-brown-800 mb-4" />
            <p className="text-cream-300 text-lg">No drinks yet</p>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <Dialog open={createOpen} onOpenChange={(open) => !open && setCreateOpen(false)}>
        <DialogContent className="bg-brown-900 border-brown-800 max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-cream-100">Add New Drink</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <Label className="text-cream-300 text-sm">Name</Label>
              <Input value={newDrink.name} onChange={(e) => setNewDrink({ ...newDrink, name: e.target.value })} placeholder="Drink name" required className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
            </div>
            <div>
              <Label className="text-cream-300 text-sm">Description</Label>
              <Input value={newDrink.description} onChange={(e) => setNewDrink({ ...newDrink, description: e.target.value })} placeholder="Description" className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
            </div>
            <div>
              <Label className="text-cream-300 text-sm">Price</Label>
              <Input type="number" value={newDrink.price} onChange={(e) => setNewDrink({ ...newDrink, price: e.target.value })} placeholder="Price" required className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
            </div>
            <div>
              <Label className="text-cream-300 text-sm">Category</Label>
              <Select value={newDrink.categoryId || "none"} onValueChange={(value) => setNewDrink({ ...newDrink, categoryId: value === "none" ? "" : value })}>
                <SelectTrigger className="bg-brown-950 border-brown-800 text-cream-100 mt-1">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent className="bg-brown-900 border-brown-800">
                  <SelectItem value="none">No category</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-cream-300 text-sm">Availability</Label>
              <Select value={newDrink.availability} onValueChange={(value) => setNewDrink({ ...newDrink, availability: value })}>
                <SelectTrigger className="bg-brown-950 border-brown-800 text-cream-100 mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-brown-900 border-brown-800">
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="unavailable">Unavailable</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-cream-300 text-sm block mb-1">Drink Image</Label>
              <div className="flex items-center gap-3">
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageChange} className="hidden" id="drink-image" />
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
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} className="border-brown-800 text-cream-300">Cancel</Button>
              <Button type="submit" disabled={saving} className="bg-gold-500 text-brown-950 hover:bg-gold-600 flex items-center gap-2">
                <Plus className="h-5 w-5" />{saving ? "Adding..." : "Add Drink"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View/Edit Modal */}
      <Dialog open={!!viewDrink} onOpenChange={(open) => { if (!open) { setViewDrink(null); setEditMode(false); } }}>
        <DialogContent className="bg-brown-900 border-brown-800 max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-cream-100 flex items-center justify-between">
              {editMode ? "Edit Drink" : "Drink Details"}
              {!editMode && viewDrink && (
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${viewDrink.availability === "available" ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"}`}>
                  {viewDrink.availability}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          {viewDrink && (
            <div className="space-y-4">
              <div className="relative">
                {viewDrink.imageUrl ? (
                  <img src={viewDrink.imageUrl} alt={viewDrink.name} className="w-full h-48 object-cover rounded-lg border border-brown-800" />
                ) : (
                  <div className="w-full h-48 bg-brown-950 flex items-center justify-center rounded-lg border border-brown-800">
                    <Wine className="h-12 w-12 text-brown-800" />
                  </div>
                )}
                {editImageSaving && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg">
                    <Loader2 className="h-8 w-8 text-gold-500 animate-spin" />
                  </div>
                )}
              </div>
              <div>
                <input ref={editFileInputRef} type="file" accept="image/*" onChange={handleEditImageChange} className="hidden" id="edit-drink-image" />
                <Button type="button" variant="outline" className="border-brown-800 text-cream-300 w-full" onClick={() => editFileInputRef.current?.click()} disabled={editImageSaving}>
                  <ImageIcon className="h-4 w-4 mr-2" />
                  {editImageSaving ? "Updating..." : "Update Image"}
                </Button>
              </div>

              {editMode ? (
                <div className="space-y-4 pt-2 border-t border-brown-800">
                  <div>
                    <Label className="text-cream-300 text-sm">Name</Label>
                    <Input value={editData.name} onChange={(e) => setEditData({ ...editData, name: e.target.value })} className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
                  </div>
                  <div>
                    <Label className="text-cream-300 text-sm">Description</Label>
                    <Input value={editData.description} onChange={(e) => setEditData({ ...editData, description: e.target.value })} className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
                  </div>
                  <div>
                    <Label className="text-cream-300 text-sm">Price</Label>
                    <Input type="number" value={editData.price} onChange={(e) => setEditData({ ...editData, price: e.target.value })} className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
                  </div>
                  <div>
                    <Label className="text-cream-300 text-sm">Category</Label>
                    <Select value={editData.categoryId || "none"} onValueChange={(value) => setEditData({ ...editData, categoryId: value === "none" ? "" : value })}>
                      <SelectTrigger className="bg-brown-950 border-brown-800 text-cream-100 mt-1">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent className="bg-brown-900 border-brown-800">
                        <SelectItem value="none">No category</SelectItem>
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-cream-300 text-sm">Availability</Label>
                    <Select value={editData.availability} onValueChange={(value) => setEditData({ ...editData, availability: value })}>
                      <SelectTrigger className="bg-brown-950 border-brown-800 text-cream-100 mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-brown-900 border-brown-800">
                        <SelectItem value="available">Available</SelectItem>
                        <SelectItem value="unavailable">Unavailable</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 pt-2 border-t border-brown-800">
                  <div><p className="text-cream-300 text-sm">Name</p><p className="text-cream-100 font-semibold text-lg">{viewDrink.name}</p></div>
                  <div><p className="text-cream-300 text-sm">Description</p><p className="text-cream-100">{viewDrink.description || "No description"}</p></div>
                  <div className="flex gap-4">
                    <div><p className="text-cream-300 text-sm">Price</p><p className="text-gold-500 font-bold text-lg">&#8358;{viewDrink.price.toLocaleString()}</p></div>
                    <div><p className="text-cream-300 text-sm">Category</p><p className="text-cream-100">{viewDrink.categoryName || "Uncategorized"}</p></div>
                  </div>
                </div>
              )}
            </div>
          )}
          <DialogFooter className="flex gap-2 flex-wrap">
            {editMode ? (
              <>
                <Button variant="outline" onClick={() => setEditMode(false)} className="border-brown-800 text-cream-300">Cancel</Button>
                <Button onClick={handleUpdateDetails} disabled={editSaving} className="bg-gold-500 text-brown-950 hover:bg-gold-600">
                  {editSaving ? "Saving..." : "Save Changes"}
                </Button>
              </>
            ) : (
              <>
                <Button onClick={() => handleDelete(viewDrink!.id)} variant="destructive">
                  <Trash2 className="h-4 w-4 mr-1" /> Delete
                </Button>
                <Button onClick={() => setEditMode(true)} className="bg-gold-500 text-brown-950 hover:bg-gold-600">
                  <Pencil className="h-4 w-4 mr-1" /> Update Details
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
