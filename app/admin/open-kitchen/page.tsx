"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader as Loader2, UtensilsCrossed, Soup as SoupIcon, Drumstick, FlaskConical, ShoppingBag, ArrowLeft, Plus, Trash2, X, Pencil } from "lucide-react";
import { toast } from "sonner";

interface Eatable { id: string; name: string; measuredIn: string; pricePerMeasurement: string; image?: string | null; availability: string; }
interface Soup { id: string; name: string; image?: string | null; price?: string | null; availability: string; }
interface Additive { id: string; name: string; image?: string | null; price: string; availability: string; }
interface Ingredient { id: string; title: string; }

type Tab = "eatables" | "soups" | "additives" | "ingredients";

export default function AdminOpenKitchenPage() {
  const [tab, setTab] = useState<Tab>("eatables");
  const [eatables, setEatables] = useState<Eatable[]>([]);
  const [soups, setSoups] = useState<Soup[]>([]);
  const [additives, setAdditives] = useState<Additive[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [measuredIn, setMeasuredIn] = useState("");
  const [price, setPrice] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [availability, setAvailability] = useState("available");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    try {
      const [e, s, a, i] = await Promise.all([
        fetch("/api/custom-eatables").then((r) => r.json()).catch(() => ({})),
        fetch("/api/soups").then((r) => r.json()).catch(() => ({})),
        fetch("/api/additives").then((r) => r.json()).catch(() => ({})),
        fetch("/api/custom-ingredients").then((r) => r.json()).catch(() => ({})),
      ]);
      if (e.eatables) setEatables(e.eatables);
      if (s.soups) setSoups(s.soups);
      if (a.additives) setAdditives(a.additives);
      if (i.ingredients) setIngredients(i.ingredients);
    } catch { toast.error("Failed to load items"); }
    finally { setLoading(false); }
  };

  const resetForm = () => {
    setName(""); setMeasuredIn(""); setPrice(""); setImage(null); setAvailability("available"); setEditingId(null);
  };

  const startEdit = (item: Eatable | Soup | Additive, type: Tab) => {
    setEditingId(item.id);
    setShowForm(true);
    setName(item.name);
    setAvailability(item.availability);
    if (type === "eatables") {
      const e = item as Eatable;
      setMeasuredIn(e.measuredIn);
      setPrice(String(e.pricePerMeasurement));
    } else if (type === "soups") {
      const s = item as Soup;
      setPrice(s.price ? String(s.price) : "");
    } else if (type === "additives") {
      const a = item as Additive;
      setPrice(String(a.price));
    }
  };

  const handleSubmit = async () => {
    if (!name) { toast.error("Name is required"); return; }
    if (tab === "eatables" && !measuredIn) { toast.error("Measurement unit is required"); return; }
    if ((tab === "eatables" || tab === "additives") && !price) { toast.error("Price is required"); return; }

    setSubmitting(true);
    try {
      const endpoint = tab === "eatables" ? "custom-eatables" : tab === "soups" ? "soups" : tab === "additives" ? "additives" : "custom-ingredients";
      let res: Response;

      if (tab === "ingredients") {
        if (editingId) {
          res = await fetch(`/api/${endpoint}/${editingId}`, {
            method: "PATCH",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title: name }),
          });
        } else {
          res = await fetch(`/api/${endpoint}`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title: name }),
          });
        }
      } else {
        const formData = new FormData();
        formData.append("name", name);
        if (tab === "eatables") {
          formData.append("measuredIn", measuredIn);
          formData.append("pricePerMeasurement", price);
        }
        if (tab === "additives") {
          formData.append("price", price);
        }
        if (tab === "soups") {
          formData.append("price", price || "0");
        }
        formData.append("availability", availability);
        if (image) formData.append("image", image);

        if (editingId) {
          res = await fetch(`/api/${endpoint}/${editingId}`, {
            method: "PATCH",
            credentials: "include",
            body: formData,
          });
        } else {
          res = await fetch(`/api/${endpoint}`, {
            method: "POST",
            credentials: "include",
            body: formData,
          });
        }
      }

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save item");
      }
      toast.success(`${tab === "eatables" ? "Eatable" : tab === "soups" ? "Soup" : tab === "additives" ? "Protein" : "Ingredient"} ${editingId ? "updated" : "created"} successfully`);
      resetForm();
      setShowForm(false);
      loadAll();
    } catch (err: any) { toast.error(err.message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id: string, type: Tab) => {
    const endpoint = type === "eatables" ? "custom-eatables" : type === "soups" ? "soups" : type === "additives" ? "additives" : "custom-ingredients";
    if (!confirm("Delete this item?")) return;
    try {
      const res = await fetch(`/api/${endpoint}/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error();
      toast.success("Deleted");
      loadAll();
    } catch { toast.error("Failed to delete"); }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-brown-950">
        <Loader2 className="h-12 w-12 text-gold-500 animate-spin" />
      </div>
    );
  }

  const tabs = [
    { key: "eatables" as Tab, label: "Eatables", icon: UtensilsCrossed, count: eatables.length },
    { key: "soups" as Tab, label: "Soups", icon: SoupIcon, count: soups.length },
    { key: "additives" as Tab, label: "Proteins", icon: Drumstick, count: additives.length },
    { key: "ingredients" as Tab, label: "Ingredients", icon: FlaskConical, count: ingredients.length },
  ];

  const renderForm = () => {
    if (!showForm) return null;
    const isIngredient = tab === "ingredients";
    return (
      <Card className="bg-brown-900 border-gold-500/30 mb-6">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-cream-100">{editingId ? "Edit" : "Add New"} {tab === "eatables" ? "Eatable" : tab === "soups" ? "Soup" : tab === "additives" ? "Protein" : "Ingredient"}</h3>
            <Button size="sm" variant="ghost" onClick={() => { setShowForm(false); resetForm(); }} className="text-cream-400"><X className="w-4 h-4" /></Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-cream-300">{isIngredient ? "Ingredient Title" : "Name"}</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={isIngredient ? "e.g. Salt" : "e.g. Amala"} className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
            </div>
            {tab === "eatables" && (
              <div>
                <Label className="text-cream-300">Measured In</Label>
                <Input value={measuredIn} onChange={(e) => setMeasuredIn(e.target.value)} placeholder="e.g. wraps, scoops" className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
              </div>
            )}
            {(tab === "eatables" || tab === "additives" || tab === "soups") && (
              <div>
                <Label className="text-cream-300">Price {tab === "soups" && "(optional, 0 = free)"}</Label>
                <Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" className="bg-brown-950 border-brown-800 text-cream-100 mt-1" />
              </div>
            )}
            {!isIngredient && (
              <>
                <div>
                  <Label className="text-cream-300">Image</Label>
                  <Input type="file" accept="image/*" onChange={(e) => setImage(e.target.files?.[0] || null)} className="bg-brown-950 border-brown-800 text-cream-100 mt-1 file:text-cream-300" />
                </div>
                <div>
                  <Label className="text-cream-300">Availability</Label>
                  <select value={availability} onChange={(e) => setAvailability(e.target.value)} className="w-full px-3 py-2 bg-brown-950 border border-brown-800 text-cream-100 rounded-lg mt-1">
                    <option value="available">Available</option>
                    <option value="unavailable">Unavailable</option>
                  </select>
                </div>
              </>
            )}
          </div>
          <div className="mt-4 flex gap-3">
            <Button onClick={handleSubmit} disabled={submitting} className="bg-gold-500 text-brown-950 hover:bg-gold-600">
              {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
              {editingId ? "Update" : "Create"}
            </Button>
            <Button variant="outline" onClick={() => { setShowForm(false); resetForm(); }} className="bg-brown-950 border-brown-800 text-cream-300">Cancel</Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderImage = (item: Eatable | Soup | Additive, type: Tab, Icon: any) => {
    const img = (item as any).image;
    return (
      <div className="aspect-square overflow-hidden rounded-t-lg relative">
        {img ? <img src={img} alt={item.name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-brown-950 flex items-center justify-center"><Icon className="w-10 h-10 text-gold-500/30" /></div>}
        <button onClick={(e) => { e.stopPropagation(); startEdit(item, type); }} className="absolute top-2 right-2 bg-brown-950/80 hover:bg-gold-500 hover:text-brown-950 text-gold-400 p-2 rounded-lg transition-all">
          <Pencil className="w-4 h-4" />
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-brown-950 p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Link href="/admin/dashboard"><Button variant="ghost" className="text-gold-500"><ArrowLeft className="h-5 w-5" /></Button></Link>
            <h1 className="text-3xl font-bold text-cream-100">Open Kitchen Items</h1>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => { setShowForm(!showForm); resetForm(); }} className="bg-gold-500 text-brown-950 hover:bg-gold-600">
              <Plus className="w-4 h-4 mr-2" /> {showForm ? "Close Form" : "Add New"}
            </Button>
            <Link href="/admin/custom-orders"><Button variant="outline" className="bg-brown-900 border-brown-800 text-cream-200"><ShoppingBag className="w-4 h-4 mr-2" /> View Orders</Button></Link>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.key} onClick={() => { setTab(t.key); setShowForm(false); resetForm(); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${tab === t.key ? "bg-gold-500 text-brown-950" : "bg-brown-900 text-cream-300 border border-brown-800"}`}>
                <Icon className="w-4 h-4" /> {t.label} ({t.count})
              </button>
            );
          })}
        </div>

        {renderForm()}

        {tab === "eatables" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {eatables.length === 0 && <p className="text-cream-400 col-span-full text-center py-8">No eatables yet. Click "Add New" to create one.</p>}
            {eatables.map((e) => (
              <Card key={e.id} className="bg-brown-900 border-brown-800">
                {renderImage(e, "eatables", UtensilsCrossed)}
                <CardContent className="p-3">
                  <h3 className="text-cream-100 font-semibold">{e.name}</h3>
                  <p className="text-cream-400 text-sm">Per {e.measuredIn}</p>
                  <p className="text-gold-400 font-bold">&#8358;{Number(e.pricePerMeasurement).toLocaleString()}</p>
                  <div className="flex justify-between items-center mt-2">
                    <span className={`text-xs px-2 py-1 rounded ${e.availability === "available" ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>{e.availability}</span>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(e.id, "eatables")} className="text-red-400 hover:text-red-300"><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {tab === "soups" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {soups.length === 0 && <p className="text-cream-400 col-span-full text-center py-8">No soups yet. Click "Add New" to create one.</p>}
            {soups.map((s) => (
              <Card key={s.id} className="bg-brown-900 border-brown-800">
                {renderImage(s, "soups", SoupIcon)}
                <CardContent className="p-3">
                  <h3 className="text-cream-100 font-semibold">{s.name}</h3>
                  {s.price && Number(s.price) > 0 ? <p className="text-gold-400 font-bold">&#8358;{Number(s.price).toLocaleString()}</p> : <p className="text-green-400 text-sm">Free</p>}
                  <div className="flex justify-between items-center mt-2">
                    <span className={`text-xs px-2 py-1 rounded ${s.availability === "available" ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>{s.availability}</span>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(s.id, "soups")} className="text-red-400 hover:text-red-300"><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {tab === "additives" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {additives.length === 0 && <p className="text-cream-400 col-span-full text-center py-8">No proteins yet. Click "Add New" to create one.</p>}
            {additives.map((a) => (
              <Card key={a.id} className="bg-brown-900 border-brown-800">
                {renderImage(a, "additives", Drumstick)}
                <CardContent className="p-3">
                  <h3 className="text-cream-100 font-semibold">{a.name}</h3>
                  <p className="text-gold-400 font-bold">&#8358;{Number(a.price).toLocaleString()}</p>
                  <div className="flex justify-between items-center mt-2">
                    <span className={`text-xs px-2 py-1 rounded ${a.availability === "available" ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>{a.availability}</span>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(a.id, "additives")} className="text-red-400 hover:text-red-300"><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {tab === "ingredients" && (
          <div className="space-y-3">
            {ingredients.length === 0 && <p className="text-cream-400 text-center py-8">No ingredients yet. Click "Add New" to create one.</p>}
            {ingredients.map((ing) => (
              <Card key={ing.id} className="bg-brown-900 border-brown-800">
                <CardContent className="p-4 flex items-center justify-between">
                  <span className="text-cream-100 font-medium">{ing.title}</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => startEdit(ing as any, "ingredients")} className="text-gold-400 hover:text-gold-300"><Pencil className="w-4 h-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(ing.id, "ingredients")} className="text-red-400 hover:text-red-300"><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
