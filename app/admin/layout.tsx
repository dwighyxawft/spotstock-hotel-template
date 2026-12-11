"use client";

import { AdminAuthProvider, useAdminAuth } from "@/contexts/AdminAuthContext";
import AdminLayout from "@/components/admin/AdminLayout";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";

function AdminGuard({ children }: { children: React.ReactNode }) {
  const { admin, loading, isAuthenticated } = useAdminAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !loading && !isAuthenticated && pathname !== "/admin/login" && pathname !== "/admin/setup") {
      router.push("/admin/login");
    }
  }, [mounted, loading, isAuthenticated, pathname, router]);

  if (!mounted || loading) {
    return (
      <div className="min-h-screen bg-charcoal-950 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-gold-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated && pathname !== "/admin/login" && pathname !== "/admin/setup") {
    return null;
  }

  if (pathname === "/admin/login" || pathname === "/admin/setup") {
    return <>{children}</>;
  }

  return <AdminLayout>{children}</AdminLayout>;
}

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminAuthProvider>
      <AdminGuard>{children}</AdminGuard>
    </AdminAuthProvider>
  );
}
