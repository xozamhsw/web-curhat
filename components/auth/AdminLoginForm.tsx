"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import Link from "next/link";
import {
  Lock,
  Shield,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
  Key,
  UserCheck,
} from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hardcoded admin credentials (untuk development)
  const ADMIN_EMAILS = ["admin@gmail.com"];
  const ADMIN_PASSWORD = "admin123"; // In production, use environment variables

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();

    if (!email || !password) {
      setError("Email dan password harus diisi");
      return;
    }

    // Check if it's an admin email (basic check)
    if (!ADMIN_EMAILS.includes(email.toLowerCase())) {
      setError("Email tidak terdaftar sebagai admin");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );
      const user = userCredential.user;

      // Verify admin status (in production, check Firestore or custom claims)
      if (user.email && ADMIN_EMAILS.includes(user.email.toLowerCase())) {
        // Store admin session
        sessionStorage.setItem("adminLoggedIn", "true");
        router.push("/admin");
      } else {
        await auth.signOut();
        setError("Akses admin ditolak");
      }
    } catch (err: any) {
      console.error("Admin login error:", err);

      if (err.code === "auth/user-not-found") {
        setError("Akun admin tidak ditemukan");
      } else if (err.code === "auth/wrong-password") {
        setError("Password admin salah");
      } else if (err.code === "auth/invalid-email") {
        setError("Format email tidak valid");
      } else {
        setError("Gagal masuk sebagai admin");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-linear-to-br from-slate-50 to-slate-100 py-8 px-4 flex items-center justify-center">
      <div className="w-full max-w-md">
        {/* Admin Login Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
          {/* Header */}
          <div className="p-8 pb-6">
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-red-100 to-orange-100 flex items-center justify-center mb-4 border-2 border-red-200">
                <Shield className="w-8 h-8 text-red-600" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900 mb-2">
                Admin Portal
              </h1>
              <p className="text-slate-600 text-sm">
                Masuk ke dashboard administrator
              </p>
            </div>

            {/* Warning Note */}
            <div className="mb-6 p-3 bg-amber-50 border border-amber-200 rounded-xl">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <p className="text-xs text-amber-800">
                  <strong>Hanya untuk administrator terotorisasi.</strong>{" "}
                  Halaman ini mengandung data sensitif.
                </p>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-red-800">{error}</p>
                </div>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleAdminLogin} className="space-y-4">
              {/* Email Input */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Email Admin
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2">
                    <UserCheck className="w-5 h-5 text-slate-400" />
                  </div>
                  <input
                    type="email"
                    placeholder="admin.."
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 disabled:bg-slate-100 disabled:cursor-not-allowed transition"
                    required
                  />
                </div>
              </div>

              {/* Password Input */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Password Admin
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2">
                    <Key className="w-5 h-5 text-slate-400" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Masukkan password admin"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    className="w-full pl-11 pr-11 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 disabled:bg-slate-100 disabled:cursor-not-allowed transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 rounded-lg transition"
                    disabled={loading}
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5 text-slate-500" />
                    ) : (
                      <Eye className="w-5 h-5 text-slate-500" />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-linear-to-r from-red-600 to-orange-600 text-white font-semibold hover:from-red-700 hover:to-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-5 h-5" />
                    <span>Masuk sebagai Admin</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Footer */}
          <div className="px-8 py-6 bg-slate-50 border-t border-slate-100">
            <div className="text-center">
              <p className="text-sm text-slate-600 mb-2">
                Bukan administrator?
              </p>
              <Link
                href="/"
                className="inline-flex items-center justify-center w-full px-6 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 font-medium hover:bg-slate-50 transition"
              >
                Kembali ke Aplikasi
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
