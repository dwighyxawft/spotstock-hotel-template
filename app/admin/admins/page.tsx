"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader as Loader2, User, Plus, ShieldCheck, Shield } from "lucide-react";
import { toast } from "sonner";

interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
}

export default function AdminsPage() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [newAdmin, setNewAdmin] = useState({ name: "", email: "", password: "", role: "admin" });
  const [saving, setSaving] = useState(false);
  const [currentAdmin, setCurrentAdmin] = useState<{ id: string; role: string } | null>(null);

  useEffect(() => {
    const fetchAdmins = async () => {
      try {
        const [adminsRes, authRes] = await Promise.all([
          fetch("/api/admins", { credentials: "include" }),
          fetch("/api/auth/admin/login", { credentials: "include" }),
        ]);
        if (authRes.ok) {
          const authData = await authRes.json();
          if (authData.valid && authData.admin) {
            setCurrentAdmin({ id: authData.admin.id, role: authData.admin.role });
          }
        }
        if (adminsRes.ok) {
          const data = await adminsRes.json();
          setAdmins(data.admins || []);
        }
      } catch (error) {
        toast.error("Failed to load admins");
      } finally {
        setLoading(false);
      }
    };
    fetchAdmins();
  }, []);

  const isSuperadmin = currentAdmin?.role === "superadmin";

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/admins", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAdmin),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to create");
      }
      const data = await response.json();
      setAdmins([...admins, data.admin]);
      setNewAdmin({ name: "", email: "", password: "", role: "admin" });
      toast.success("Admin created");
    } catch (error: any) {
      toast.error(error.message || "Failed to create admin");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this admin?")) return;
    try {
      const response = await fetch(`/api/admins/${id}`, { method: "DELETE", credentials: "include" });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to delete");
      }
      setAdmins(admins.filter((a) => a.id !== id));
      toast.success("Admin deleted");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete");
    }
  };

  const handleToggleActive = async (id: string, currentActive: boolean) => {
    try {
      const response = await fetch(`/api/admins/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !currentActive }),
      });
      if (!response.ok) throw new Error("Failed to update");
      setAdmins(admins.map((a) => a.id === id ? { ...a, isActive: !currentActive } : a));
      toast.success(currentActive ? "Admin suspended" : "Admin activated");
    } catch (error) {
      toast.error("Failed to update admin");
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
          <h1 className="text-4xl font-bold text-cream-100">Admins</h1>
          <p className="text-cream-300 mt-2">Manage admin users</p>
        </div>

        {isSuperadmin && (
          <Card className="bg-brown-900 border-brown-800 max-w-xl">
            <CardHeader><CardTitle className="text-cream-100">Add New Admin</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4">
                <Input value={newAdmin.name} onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })} placeholder="Name" required className="bg-brown-950 border-brown-800 text-cream-100" />
                <Input type="email" value={newAdmin.email} onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })} placeholder="Email" required className="bg-brown-950 border-brown-800 text-cream-100" />
                <Input type="password" value={newAdmin.password} onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })} placeholder="Password" required minLength={6} className="bg-brown-950 border-brown-800 text-cream-100" />
                <div>
                  <label className="block text-cream-300 text-sm mb-2">Role</label>
                  <Select value={newAdmin.role} onValueChange={(value) => setNewAdmin({ ...newAdmin, role: value })}>
                    <SelectTrigger className="bg-brown-950 border-brown-800 text-cream-100">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-brown-900 border-brown-800">
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="superadmin">Super Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" disabled={saving} className="bg-gold-500 text-brown-950 hover:bg-gold-600 flex items-center gap-2">
                  <Plus className="h-5 w-5" />{saving ? "Creating..." : "Add Admin"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {!isSuperadmin && (
          <div className="p-4 bg-brown-900 border border-brown-800 rounded-lg text-cream-300 text-sm">
            Only superadmins can add or delete admins.
          </div>
        )}

        {admins.length > 0 ? (
          <div className="grid gap-4">
            {admins.map((admin) => (
              <Card key={admin.id} className="bg-brown-900 border-brown-800">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-brown-950 rounded-full">
                        {admin.role === "superadmin" ? <ShieldCheck className="h-6 w-6 text-gold-500" /> : <User className="h-6 w-6 text-gold-500" />}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-cream-100">{admin.name}</h3>
                        <p className="text-cream-300 text-sm">{admin.email}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-gold-500 capitalize">{admin.role}</span>
                          <span className={`text-xs px-2 py-0.5 rounded ${admin.isActive ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"}`}>
                            {admin.isActive ? "Active" : "Suspended"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isSuperadmin && admin.role !== "superadmin" && (
                        <>
                          <Button onClick={() => handleToggleActive(admin.id, admin.isActive)} variant="outline" size="sm" className="border-brown-800 text-cream-300">
                            {admin.isActive ? "Suspend" : "Activate"}
                          </Button>
                          <Button onClick={() => handleDelete(admin.id)} variant="destructive" size="sm">Delete</Button>
                        </>
                      )}
                      {isSuperadmin && admin.role === "superadmin" && admin.id !== currentAdmin?.id && (
                        <span className="text-cream-500 text-xs">Cannot delete superadmin</span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-cream-300">No admins yet</p>
        )}
      </div>
    </div>
  );
}
