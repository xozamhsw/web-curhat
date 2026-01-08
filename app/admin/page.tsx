"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  Shield,
  AlertTriangle,
  FileText,
  Flag,
  Eye,
  RefreshCw,
  LogOut,
  Search,
  Calendar,
  User,
  BarChart3,
  MessageCircle,
  Heart,
  CheckCircle,
  X,
} from "lucide-react";
import Link from "next/link";

interface CurhatData {
  reports: number;
  pendingReports: number;
  resolvedReports: number;
  id: string;
  content: string;
  displayName: string;
  uid: string;
  createdAt: any;
  likes: string[];
  commentCount: number;
}

interface ReportStats {
  totalCurhat: number;
  totalUsers: number;
  reportedCurhat: number;
  totalReports: number;
  pendingReports: number;
  resolvedReports: number;
  totalComments: number;
  totalReplies: number;
  curhatWithPendingReports: number;
  curhatWithResolvedReports: number;
}

export default function AdminReportsDashboard() {
  const router = useRouter();
  const [data, setData] = useState<CurhatData[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<ReportStats>({
    totalCurhat: 0,
    totalUsers: 0,
    reportedCurhat: 0,
    totalReports: 0,
    pendingReports: 0,
    resolvedReports: 0,
    totalComments: 0,
    totalReplies: 0,
    curhatWithPendingReports: 0,
    curhatWithResolvedReports: 0,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"all" | "pending" | "resolved">(
    "all"
  );

  /* ===== Check Admin Session ===== */
  useEffect(() => {
    const isAdmin = sessionStorage.getItem("adminLoggedIn");
    if (!isAdmin) {
      router.push("/login-admin");
    }
  }, [router]);

  async function fetchData() {
    try {
      setLoading(true);

      // ================= FETCH DATA REAL-TIME =================

      // 1. Fetch reports dari collection reports
      const reportsSnap = await getDocs(
        query(collection(db, "reports"), orderBy("reportedAt", "desc"))
      );

      // 2. Fetch curhat
      const curhatSnap = await getDocs(
        query(collection(db, "curhat"), orderBy("createdAt", "desc"))
      );

      // 3. Fetch users
      const usersSnap = await getDocs(collection(db, "users"));

      // ================= PROSES DATA =================

      // Hitung total reports dari collection reports
      const totalReports = reportsSnap.size;

      // Pisahkan reports menjadi pending dan resolved
      const pendingReports = reportsSnap.docs.filter(
        (doc) => doc.data().status === "pending"
      );
      const resolvedReports = reportsSnap.docs.filter(
        (doc) => doc.data().status === "resolved"
      );

      const pendingReportsCount = pendingReports.length;
      const resolvedReportsCount = resolvedReports.length;

      // Kelompokkan PENDING reports berdasarkan curhatId
      const pendingReportsByCurhat = new Map<string, number>();
      const resolvedReportsByCurhat = new Map<string, number>();

      const pendingCurhatIds = new Set<string>();
      const resolvedCurhatIds = new Set<string>();

      // Process pending reports
      for (const reportDoc of pendingReports) {
        const reportData = reportDoc.data();
        const curhatId = reportData.curhatId;

        if (curhatId) {
          const currentCount = pendingReportsByCurhat.get(curhatId) || 0;
          pendingReportsByCurhat.set(curhatId, currentCount + 1);
          pendingCurhatIds.add(curhatId);
        }
      }

      // Process resolved reports
      for (const reportDoc of resolvedReports) {
        const reportData = reportDoc.data();
        const curhatId = reportData.curhatId;

        if (curhatId) {
          const currentCount = resolvedReportsByCurhat.get(curhatId) || 0;
          resolvedReportsByCurhat.set(curhatId, currentCount + 1);
          resolvedCurhatIds.add(curhatId);
        }
      }

      // ================= PROSES CURHAT =================
      const curhatResult: CurhatData[] = [];
      let totalComments = 0;
      let totalReplies = 0;

      for (const curhatDoc of curhatSnap.docs) {
        const curhatId = curhatDoc.id;
        const curhat = {
          id: curhatId,
          ...curhatDoc.data(),
        } as CurhatData;

        // Ambil jumlah reports untuk curhat ini
        const pendingCount = pendingReportsByCurhat.get(curhatId) || 0;
        const resolvedCount = resolvedReportsByCurhat.get(curhatId) || 0;
        const totalCurhatReports = pendingCount + resolvedCount;

        // Fetch comments untuk statistik
        const commentsSnap = await getDocs(
          collection(db, "curhat", curhatId, "comments")
        );

        totalComments += commentsSnap.size;

        // Fetch replies untuk statistik
        for (const commentDoc of commentsSnap.docs) {
          const repliesSnap = await getDocs(
            collection(
              db,
              "curhat",
              curhatId,
              "comments",
              commentDoc.id,
              "replies"
            )
          );
          totalReplies += repliesSnap.size;
        }

        // Tambahkan data ke result
        curhatResult.push({
          ...curhat,
          reports: totalCurhatReports, // Total semua laporan
          pendingReports: pendingCount, // Hanya pending
          resolvedReports: resolvedCount, // Hanya resolved
        });
      }

      // ================= SET STATISTIK SEKALIGUS =================
      setStats({
        totalReports: totalReports,
        pendingReports: pendingReportsCount,
        resolvedReports: resolvedReportsCount,
        reportedCurhat: pendingCurhatIds.size + resolvedCurhatIds.size, // Semua curhat yang pernah dilaporkan
        totalComments: totalComments,
        totalReplies: totalReplies,
        totalCurhat: curhatSnap.size,
        totalUsers: usersSnap.size,
        curhatWithPendingReports: pendingCurhatIds.size,
        curhatWithResolvedReports: resolvedCurhatIds.size,
      });

      setData(curhatResult);
    } catch (error) {
      console.error("Error fetching data:", error);
      alert("Gagal memuat dashboard");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    sessionStorage.removeItem("adminLoggedIn");
    router.push("/login-admin");
  }

  useEffect(() => {
    fetchData();
  }, []);

  // Filter data based on view mode and search
  const filteredData = data.filter((curhat) => {
    // Filter by view mode
    if (viewMode === "pending" && curhat.pendingReports === 0) {
      return false;
    }
    if (viewMode === "resolved" && curhat.resolvedReports === 0) {
      return false;
    }

    // Filter by search term
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      return (
        curhat.content?.toLowerCase().includes(searchLower) ||
        curhat.uid?.toLowerCase().includes(searchLower) ||
        curhat.displayName?.toLowerCase().includes(searchLower)
      );
    }

    return true;
  });

  if (loading) {
    return (
      <main className="px-4 py-8 lg:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-slate-900">
            Admin Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            Monitor laporan curhat pengguna
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Shield className="w-4 h-4 text-slate-600" />
            <span className="font-medium text-slate-700">
              Sedang Memuat Dashboard...
            </span>
          </div>

          <div className="p-12 text-center text-slate-600">
            Memuat data dashboard...
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-white">
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-6">
            <div className="flex items-center gap-4 mb-4 sm:mb-0">
              <div className="w-12 h-12 rounded-xl bg-linear-to-br from-red-500 to-orange-500 flex items-center justify-center shadow-md">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Admin Dashboard
                </h1>
                <p className="text-gray-500 text-sm">
                  Monitor laporan curhat pengguna
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={fetchData}
                className="px-4 py-2.5 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors text-sm font-medium flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>

              <button
                onClick={handleLogout}
                className="px-4 py-2.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors text-sm font-medium flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Keluar
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">
                  Total Curhat
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {stats.totalCurhat}
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-500" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-500">
                {stats.totalUsers} pengguna
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">
                  Laporan Baru
                </p>
                <p className="text-2xl font-bold text-red-600 mt-1">
                  {stats.pendingReports}
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-500" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-500">
                {stats.curhatWithPendingReports} curhat perlu ditangani
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">
                  Laporan Selesai
                </p>
                <p className="text-2xl font-bold text-green-600 mt-1">
                  {stats.resolvedReports}
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-500" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-500">
                {stats.curhatWithResolvedReports} curhat ditangani
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">
                  Total Laporan
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {stats.totalReports}
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
                <Flag className="w-5 h-5 text-purple-500" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-500">Semua laporan</p>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Header with Filters */}
          <div className="p-6 border-b border-gray-100">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  Daftar Curhat
                </h2>
                <p className="text-gray-500 text-sm mt-1">
                  {viewMode === "pending"
                    ? "Curhat dengan laporan baru"
                    : viewMode === "resolved"
                    ? "Curhat dengan laporan selesai"
                    : "Semua curhat yang diposting"}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Cari curhat..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2.5 w-full sm:w-64 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm("")}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* View Mode Tabs */}
                <div className="flex bg-gray-100 p-1 rounded-lg">
                  <button
                    onClick={() => setViewMode("all")}
                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      viewMode === "all"
                        ? "bg-white text-red-600 shadow-sm"
                        : "text-gray-700 hover:text-gray-900"
                    }`}
                  >
                    Semua
                  </button>
                  <button
                    onClick={() => setViewMode("pending")}
                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      viewMode === "pending"
                        ? "bg-white text-red-600 shadow-sm"
                        : "text-gray-700 hover:text-gray-900"
                    }`}
                  >
                    Baru ({stats.curhatWithPendingReports})
                  </button>
                  <button
                    onClick={() => setViewMode("resolved")}
                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      viewMode === "resolved"
                        ? "bg-white text-green-600 shadow-sm"
                        : "text-gray-700 hover:text-gray-900"
                    }`}
                  >
                    Selesai ({stats.curhatWithResolvedReports})
                  </button>
                </div>

                {/* View Reports Button */}
                <Link
                  href="/admin/laporan"
                  className="px-4 py-2.5 rounded-lg bg-linear-to-r from-red-600 to-orange-600 text-white font-medium hover:from-red-700 hover:to-orange-700 transition-all text-sm flex items-center justify-center gap-2"
                >
                  <BarChart3 className="w-4 h-4" />
                  Detail Laporan
                </Link>
              </div>
            </div>
          </div>

          {/* Curhat List */}
          {filteredData.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                <FileText className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Tidak ada curhat ditemukan
              </h3>
              <p className="text-gray-500 max-w-md mx-auto">
                {searchTerm
                  ? `Tidak ada hasil untuk "${searchTerm}"`
                  : viewMode === "pending"
                  ? "Tidak ada curhat dengan laporan baru"
                  : viewMode === "resolved"
                  ? "Tidak ada curhat dengan laporan selesai"
                  : "Belum ada curhat yang dibuat"}
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-gray-100">
                {filteredData.map((curhat) => (
                  <div
                    key={curhat.id}
                    className="p-6 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex flex-col lg:flex-row gap-6">
                      {/* Content */}
                      <div className="flex-1">
                        <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                          {curhat.content}
                        </p>

                        {/* Metadata */}
                        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-gray-600">
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4" />
                            <span className="font-medium text-gray-700">
                              {curhat.displayName || "Anonim"}
                            </span>
                            <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                              {curhat.uid?.substring(0, 6)}...
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-4 h-4" />
                            <span>
                              {curhat.createdAt?.toDate
                                ? curhat.createdAt
                                    .toDate()
                                    .toLocaleDateString("id-ID")
                                : "Tanggal tidak tersedia"}
                            </span>
                          </div>

                          {/* Stats */}
                          <div className="flex items-center gap-3">
                            {curhat.likes?.length > 0 && (
                              <div className="flex items-center gap-1.5 text-red-500">
                                <Heart className="w-4 h-4 fill-current" />
                                <span>{curhat.likes.length}</span>
                              </div>
                            )}

                            {curhat.commentCount > 0 && (
                              <div className="flex items-center gap-1.5 text-blue-500">
                                <MessageCircle className="w-4 h-4" />
                                <span>{curhat.commentCount}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="lg:w-64 shrink-0">
                        <div className="flex flex-col items-start lg:items-end gap-3">
                          {/* Report Status */}
                          <div className="flex flex-col items-end gap-2">
                            {curhat.pendingReports > 0 ? (
                              <div className="px-3 py-1.5 rounded-full bg-red-50 text-red-700 text-sm font-medium inline-flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4" />
                                {curhat.pendingReports} laporan baru
                              </div>
                            ) : curhat.resolvedReports > 0 ? (
                              <div className="px-3 py-1.5 rounded-full bg-green-50 text-green-700 text-sm font-medium inline-flex items-center gap-2">
                                <CheckCircle className="w-4 h-4" />
                                {curhat.resolvedReports} selesai
                              </div>
                            ) : (
                              <div className="px-3 py-1.5 rounded-full bg-gray-100 text-gray-700 text-sm font-medium">
                                Tidak ada laporan
                              </div>
                            )}
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/curhat/${curhat.id}`}
                              target="_blank"
                              className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 text-sm font-medium flex items-center gap-2"
                            >
                              <Eye className="w-4 h-4" />
                              Lihat
                            </Link>
                            <Link
                              href={`/admin/laporan?curhat=${curhat.id}`}
                              className="px-3 py-1.5 rounded-lg border border-red-300 bg-red-50 text-red-700 hover:bg-red-100 text-sm font-medium flex items-center gap-2"
                            >
                              <Flag className="w-4 h-4" />
                              Laporan
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-sm text-gray-600">
                    Menampilkan{" "}
                    <span className="font-medium text-gray-900">
                      {filteredData.length}
                    </span>{" "}
                    dari{" "}
                    <span className="font-medium text-gray-900">
                      {data.length}
                    </span>{" "}
                    curhat
                  </p>
                  <div className="text-sm text-gray-600">
                    {viewMode === "all" && (
                      <span>
                        <span className="text-red-600 font-medium">
                          {
                            filteredData.filter((c) => c.pendingReports > 0)
                              .length
                          }
                        </span>{" "}
                        baru •{" "}
                        <span className="text-green-600 font-medium">
                          {
                            filteredData.filter((c) => c.resolvedReports > 0)
                              .length
                          }
                        </span>{" "}
                        selesai
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
