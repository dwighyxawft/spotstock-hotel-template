"use client";

import { useEffect, useState, useCallback } from "react";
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Loader as Loader2, Plus, Pencil, Trash2, Utensils, Wine, FolderTree } from "lucide-react";
import { toast } from "sonner";

interface Category {
  id: string;
  name: string;
}

export default function CategoriesPage() {
  const [menuCategories, setMenuCategories] = useState<Category[]>([]);
  const [drinkCategories, setDrinkCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [createType, setCreateType] = useState<"menu" | "drink">("menu");
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);

  const [editCategory, setEditCategory] = useState<Category | null>(null);
  const [editType, setEditType] = useState<"menu" | "drink">("menu");
  const [editName, setEditName] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      const [menuRes, drinkRes] = await Promise.all([
        fetch("/api/menu-categories", { credentials: "include" }),
        fetch("/api/drink-categories", { credentials: "include" }),
      ]);
      const menuData = await menuRes.json();
      const drinkData = await drinkRes.json();
      setMenuCategories(menuData.categories || []);
      setDrinkCategories(drinkData.categories || []);
    } catch (error) {
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const openCreate = (type: "menu" | "drink") => {
    setCreateType(type);
    setNewName("");
    setCreateOpen(true);
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const endpoint = createType === "menu" ? "/api/menu-categories" : "/api/drink-categories";
      const res = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim() }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create category");
      }
      toast.success(`${createType === "menu" ? "Menu" : "Drink"} category created`);
      setCreateOpen(false);
      await fetchCategories();
    } catch (error: any) {
      toast.error(error.message || "Failed to create category");
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (category: Category, type: "menu" | "drink") => {
    setEditCategory(category);
    setEditType(type);
    setEditName(category.name);
  };

  const handleEdit = async () => {
    if (!editCategory || !editName.trim()) return;
    setEditSaving(true);
    try {
      const endpoint = editType === "menu" ? `/api/menu-categories/${editCategory.id}` : `/api/drink-categories/${editCategory.id}`;
      const res = await fetch(endpoint, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim() }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update category");
      }
      toast.success("Category updated");
      setEditCategory(null);
      await fetchCategories();
    } catch (error: any) {
      toast.error(error.message || "Failed to update category");
    } finally {
      setEditSaving(false);
    }
  };

  const handleDelete = async (category: Category, type: "menu" | "drink") => {
    if (!confirm(`Delete "${category.name}"? Items in this category will keep their data but lose the category link.`)) return;
    try {
      const endpoint = type === "menu" ? `/api/menu-categories/${category.id}` : `/api/drink-categories/${category.id}`;
      const res = await fetch(endpoint, { method: "DELETE", credentials: "include" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete category");
      }
      toast.success("Category deleted");
      await fetchCategories();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete category");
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
        <div>
          <h1 className="text-2xl md:text-4xl font-bold text-cream-100 flex items-center gap-2">
            <FolderTree className="h-8 w-8 text-gold-500" />
            Categories
          </h1>
          <p className="text-cream-300 mt-2 text-sm md:text-base">Manage menu and drink categories</p>
        </div>

        <Tabs defaultValue="menu" className="w-full">
          <TabsList className="bg-brown-900 border border-brown-800">
            <TabsTrigger value="menu" className="data-[state=active]:bg-gold-500 data-[state=active]:text-brown-950 text-cream-300">
              <Utensils className="h-4 w-4 mr-2" /> Menu Categories
            </TabsTrigger>
            <TabsTrigger value="drink" className="data-[state=active]:bg-gold-500 data-[state=active]:text-brown-950 text-cream-300">
              <Wine className="h-4 w-4 mr-2" /> Drink Categories
            </TabsTrigger>
          </TabsList>

          <TabsContent value="menu" className="mt-6">
            <div className="flex justify-end mb-4">
              <Button onClick={() => openCreate("menu")} className="bg-gold-500 text-brown-950 hover:bg-gold-600 flex items-center gap-2">
                <Plus className="h-5 w-5" /> Add Menu Category
              </Button>
            </div>
            {menuCategories.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {menuCategories.map((cat) => (
                  <Card key={cat.id} className="bg-brown-900 border-brown-800">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-cream-100 text-lg">{cat.name}</CardTitle>
                        <div className="flex gap-2">
                          <Button onClick={() => openEdit(cat, "menu")} variant="outline" size="sm" className="border-brown-800 text-cream-300">
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button onClick={() => handleDelete(cat, "menu")} variant="destructive" size="sm">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <Utensils className="h-16 w-16 text-brown-800 mb-4" />
                <p className="text-cream-300 text-lg">No menu categories yet</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="drink" className="mt-6">
            <div className="flex justify-end mb-4">
              <Button onClick={() => openCreate("drink")} className="bg-gold-500 text-brown-950 hover:bg-gold-600 flex items-center gap-2">
                <Plus className="h-5 w-5" /> Add Drink Category
              </Button>
            </div>
            {drinkCategories.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {drinkCategories.map((cat) => (
                  <Card key={cat.id} className="bg-brown-900 border-brown-800">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-cream-100 text-lg">{cat.name}</CardTitle>
                        <div className="flex gap-2">
                          <Button onClick={() => openEdit(cat, "drink")} variant="outline" size="sm" className="border-brown-800 text-cream-300">
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button onClick={() => handleDelete(cat, "drink")} variant="destructive" size="sm">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <Wine className="h-16 w-16 text-brown-800 mb-4" />
                <p className="text-cream-300 text-lg">No drink categories yet</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Create Modal */}
      <Dialog open={createOpen} onOpenChange={(open) => !open && setCreateOpen(false)}>
        <DialogContent className="bg-brown-900 border-brown-800 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-cream-100">
              Add {createType === "menu" ? "Menu" : "Drink"} Category
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-cream-300 text-sm">Category Name</Label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Appetizers, Cocktails"
                className="bg-brown-950 border-brown-800 text-cream-100 mt-1"
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)} className="border-brown-800 text-cream-300">Cancel</Button>
            <Button onClick={handleCreate} disabled={saving || !newName.trim()} className="bg-gold-500 text-brown-950 hover:bg-gold-600">
              {saving ? "Creating..." : "Create Category"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={!!editCategory} onOpenChange={(open) => !open && setEditCategory(null)}>
        <DialogContent className="bg-brown-900 border-brown-800 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-cream-100">Edit {editType === "menu" ? "Menu" : "Drink"} Category</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-cream-300 text-sm">Category Name</Label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="bg-brown-950 border-brown-800 text-cream-100 mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditCategory(null)} className="border-brown-800 text-cream-300">Cancel</Button>
            <Button onClick={handleEdit} disabled={editSaving || !editName.trim()} className="bg-gold-500 text-brown-950 hover:bg-gold-600">
              {editSaving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
