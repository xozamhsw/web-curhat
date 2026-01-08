"use client";

import { db } from "@/lib/firebase";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { useEffect, useState } from "react";
import { Curhat } from "@/types/curhat";
import CurhatList from "@/components/view/CurhatList";
import { Loader2, AlertTriangle } from "lucide-react";
import Link from "next/link";

export default function CurhatListPage() {
  const [data, setData] = useState<Curhat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter] = useState<
    "all" | "popular" | "recent"
  >("recent");

  useEffect(() => {
    let mounted = true;

    async function fetchCurhat() {
      try {
        setLoading(true);
        setError(null);

        const q = query(collection(db, "curhat"), orderBy("createdAt", "desc"));

        const snap = await getDocs(q);

        const result: Curhat[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Curhat, "id">),
        }));

        if (mounted) {
          setData(result);
        }
      } catch (err) {
        console.error("Gagal mengambil curhat:", err);
        if (mounted) {
          setError("Gagal memuat curhat. Silakan refresh halaman.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchCurhat();
    return () => {
      mounted = false;
    };
  }, []);

  /* ===============================
     HELPER: NORMALIZE CREATED AT
     =============================== */
  const getTime = (createdAt: Curhat["createdAt"]): number => {
    if (!createdAt) return 0;

    // Firestore Timestamp
    if (
      typeof createdAt === "object" &&
      createdAt !== null &&
      "toDate" in createdAt &&
      typeof (createdAt as any).toDate === "function"
    ) {
      return (createdAt as any).toDate().getTime();
    }

    // number (epoch)
    if (typeof createdAt === "number") {
      return createdAt;
    }

    // string (ISO)
    if (typeof createdAt === "string") {
      const t = new Date(createdAt).getTime();
      return isNaN(t) ? 0 : t;
    }

    return 0;
  };

  /* ===============================
     FILTER & SORT
     =============================== */
  const filteredData = data.filter((item) => {
    if (activeFilter === "popular") {
      return (item.likes?.length || 0) > 5;
    }
    return true;
  });

  const sortedData = [...filteredData].sort((a, b) => {
    if (activeFilter === "popular") {
      return (b.likes?.length || 0) - (a.likes?.length || 0);
    }
    return getTime(b.createdAt) - getTime(a.createdAt);
  });

  /* ===============================
     LOADING STATE
     =============================== */
  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-600 mx-auto" />
          <h3 className="text-lg font-semibold text-slate-900 mt-4">
            Memuat Curhat
          </h3>
          <p className="text-slate-600">
            Mengambil semua curhat dari database...
          </p>
        </div>
      </main>
    );
  }

  /* ===============================
     ERROR STATE
     =============================== */
  if (error) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-10 text-center">
          <AlertTriangle className="w-10 h-10 text-red-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-red-900 mb-2">
            Gagal Memuat Data
          </h2>
          <p className="text-red-800 mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 transition"
          >
            <Loader2 className="w-4 h-4" />
            Coba Lagi
          </button>
        </div>
      </main>
    );
  }

  /* ===============================
     MAIN CONTENT
     =============================== */
  return (
    <main className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      {/* HEADER */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Semua Curhat</h1>
        <p className="text-slate-600 max-w-3xl">
          Kumpulan cerita dan curahan hati dari berbagai pengguna.
        </p>
      </div>

      {/* CONTENT */}
      {sortedData.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-12 text-center">
          <h3 className="text-xl font-semibold text-slate-900 mb-2">
            Belum ada curhat
          </h3>
          <p className="text-slate-600 mb-6">
            Jadilah yang pertama membagikan ceritamu.
          </p>
          <Link
            href="/buat-curhat"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition"
          >
            + Mulai Curhat
          </Link>
        </div>
      ) : (
        <CurhatList data={sortedData} />
      )}
    </main>
  );
}
