"use client";

import { useAuth } from "@/hooks/useAuth";
import { db, auth } from "@/lib/firebase";
import {
  collection,
  query,
  where,
  onSnapshot,
  getDocs,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  User,
  Mail,
  LogOut,
  Loader2,
  Plus,
  Calendar,
  ArrowRight,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import Link from "next/link";

/* ================= TYPES ================= */
interface UserStats {
  curhatCount: number;
  totalLikes: number;
  totalComments: number;
}

export default function ProfilePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState<UserStats>({
    curhatCount: 0,
    totalLikes: 0,
    totalComments: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [joinedDate, setJoinedDate] = useState<Date | null>(null);

  /* ================= FETCH STATS ================= */
  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, "curhat"), where("uid", "==", user.uid));

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      let curhatLikes = 0;
      let commentLikes = 0;
      let replyLikes = 0;
      let totalComments = 0;

      /* ===== HITUNG LIKES CURHAT ===== */
      snapshot.docs.forEach((doc) => {
        const data = doc.data();
        curhatLikes += Array.isArray(data.likes) ? data.likes.length : 0;
      });

      /* ===== HITUNG KOMENTAR + LIKES KOMENTAR & REPLY ===== */
      await Promise.all(
        snapshot.docs.map(async (docSnap) => {
          const commentsSnap = await getDocs(
            collection(db, "curhat", docSnap.id, "comments")
          );

          totalComments += commentsSnap.size;

          await Promise.all(
            commentsSnap.docs.map(async (commentDoc) => {
              const commentData = commentDoc.data();

              // likes komentar
              commentLikes += Array.isArray(commentData.likes)
                ? commentData.likes.length
                : 0;

              // replies
              const repliesSnap = await getDocs(
                collection(
                  db,
                  "curhat",
                  docSnap.id,
                  "comments",
                  commentDoc.id,
                  "replies"
                )
              );

              repliesSnap.docs.forEach((replyDoc) => {
                const replyData = replyDoc.data();
                replyLikes += Array.isArray(replyData.likes)
                  ? replyData.likes.length
                  : 0;
              });
            })
          );
        })
      );

      setStats({
        curhatCount: snapshot.size,
        totalLikes: curhatLikes + commentLikes + replyLikes,
        totalComments,
      });

      setStatsLoading(false);
    });

    if (user.metadata?.creationTime) {
      setJoinedDate(new Date(user.metadata.creationTime));
    }

    return () => unsubscribe();
  }, [user]);

  /* ================= LOGOUT ================= */
  const handleLogout = async () => {
    if (logoutLoading) return;

    const confirmed = window.confirm(
      "Apakah Anda yakin ingin keluar dari akun ini?"
    );
    if (!confirmed) return;

    setLogoutLoading(true);
    try {
      await signOut(auth);
      router.push("/");
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setLogoutLoading(false);
    }
  };

  /* ================= LOADING ================= */
  if (loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center text-center px-4">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
        <h3 className="font-semibold text-slate-900">Memuat Profil</h3>
        <p className="text-sm text-slate-600 mt-1">
          Menyiapkan data akun Anda...
        </p>
      </div>
    );
  }

  if (!user) return null;

  /* ================= PAGE ================= */
  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Profil Saya</h1>
            <p className="text-sm text-slate-600">
              Informasi dan aktivitas akun
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              user.isAnonymous
                ? "bg-amber-50 text-amber-700 border border-amber-200"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
            }`}
          >
            {user.isAnonymous ? "Akun Anonim" : "Akun Terdaftar"}
          </span>

          <button
            onClick={handleLogout}
            disabled={logoutLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
          >
            {logoutLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogOut className="w-4 h-4" />
            )}
            Keluar
          </button>
        </div>
      </div>

      {/* GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT */}
        <div className="lg:col-span-2 space-y-8">
          {/* PROFILE CARD */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="p-6 md:p-8 flex flex-col md:flex-row gap-8">
              <div className="w-28 h-28 rounded-2xl bg-linear-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow">
                <User className="w-14 h-14 text-white" />
              </div>

              <div className="flex-1 space-y-4">
                <h2 className="text-2xl font-bold text-slate-900">
                  {user.displayName || "Pengguna Curhat"}
                </h2>

                <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    {user.email || "Tidak ada email"}
                  </div>

                  {joinedDate && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      {joinedDate.toLocaleDateString("id-ID")}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-medium">
                    UID: {user.uid.slice(0, 10)}…
                  </span>
                  <span className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-medium">
                    {user.isAnonymous ? "Guest" : "Firebase Auth"}
                  </span>
                </div>
              </div>
            </div>

            {/* STATS */}
            <div className="grid grid-cols-2 md:grid-cols-4 border-t border-slate-100">
              {[
                ["Curhat", stats.curhatCount],
                ["Likes", stats.totalLikes],
                ["Komentar", stats.totalComments],
                ["Status", user.isAnonymous ? "Anonim" : "Aktif"],
              ].map(([label, value], i) => (
                <div
                  key={i}
                  className="p-5 text-center border-r last:border-r-0 border-slate-100"
                >
                  <div className="text-xl font-bold text-slate-900">
                    {statsLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin mx-auto" />
                    ) : (
                      value
                    )}
                  </div>
                  <div className="text-sm text-slate-600 mt-1">{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* QUICK ACTIONS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* TULIS CURHAT */}
            <Link
              href="/buat-curhat"
              className="
      group relative overflow-hidden
      rounded-2xl border border-indigo-200
      bg-linear-to-br from-indigo-50 via-indigo-50 to-white
      p-6 sm:p-7
      flex items-center justify-between
      transition-all duration-300
      hover:-translate-y-1 hover:shadow-xl hover:border-indigo-300
    "
            >
              {/* Glow */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition">
                <div className="absolute -inset-10 bg-linear-to-r from-indigo-400/10 via-purple-400/10 to-indigo-400/10 blur-2xl" />
              </div>

              <div className="relative flex items-center gap-4">
                <div
                  className="
          w-14 h-14 rounded-xl
          bg-linear-to-br from-indigo-600 to-purple-600
          flex items-center justify-center
          shadow-md
          group-hover:scale-105 transition
        "
                >
                  <Plus className="w-6 h-6 text-white" />
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    Tulis Curhat
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Bagikan cerita dan perasaanmu
                  </p>
                </div>
              </div>

              <ArrowRight
                className="
        relative w-5 h-5 text-indigo-600
        opacity-0 -translate-x-1
        group-hover:opacity-100 group-hover:translate-x-1
        transition
      "
              />
            </Link>

            {/* JELAJAHI CURHAT */}
            <Link
              href="/curhat"
              className="
      group relative overflow-hidden
      rounded-2xl border border-slate-200
      bg-linear-to-br from-white via-slate-50 to-slate-100
      p-6 sm:p-7
      flex items-center justify-between
      transition-all duration-300
      hover:-translate-y-1 hover:shadow-xl hover:border-slate-300
    "
            >
              {/* Glow */}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition">
                <div className="absolute -inset-10 bg-linear-to-r from-slate-400/10 via-slate-300/10 to-slate-400/10 blur-2xl" />
              </div>

              <div className="relative flex items-center gap-4">
                <div
                  className="
          w-14 h-14 rounded-xl
          bg-linear-to-br from-slate-600 to-slate-700
          flex items-center justify-center
          shadow-md
          group-hover:scale-105 transition
        "
                >
                  <Users className="w-6 h-6 text-white" />
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    Jelajahi Curhat
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Lihat cerita dari pengguna lain
                  </p>
                </div>
              </div>

              <ArrowRight
                className="
        relative w-5 h-5 text-slate-600
        opacity-0 -translate-x-1
        group-hover:opacity-100 group-hover:translate-x-1
        transition
      "
              />
            </Link>
          </div>
        </div>

        {/* RIGHT */}
        <div className="space-y-6">
          <div className="bg-slate-900 text-white rounded-2xl p-6 shadow">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Ringkasan Aktivitas
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span>Curhat</span>
                <span>{stats.curhatCount}</span>
              </div>
              <div className="flex justify-between">
                <span>Likes</span>
                <span>{stats.totalLikes}</span>
              </div>
              <div className="flex justify-between">
                <span>Komentar</span>
                <span>{stats.totalComments}</span>
              </div>
              <div className="flex justify-between">
                <span>Interaksi</span>
                <span>{stats.totalLikes + stats.totalComments}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
