"use client";

import {
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  startAfter,
  QueryDocumentSnapshot,
  DocumentData,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { Curhat } from "@/types/curhat";
import CurhatList from "@/components/view/CurhatList";
import { Plus, RefreshCw, Loader2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";

const PAGE_SIZE = 5;

export default function HomePage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [data, setData] = useState<Curhat[]>([]);
  const [lastDoc, setLastDoc] =
    useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [, setRefreshing] = useState(false);

  /* ===============================
     AUTH GUARD (FIXED)
     =============================== */
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  /* ===============================
     FETCH DATA (ONLY IF LOGGED IN)
     =============================== */
  const fetchPage = async (
    after?: QueryDocumentSnapshot<DocumentData>,
    refresh = false
  ) => {
    if (!user || loading || (done && !refresh)) return;

    setLoading(true);
    if (refresh) setRefreshing(true);

    try {
      const q = after
        ? query(
            collection(db, "curhat"),
            orderBy("createdAt", "desc"),
            startAfter(after),
            limit(PAGE_SIZE)
          )
        : query(
            collection(db, "curhat"),
            orderBy("createdAt", "desc"),
            limit(PAGE_SIZE)
          );

      const snap = await getDocs(q);

      const items: Curhat[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Curhat, "id">),
      }));

      setData((prev) => {
        if (refresh) return items;
        const map = new Map(prev.map((i) => [i.id, i]));
        items.forEach((i) => map.set(i.id, i));
        return Array.from(map.values());
      });

      setLastDoc(snap.docs.at(-1) ?? null);
      if (snap.docs.length < PAGE_SIZE) setDone(true);
    } catch (err) {
      console.error("Fetch curhat error:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user) fetchPage();
  }, [user]);

  /* ===============================
     LOADING AUTH
     =============================== */
  if (authLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-indigo-600" />
      </main>
    );
  }

  /* ===============================
     BLOCK RENDER IF NOT LOGGED IN
     =============================== */
  if (!user) return null;

  /* ===============================
     MAIN UI
     =============================== */
  return (
    <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* HEADER */}
      <header className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center">
          <Sparkles className="text-indigo-600" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Selamat Datang{user.displayName ? `, ${user.displayName}` : ""}
          </h1>
          <p className="text-slate-600">
            Bagikan ceritamu & dengarkan cerita orang lain
          </p>
        </div>
      </header>

      {/* ACTIONS */}
      <div className="flex items-center gap-3">
        {/* PRIMARY BUTTON */}
        <Link
          href="/buat-curhat"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl
               bg-indigo-600 text-white font-semibold
               hover:bg-indigo-700
               focus:outline-none focus:ring-2 focus:ring-indigo-400
               transition-all shadow-sm"
        >
          <Plus size={18} />
          Tulis Curhat
        </Link>

        {/* SECONDARY BUTTON */}
        <button
          onClick={() => fetchPage(undefined, true)}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl
               border border-slate-300 text-slate-700 font-medium
               hover:bg-slate-100
               focus:outline-none focus:ring-2 focus:ring-slate-300
               transition-all"
        >
          <RefreshCw size={18} />
          Refresh
        </button>
      </div>

      {/* CONTENT */}
      {data.length === 0 && !loading ? (
        <p className="text-center text-slate-600 py-12">Belum ada curhat</p>
      ) : (
        <CurhatList data={data} />
      )}

      {/* LOAD MORE */}
      {!done && data.length > 0 && (
        <div className="text-center pt-6">
          <button
            onClick={() => fetchPage(lastDoc ?? undefined)}
            disabled={loading}
            className="px-6 py-3 rounded-xl border font-semibold hover:bg-slate-50 transition"
          >
            {loading ? "Memuat..." : "Muat Lebih Banyak"}
          </button>
        </div>
      )}
    </main>
  );
}

/* ===============================
   HELPER COMPONENTS
   =============================== */

function Stat({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="p-6 bg-white border rounded-xl flex items-center gap-4">
      <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
        {icon}
      </div>
      <div>
        <p className="text-sm text-slate-600">{title}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
    </div>
  );
}

function Info({ title, icon }: { title: string; icon: React.ReactNode }) {
  return (
    <div className="p-6 bg-slate-50 border rounded-xl flex items-center gap-4">
      <div className="w-10 h-10 bg-slate-200 rounded-lg flex items-center justify-center">
        {icon}
      </div>
      <p className="font-medium">{title}</p>
    </div>
  );
}

function sumLikes(data: Curhat[]) {
  return data.reduce((s, i) => s + (i.likes?.length || 0), 0);
}

function countUsers(data: Curhat[]) {
  return new Set(data.map((i) => i.uid)).size;
}
