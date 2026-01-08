"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import AdminSidebar from "@/components/navigation/AdminSidebar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { isAdmin, checking } = useAdmin();

  // 🔑 STATE SIDEBAR DI LAYOUT (WAJIB)
  const [collapsed, setCollapsed] = useState(false);

  /* ================= AUTH CHECK ================= */
  useEffect(() => {
    if (loading || checking) return;

    if (!user) {
      router.replace("/login-admin");
      return;
    }

    if (!isAdmin) {
      router.replace("/");
    }
  }, [user, isAdmin, loading, checking, router]);

  /* ================= LOADING ================= */
  if (loading || checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-slate-600">
          <span className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium">
            Memverifikasi akses admin…
          </span>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* ================= SIDEBAR (FIXED) ================= */}
      <AdminSidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      {/* ================= MAIN CONTENT ================= */}
      <main
        className={`
          min-h-screen bg-slate-50
          transition-[padding] duration-300 ease-in-out
          ${collapsed ? "pl-20" : "pl-64"}
        `}
      >
        {/* Wrapper konten page (FULL WIDTH) */}
        <div className="py-6 px-4 sm:px-6">{children}</div>
      </main>
    </>
  );
}
