"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Chrome as Home, Bed, Calendar, Settings, User, FileText, LogOut, Menu, X, Utensils, Wine, Shield, CreditCard, FolderTree, UtensilsCrossed, ShoppingBag } from "lucide-react";
import { useAdminAuth } from "@/contexts/AdminAuthContext";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const { admin, logout } = useAdminAuth();

  const navItems: NavItem[] = [
    { label: "Dashboard", href: "/admin/dashboard", icon: <Home size={20} /> },
    { label: "Rooms", href: "/admin/rooms", icon: <Bed size={20} /> },
    { label: "Reservations", href: "/admin/reservations", icon: <Calendar size={20} /> },
    { label: "Facilities", href: "/admin/facilities", icon: <Settings size={20} /> },
    { label: "Services", href: "/admin/services", icon: <Shield size={20} /> },
    { label: "Admins", href: "/admin/admins", icon: <User size={20} /> },
    { label: "Menu", href: "/admin/menu", icon: <FileText size={20} /> },
    { label: "Drinks", href: "/admin/drinks", icon: <Wine size={20} /> },
    { label: "Categories", href: "/admin/categories", icon: <FolderTree size={20} /> },
    { label: "Amenities & Features", href: "/admin/amenities-features", icon: <Utensils size={20} /> },
    { label: "Open Kitchen Items", href: "/admin/open-kitchen", icon: <UtensilsCrossed size={20} /> },
    { label: "Custom Orders", href: "/admin/custom-orders", icon: <ShoppingBag size={20} /> },
    { label: "Complaints", href: "/admin/complaints", icon: <FileText size={20} /> },
    { label: "Transactions", href: "/admin/transactions", icon: <CreditCard size={20} /> },
  ];

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const sidebarContent = (
    <>
      <div className="p-4 border-b border-brown-800 flex items-center justify-between">
        <Link href="/admin/dashboard" className="flex items-center gap-2" onClick={() => setMobileOpen(false)}>
          <div className="w-9 h-9 rounded-lg overflow-hidden ring-2 ring-gold-500/40 flex-shrink-0">
            <img src="/image.png" alt="DE CRAB HOTEL & SUITES" className="w-full h-full object-contain" />
          </div>
          {(sidebarOpen || mobileOpen) && (
            <div>
              <p className="text-sm font-bold text-cream-100 leading-tight">DE CRAB</p>
              <p className="text-xs text-gold-400 tracking-wider">HOTEL</p>
            </div>
          )}
        </Link>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="hidden md:block p-2 hover:bg-brown-800 rounded transition-colors text-cream-300 hover:text-cream-100"
        >
          {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="md:hidden p-2 hover:bg-brown-800 rounded text-cream-300"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
              isActive(item.href)
                ? "bg-gold-500/10 text-gold-400 border-l-2 border-gold-500"
                : "text-cream-400 hover:bg-brown-800 hover:text-cream-100"
            }`}
            title={!sidebarOpen && !mobileOpen ? item.label : undefined}
          >
            <span className="flex-shrink-0">{item.icon}</span>
            {(sidebarOpen || mobileOpen) && <span className="text-sm whitespace-nowrap">{item.label}</span>}
          </Link>
        ))}
      </nav>

      <div className="p-3 border-t border-brown-800 space-y-2">
        {admin && (
          <div className={`flex items-center gap-3 ${!sidebarOpen && !mobileOpen && "justify-center"}`}>
            <div className="p-2 bg-gold-500/10 rounded-lg text-gold-400 flex-shrink-0">
              <User size={20} />
            </div>
            {(sidebarOpen || mobileOpen) && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-cream-100 truncate">{admin.name}</p>
                <p className="text-xs text-cream-400 truncate capitalize">{admin.role}</p>
              </div>
            )}
          </div>
        )}
        <button
          onClick={handleLogout}
          className={`w-full flex items-center gap-3 px-3 py-2.5 bg-brown-800 hover:bg-brown-700 text-cream-100 rounded-lg transition-colors ${!sidebarOpen && !mobileOpen && "justify-center"}`}
          title={!sidebarOpen && !mobileOpen ? "Logout" : undefined}
        >
          <LogOut size={20} />
          {(sidebarOpen || mobileOpen) && <span className="text-sm">Logout</span>}
        </button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-brown-950">
      {/* Desktop Sidebar */}
      <div
        className={`hidden md:flex ${
          sidebarOpen ? "w-60" : "w-16"
        } bg-brown-950 border-r border-brown-800 text-cream-100 transition-all duration-300 flex-col overflow-hidden flex-shrink-0`}
      >
        {sidebarContent}
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 bg-brown-950 border-r border-brown-800 text-cream-100 flex flex-col overflow-hidden">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Mobile Header */}
        <div className="md:hidden bg-brown-900 border-b border-brown-800 px-4 py-3 flex items-center justify-between flex-shrink-0">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 text-cream-100 hover:bg-brown-800 rounded"
          >
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded overflow-hidden ring-2 ring-gold-500/30">
              <img src="/image.png" alt="DE CRAB HOTEL & SUITES" className="w-full h-full object-contain" />
            </div>
            <span className="text-sm font-bold text-cream-100">Admin</span>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden md:block bg-brown-900 border-b border-brown-800 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-xl font-bold text-cream-100">Admin Dashboard</h2>
            <p className="text-sm text-cream-400">DE CRAB HOTEL & SUITES Management</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-gold-500/30">
              <img src="/image.png" alt="DE CRAB HOTEL & SUITES" className="w-full h-full object-contain" />
            </div>
          </div>
        </div>

        {/* Content Area */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
