"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Loader as Loader2, Shield, Plus } from "lucide-react";
import { toast } from "sonner";

interface Service {
  id: string;
  name: string;
  description?: string;
  isAvailable?: boolean;
}

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [newService, setNewService] = useState({ name: "", description: "", isAvailable: true });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const response = await fetch("/api/service", { credentials: "include" });
        if (!response.ok) throw new Error("Failed to fetch");
        const data = await response.json();
        setServices(data.services || []);
      } catch (error) {
        toast.error("Failed to load services");
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/service", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newService),
      });
      if (!response.ok) throw new Error("Failed to create");
      const data = await response.json();
      setServices([...services, data.service]);
      setNewService({ name: "", description: "", isAvailable: true });
      toast.success("Service added");
    } catch (error) {
      toast.error("Failed to add service");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailable = async (id: string, current: boolean) => {
    try {
      const response = await fetch(`/api/service/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable: !current }),
      });
      if (!response.ok) throw new Error("Failed to update");
      setServices(services.map(s => s.id === id ? { ...s, isAvailable: !current } : s));
      toast.success("Service updated");
    } catch (error) {
      toast.error("Failed to update service");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this service?")) return;
    try {
      await fetch(`/api/service/${id}`, { method: "DELETE", credentials: "include" });
      setServices(services.filter((s) => s.id !== id));
      toast.success("Service deleted");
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
          <h1 className="text-4xl font-bold text-cream-100">Services</h1>
          <p className="text-cream-300 mt-2">Manage hotel services</p>
        </div>

        <Card className="bg-brown-900 border-brown-800 max-w-xl">
          <CardHeader><CardTitle className="text-cream-100">Add New Service</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <Input value={newService.name} onChange={(e) => setNewService({ ...newService, name: e.target.value })} placeholder="Service name" required className="bg-brown-950 border-brown-800 text-cream-100" />
              <Input value={newService.description} onChange={(e) => setNewService({ ...newService, description: e.target.value })} placeholder="Description" className="bg-brown-950 border-brown-800 text-cream-100" />
              <div className="flex items-center gap-3">
                <Switch
                  id="service-active"
                  checked={newService.isAvailable}
                  onCheckedChange={(checked) => setNewService({ ...newService, isAvailable: checked })}
                />
                <Label htmlFor="service-active" className="text-cream-300">Active (available to guests)</Label>
              </div>
              <Button type="submit" disabled={saving} className="bg-gold-500 text-brown-950 hover:bg-gold-600 flex items-center gap-2">
                <Plus className="h-5 w-5" />{saving ? "Adding..." : "Add Service"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {services.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service) => (
              <Card key={service.id} className="bg-brown-900 border-brown-800">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Shield className="h-6 w-6 text-gold-500" />
                      <CardTitle className="text-cream-100">{service.name}</CardTitle>
                    </div>
                    <Switch
                      checked={service.isAvailable !== false}
                      onCheckedChange={() => handleToggleAvailable(service.id, service.isAvailable !== false)}
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-cream-300 text-sm">{service.description}</p>
                  <div className="flex items-center gap-2 mt-3">
                    <span className={`text-xs px-2 py-1 rounded ${service.isAvailable !== false ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"}`}>
                      {service.isAvailable !== false ? "Active" : "Inactive"}
                    </span>
                    <Button onClick={() => handleDelete(service.id)} variant="destructive" size="sm">Delete</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-cream-300">No services yet</p>
        )}
      </div>
    </div>
  );
}
