"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FileText,
  MessageCircle,
  Flag,
  Shield,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Dispatch, SetStateAction } from "react";

const MENU = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Kelola Pengguna", href: "/admin/users", icon: Users },
  { label: "Kelola Curhat", href: "/admin/curhat", icon: FileText },
  { label: "Kelola Komentar", href: "/admin/comments", icon: MessageCircle },
  { label: "Kelola Laporan", href: "/admin/laporan", icon: Flag },
];

interface AdminSidebarProps {
  collapsed: boolean;
  setCollapsed: Dispatch<SetStateAction<boolean>>;
}

export default function AdminSidebar({
  collapsed,
  setCollapsed,
}: AdminSidebarProps) {
  const pathname = usePathname();

  const handleLogout = () => {
    sessionStorage.removeItem("adminLoggedIn");
    window.location.href = "/login-admin";
  };

  return (
    <aside
      className={`
    fixed top-0 left-0 z-40 h-screen
    bg-white border-r border-slate-200
    flex flex-col overflow-hidden
    transition-[width] duration-300 ease-in-out
    ${collapsed ? "w-20" : "w-64"}
  `}
    >
      {/* ================= HEADER ================= */}
      <div className="h-16 px-4 flex items-center border-b border-slate-200">
        <div className="flex items-center gap-3 flex-1 overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-red-500 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 text-white" />
          </div>

          <div
            className={`
          transition-all duration-300
          ${
            collapsed
              ? "opacity-0 -translate-x-4 pointer-events-none"
              : "opacity-100 translate-x-0"
          }
        `}
          >
            <p className="text-sm font-semibold text-slate-900">Admin Panel</p>
            <p className="text-xs text-slate-500">Curhat App</p>
          </div>
        </div>

        <button
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? "Buka Sidebar" : "Tutup Sidebar"}
          className="
        w-9 h-9 rounded-lg
        flex items-center justify-center
        border border-slate-200
        text-slate-600
        hover:bg-slate-100
        transition
        shrink-0
      "
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* ================= MENU ================= */}
      <nav className="flex-1 px-2 py-4 space-y-2">
        {MENU.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/admin" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`
            group flex items-center
            rounded-xl h-11
            transition-colors
            ${collapsed ? "justify-center" : "px-3 gap-3"}
            ${
              active
                ? "bg-red-50 text-red-700"
                : "text-slate-600 hover:bg-slate-100"
            }
          `}
            >
              <div
                className={`
              w-9 h-9 rounded-lg
              flex items-center justify-center shrink-0
              ${
                active
                  ? "bg-red-100 text-red-600"
                  : "bg-slate-100 text-slate-600"
              }
            `}
              >
                <item.icon className="w-4 h-4" />
              </div>

              <span
                className={`
              text-sm font-medium
              transition-all duration-300
              ${
                collapsed
                  ? "opacity-0 -translate-x-2 w-0 overflow-hidden"
                  : "opacity-100 translate-x-0"
              }
            `}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* ================= FOOTER ================= */}
      <div className="border-t border-slate-200 p-4">
        <div
          className={`flex items-center ${
            collapsed ? "justify-center" : "gap-3"
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center font-semibold text-slate-700 shrink-0">
            A
          </div>

          <div
            className={`
          flex-1 min-w-0
          transition-all duration-300
          ${
            collapsed
              ? "opacity-0 -translate-x-2 w-0 overflow-hidden pointer-events-none"
              : "opacity-100 translate-x-0"
          }
        `}
          >
            <p className="text-sm font-medium text-slate-900 truncate">
              Administrator
            </p>
            <p className="text-xs text-slate-500 truncate">admin@gmail.com</p>
          </div>

          {!collapsed && (
            <button
              onClick={handleLogout}
              title="Logout"
              className="
            w-9 h-9 rounded-lg
            flex items-center justify-center
            text-slate-600
            hover:bg-slate-100
            transition
            shrink-0
          "
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
