"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Shield, Loader as Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function AdminSetupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(true);
  const [formData, setFormData] = useState({ name: "", email: "", password: "", confirmPassword: "", secret: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const res = await fetch("/api/setup", { credentials: "include" });
        const data = await res.json();
        if (data.hasAdmin) {
          router.push("/admin/login");
          return;
        }
      } catch (error) {
        toast.error("Failed to check admin status");
      } finally {
        setChecking(false);
        setLoading(false);
      }
    };
    checkAdmin();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/setup", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          secret: formData.secret,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create admin");
      }
      toast.success("Admin account created successfully!");
      router.push("/admin/login");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  if (checking || loading) {
    return (
      <div className="min-h-screen bg-brown-950 flex items-center justify-center">
        <Loader2 className="h-12 w-12 text-gold-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brown-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-gold-500 rounded-lg">
              <Shield size={32} className="text-brown-950" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gold-500">De Crab Hotel & Suites</h1>
          <p className="text-cream-300 mt-2">Initial Admin Setup</p>
        </div>

        <div className="bg-brown-900 border border-brown-800 rounded-lg p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-cream-100 mb-2">Full Name</label>
              <Input id="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required className="bg-brown-950 border-brown-800 text-cream-100" />
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-cream-100 mb-2">Email Address</label>
              <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required className="bg-brown-950 border-brown-800 text-cream-100" />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-cream-100 mb-2">Password</label>
              <Input id="password" type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required minLength={6} className="bg-brown-950 border-brown-800 text-cream-100" />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-cream-100 mb-2">Confirm Password</label>
              <Input id="confirmPassword" type="password" value={formData.confirmPassword} onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })} required minLength={6} className="bg-brown-950 border-brown-800 text-cream-100" />
            </div>
            <div>
              <label htmlFor="secret" className="block text-sm font-medium text-cream-100 mb-2">Setup Secret</label>
              <Input id="secret" type="password" value={formData.secret} onChange={(e) => setFormData({ ...formData, secret: e.target.value })} required className="bg-brown-950 border-brown-800 text-cream-100" placeholder="Enter the setup secret" />
              <p className="text-cream-400 text-xs mt-1">This secret is configured in the server environment.</p>
            </div>
            <Button type="submit" disabled={saving} className="w-full bg-gold-500 text-brown-950 hover:bg-gold-600">
              {saving ? "Creating..." : "Create Admin Account"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
