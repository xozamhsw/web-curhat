"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  Menu,
  X,
  MessageSquare,
  User,
  Home,
  LogIn,
  LogOut,
  Sparkles,
} from "lucide-react";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/hooks/useAuth";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const { user, loading } = useAuth();

  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  /* ===============================
     SCROLL EFFECT
     =============================== */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* ===============================
     LOGOUT (FIXED)
     =============================== */
  const handleLogout = async () => {
    try {
      setOpen(false);
      await signOut(auth);

      // ⬇️ penting untuk App Router
      router.replace("/login");
      router.refresh();
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  /* ===============================
     NAV LINKS
     =============================== */
  const navLinks = [
    { name: "Beranda", path: "/", icon: Home },
    { name: "Curhat", path: "/curhat", icon: MessageSquare },
    { name: "Profil", path: "/profile", icon: User },
  ];

  const isActive = (path: string) =>
    pathname === path
      ? "bg-indigo-50 text-indigo-600 font-semibold"
      : "text-slate-700 hover:bg-slate-50 hover:text-indigo-600";

  /* ===============================
     RENDER
     =============================== */
  return (
    <header
      className={`sticky top-0 z-50 transition-all ${
        scrolled
          ? "bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm"
          : "bg-white border-b border-slate-100"
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* LOGO */}
        <Link
          href="/"
          onClick={() => setOpen(false)}
          className="flex items-center gap-2 font-bold text-lg"
        >
          <div className="w-8 h-8 rounded-lg bg-linear-to-r from-indigo-600 to-purple-600 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="bg-linear-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            Curhat
          </span>
        </Link>

        {/* DESKTOP MENU */}
        <div className="hidden md:flex items-center gap-1">
          {navLinks.map(({ name, path, icon: Icon }) => (
            <Link
              key={path}
              href={path}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm transition ${isActive(
                path
              )}`}
            >
              <Icon className="w-4 h-4" />
              {name}
            </Link>
          ))}
        </div>

        {/* RIGHT ACTIONS */}
        <div className="flex items-center gap-3">

          {/* AUTH (DESKTOP) */}
          {loading ? null : user ? (
            <button
              onClick={handleLogout}
              className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-300 text-red-600 text-sm font-medium hover:bg-red-50 transition"
            >
              <LogOut className="w-4 h-4" />
              Keluar
            </button>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Link
                href="/login"
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm hover:bg-slate-50 transition"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition"
              >
                Daftar
              </Link>
            </div>
          )}

          {/* MOBILE BUTTON */}
          <button
            onClick={() => setOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg border border-slate-300 hover:bg-slate-50 transition"
            aria-label="Toggle menu"
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </nav>

      {/* MOBILE MENU */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ${
          open ? "max-h-125 border-t border-slate-200" : "max-h-0"
        }`}
      >
        <div className="px-4 py-4 space-y-2 bg-white">
          {navLinks.map(({ name, path, icon: Icon }) => (
            <Link
              key={path}
              href={path}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition ${isActive(
                path
              )}`}
            >
              <Icon className="w-4 h-4" />
              {name}
            </Link>
          ))}

          {/* AUTH (MOBILE) */}
          {loading ? null : user ? (
            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl border border-red-300 text-red-600 text-sm font-medium hover:bg-red-50"
            >
              <LogOut className="w-4 h-4" />
              Keluar
            </button>
          ) : (
            <>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
              >
                <LogIn className="w-4 h-4" />
                Masuk
              </Link>
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center w-full px-4 py-3 rounded-xl bg-slate-100 text-sm font-medium"
              >
                Daftar Akun
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
