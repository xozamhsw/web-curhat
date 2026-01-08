"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  collection,
  getDocs,
  orderBy,
  query,
  deleteDoc,
  doc,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  Flag,
  AlertTriangle,
  Trash2,
  Eye,
  Shield,
  BarChart3,
  Loader2,
  FileText,
  User,
  RefreshCw,
  MessageCircle,
  MessageSquare,
  CheckCircle,
  Heart,
  Calendar,
  Search,
  Clock,
  TrendingUp,
  Users,
  Mail,
  Ban,
} from "lucide-react";
import Link from "next/link";
import ConfirmModal from "@/components/ui/ConfirmModal";

/* ================= TYPES ================= */

interface ReportItem {
  id: string;
  type: "curhat" | "comment" | "reply";
  content: string;
  authorId: string;
  reportedBy: string;
  curhatId: string;
  commentId?: string;
  replyId?: string;
  reportedAt: any;
  status: "pending" | "resolved";
  likes?: number;
  authorName?: string;
}

interface ReportStats {
  totalReports: number;
  curhatReports: number;
  commentReports: number;
  replyReports: number;
  resolvedReports: number;
  pendingReports: number;
}

/* ================= PAGE ================= */

export default function AdminReportsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [reportData, setReportData] = useState<ReportItem[]>([]);
  const [activeTab, setActiveTab] = useState<
    "all" | "curhat" | "comment" | "reply" | "resolved"
  >("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [stats, setStats] = useState<ReportStats>({
    totalReports: 0,
    curhatReports: 0,
    commentReports: 0,
    replyReports: 0,
    resolvedReports: 0,
    pendingReports: 0,
  });

  /* ===== Confirm Modal State ===== */
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null);
  const [actionType, setActionType] = useState<"resolve" | "delete" | null>(
    null
  );

  /* ================= AUTH ================= */

  useEffect(() => {
    const isAdmin = sessionStorage.getItem("adminLoggedIn");
    if (!isAdmin) router.push("/admin/login");
  }, [router]);

  /* ================= FETCH REPORTS - DIPERBAIKI DENGAN LIKES ================= */

  async function fetchReports() {
    try {
      setLoading(true);

      // Fetch reports utama
      const snap = await getDocs(
        query(collection(db, "reports"), orderBy("reportedAt", "desc"))
      );

      const reports: ReportItem[] = [];

      // Fetch semua data yang diperlukan untuk mendapatkan likes
      const curhatsSnapshot = await getDocs(
        query(collection(db, "curhat"), orderBy("createdAt", "desc"))
      );

      // Buat map untuk menyimpan likes dari semua tipe konten
      const likesMap = new Map();

      // Process curhats untuk likes
      for (const curhatDoc of curhatsSnapshot.docs) {
        const curhatId = curhatDoc.id;
        const curhatData = curhatDoc.data();

        // Simpan likes dari curhat
        likesMap.set(`curhat_${curhatId}`, {
          likes: curhatData.likes?.length || 0,
        });

        // Fetch comments untuk curhat ini
        const commentsSnapshot = await getDocs(
          query(
            collection(db, "curhat", curhatId, "comments"),
            orderBy("createdAt", "desc")
          )
        );

        // Process comments untuk likes
        for (const commentDoc of commentsSnapshot.docs) {
          const commentId = commentDoc.id;
          const commentData = commentDoc.data();

          // Simpan likes dari comment
          likesMap.set(`comment_${curhatId}_${commentId}`, {
            likes: commentData.likes?.length || 0,
          });

          // Fetch replies untuk comment ini
          const repliesSnapshot = await getDocs(
            query(
              collection(
                db,
                "curhat",
                curhatId,
                "comments",
                commentId,
                "replies"
              ),
              orderBy("createdAt", "desc")
            )
          );

          // Process replies untuk likes
          for (const replyDoc of repliesSnapshot.docs) {
            const replyId = replyDoc.id;
            const replyData = replyDoc.data();

            // Simpan likes dari reply
            likesMap.set(`reply_${curhatId}_${commentId}_${replyId}`, {
              likes: replyData.likes?.length || 0,
            });
          }
        }
      }

      // Process reports dengan data likes yang sudah dikumpulkan
      for (const docSnap of snap.docs) {
        const d = docSnap.data();
        const reportId = docSnap.id;
        const reportType = d.type || "curhat";
        const curhatId = d.curhatId || "";
        const commentId = d.commentId;
        const replyId = d.replyId;

        // Tentukan key untuk mencari likes
        let likesKey = "";
        let likesCount = 0;

        if (reportType === "curhat" && curhatId) {
          likesKey = `curhat_${curhatId}`;
          const likeData = likesMap.get(likesKey);
          likesCount = likeData?.likes || 0;
        } else if (reportType === "comment" && curhatId && commentId) {
          likesKey = `comment_${curhatId}_${commentId}`;
          const likeData = likesMap.get(likesKey);
          likesCount = likeData?.likes || 0;
        } else if (reportType === "reply" && curhatId && commentId && replyId) {
          likesKey = `reply_${curhatId}_${commentId}_${replyId}`;
          const likeData = likesMap.get(likesKey);
          likesCount = likeData?.likes || 0;
        }

        // Jika tidak ditemukan di map, gunakan nilai dari report atau 0
        if (likesCount === 0 && d.likes !== undefined) {
          likesCount = d.likes;
        }

        reports.push({
          id: reportId,
          type: reportType,
          content: d.content || "Tidak ada konten",
          authorId: d.authorId || "unknown",
          reportedBy: d.reportedBy || "Anonim",
          curhatId: curhatId,
          commentId: commentId,
          replyId: replyId,
          reportedAt: d.reportedAt,
          status: d.status || "pending",
          likes: likesCount,
          authorName: d.authorName || "User",
        });
      }

      setReportData(reports);

      const pendingReports = reports.filter((r) => r.status === "pending");
      setStats({
        totalReports: reports.length,
        resolvedReports: reports.filter((r) => r.status === "resolved").length,
        pendingReports: pendingReports.length,
        curhatReports: pendingReports.filter((r) => r.type === "curhat").length,
        commentReports: pendingReports.filter((r) => r.type === "comment")
          .length,
        replyReports: pendingReports.filter((r) => r.type === "reply").length,
      });
    } catch (err) {
      console.error("Error fetching reports:", err);
      alert("Gagal memuat laporan");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchReports();
  }, []);

  /* ================= ACTIONS ================= */

  async function handleResolveReport(report: ReportItem) {
    try {
      await updateDoc(doc(db, "reports", report.id), {
        status: "resolved",
      });
      fetchReports();
      alert("Laporan berhasil ditandai selesai");
    } catch (error) {
      console.error(error);
      alert("Gagal menyelesaikan laporan");
    }
  }

  async function handleDeleteReport(report: ReportItem) {
    try {
      await deleteDoc(doc(db, "reports", report.id));
      fetchReports();
      alert("Laporan berhasil dihapus");
    } catch (error) {
      console.error(error);
      alert("Gagal menghapus laporan");
    }
  }

  /* ================= FILTER ================= */

  const filteredReports = reportData.filter((r) => {
    // Tab filter
    const tabFilter =
      activeTab === "resolved"
        ? r.status === "resolved"
        : activeTab === "all"
        ? r.status === "pending"
        : r.type === activeTab && r.status === "pending";

    // Search filter
    const searchFilter =
      !searchTerm ||
      r.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.reportedBy.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.authorName?.toLowerCase().includes(searchTerm.toLowerCase());

    return tabFilter && searchFilter;
  });

  const unresolvedCount = reportData.filter(
    (r) => r.status === "pending"
  ).length;

  /* ================= LOADING ================= */

  if (loading) {
    return (
      <main className="px-4 py-8 lg:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-slate-900">
            Kelola Laporan
          </h1>
          <p className="text-sm text-slate-600">
            Monitor dan kelola semua laporan pengguna
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Shield className="w-4 h-4 text-slate-600" />
            <span className="font-medium text-slate-700">
              Sedang Memuat Laporan...
            </span>
          </div>
          
          <div className="p-12 text-center text-slate-600">
            Memuat laporan...
          </div>
        </div>
      </main>
    );
  }

  /* ================= COMPONENTS ================= */

  const TypeBadge = ({ type }: { type: "curhat" | "comment" | "reply" }) => {
    const config = {
      curhat: { color: "bg-blue-100 text-blue-800", icon: "📝" },
      comment: { color: "bg-purple-100 text-purple-800", icon: "💬" },
      reply: { color: "bg-pink-100 text-pink-800", icon: "↩️" },
    };
    return (
      <span
        className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 ${config[type].color}`}
      >
        {config[type].icon} {type.toUpperCase()}
      </span>
    );
  };

  const StatusBadge = ({ status }: { status: "pending" | "resolved" }) => {
    if (status === "resolved") {
      return (
        <span className="px-3 py-1.5 rounded-lg bg-green-100 text-green-800 text-sm font-medium flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          SELESAI
        </span>
      );
    }
    return (
      <span className="px-3 py-1.5 rounded-lg bg-red-100 text-red-800 text-sm font-medium flex items-center gap-2">
        <AlertTriangle className="w-4 h-4" />
        PENDING
      </span>
    );
  };

  /* ================= RENDER ================= */

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
            <div>
              <div className="flex items-center gap-4 mb-3">
                <div className="w-12 h-12 rounded-xl bg-linear-to-r from-blue-600 to-purple-600 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">
                    Report Management
                  </h1>
                  <p className="text-gray-600 mt-1">
                    Monitor dan kelola semua laporan pengguna
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 mt-4 text-sm">
                <div className="flex items-center gap-2 text-gray-700">
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                  <span>{stats.totalReports} total laporan</span>
                </div>
                <div className="w-1 h-1 rounded-full bg-gray-300"></div>
                <div className="flex items-center gap-2 text-gray-700">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>{stats.pendingReports} butuh tindakan</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={fetchReports}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors shadow-sm"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            {[
              {
                title: "Total Aktif",
                value: stats.pendingReports,
                icon: <Flag className="w-5 h-5" />,
                color: "text-red-600",
                bgColor: "bg-red-50",
              },
              {
                title: "Curhat",
                value: stats.curhatReports,
                icon: <FileText className="w-5 h-5" />,
                color: "text-amber-600",
                bgColor: "bg-amber-50",
              },
              {
                title: "Komentar",
                value: stats.commentReports,
                icon: <MessageCircle className="w-5 h-5" />,
                color: "text-blue-600",
                bgColor: "bg-blue-50",
              },
              {
                title: "Reply",
                value: stats.replyReports,
                icon: <MessageSquare className="w-5 h-5" />,
                color: "text-purple-600",
                bgColor: "bg-purple-50",
              },
              {
                title: "Selesai",
                value: stats.resolvedReports,
                icon: <CheckCircle className="w-5 h-5" />,
                color: "text-green-600",
                bgColor: "bg-green-50",
              },
            ].map((stat, index) => (
              <div
                key={index}
                className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">
                      {stat.title}
                    </p>
                    <p className={`text-2xl font-bold ${stat.color}`}>
                      {stat.value}
                    </p>
                  </div>
                  <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                    <div className={stat.color}>{stat.icon}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* Search Input */}
              <div className="flex-1 max-w-lg">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Cari laporan..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm("")}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "all", label: "Semua Aktif", count: unresolvedCount },
                  { id: "curhat", label: "Curhat", count: stats.curhatReports },
                  {
                    id: "comment",
                    label: "Komentar",
                    count: stats.commentReports,
                  },
                  { id: "reply", label: "Reply", count: stats.replyReports },
                  {
                    id: "resolved",
                    label: "Selesai",
                    count: stats.resolvedReports,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                      activeTab === tab.id
                        ? "bg-blue-600 text-white shadow-sm"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs ${
                        activeTab === tab.id
                          ? "bg-white/20"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Reports Table */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
            {/* Table Header */}
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {activeTab === "curhat" && "Laporan Curhat"}
                    {activeTab === "comment" && "Laporan Komentar"}
                    {activeTab === "reply" && "Laporan Reply"}
                    {activeTab === "resolved" && "Laporan Selesai"}
                    {activeTab === "all" && "Semua Laporan"}
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    {filteredReports.length} dari {reportData.length} laporan
                  </p>
                </div>
              </div>
            </div>

            {/* Empty State */}
            {filteredReports.length === 0 ? (
              <div className="p-12 text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                  <Search className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Tidak ada laporan ditemukan
                </h3>
                <p className="text-gray-600">
                  {searchTerm
                    ? `Tidak ada hasil untuk "${searchTerm}"`
                    : "Tidak ada laporan yang sesuai dengan filter"}
                </p>
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="mt-4 text-sm text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Reset pencarian
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {filteredReports.map((report) => (
                  <div
                    key={report.id}
                    className="px-6 py-5 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex flex-col lg:flex-row gap-6">
                      {/* Report Content */}
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-3 mb-4">
                          <TypeBadge type={report.type} />
                          <StatusBadge status={report.status} />
                          <div className="flex items-center gap-2 text-sm text-gray-500 ml-auto">
                            <Clock className="w-4 h-4" />
                            <span>
                              {report.reportedAt?.toDate
                                ? new Date(
                                    report.reportedAt.toDate()
                                  ).toLocaleDateString("id-ID")
                                : "-"}
                            </span>
                          </div>
                        </div>

                        {/* Content */}
                        <div className="mb-4">
                          <p className="text-gray-800 leading-relaxed line-clamp-2">
                            {report.content}
                          </p>
                        </div>

                        {/* Metadata dengan Likes */}
                        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4" />
                            <span className="font-medium">
                              Dilaporkan: {report.reportedBy}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="bg-gray-100 px-2 py-1 rounded text-xs">
                              ID: {report.authorId?.substring(0, 8)}...
                            </span>
                          </div>

                          {/* Likes Section - Diperbaiki */}
                          {report.likes !== undefined && report.likes > 0 ? (
                            <div className="flex items-center gap-1 text-red-500">
                              <Heart className="w-4 h-4 fill-current" />
                              <span className="font-medium">
                                {report.likes} likes
                              </span>
                            </div>
                          ) : report.likes !== undefined &&
                            report.likes === 0 ? (
                            <div className="flex items-center gap-1 text-gray-400">
                              <Heart className="w-4 h-4" />
                              <span>0 likes</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 text-gray-400">
                              <Heart className="w-4 h-4" />
                              <span>No likes data</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="lg:w-64 shrink-0">
                        <div className="space-y-3">
                          {report.type === "curhat" && report.curhatId && (
                            <Link
                              href={`/curhat/${report.curhatId}`}
                              target="_blank"
                              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-colors text-sm font-medium"
                            >
                              <Eye className="w-4 h-4" />
                              Lihat Curhat
                            </Link>
                          )}

                          <div className="flex gap-2">
                            {report.status === "pending" && (
                              <button
                                onClick={() => {
                                  setSelectedReport(report);
                                  setActionType("resolve");
                                  setConfirmOpen(true);
                                }}
                                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-green-300 bg-green-50 text-green-700 hover:bg-green-100 hover:border-green-400 transition-colors text-sm font-medium"
                              >
                                <CheckCircle className="w-4 h-4" />
                                Selesaikan
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setSelectedReport(report);
                                setActionType("delete");
                                setConfirmOpen(true);
                              }}
                              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-red-300 bg-red-50 text-red-700 hover:bg-red-100 hover:border-red-400 transition-colors text-sm font-medium"
                            >
                              <Trash2 className="w-4 h-4" />
                              Hapus
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Stats */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Statistik</h4>
                <p className="text-sm text-gray-600">Ringkasan</p>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-600">Rasio Selesai</span>
                <span className="font-semibold text-gray-900">
                  {stats.totalReports > 0
                    ? Math.round(
                        (stats.resolvedReports / stats.totalReports) * 100
                      )
                    : 0}
                  %
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-600">Aktif</span>
                <span className="font-semibold text-gray-900">
                  {stats.pendingReports}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Tips</h4>
                <p className="text-sm text-gray-600">Moderasi</p>
              </div>
            </div>
            <ul className="text-sm text-gray-600 space-y-2">
              <li className="flex items-start gap-2">
                <span className="text-blue-600">•</span>
                <span>Verifikasi sebelum tindakan</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600">•</span>
                <span>Prioritaskan laporan urgent</span>
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-gray-600" />
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Update</h4>
                <p className="text-sm text-gray-600">Terakhir</p>
              </div>
            </div>
            <div className="text-sm text-gray-600">
              <p className="font-medium text-gray-900 mb-1">
                {new Date().toLocaleDateString("id-ID")}
              </p>
              <p>
                {new Date().toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Confirm Modal */}
      <ConfirmModal
        open={confirmOpen}
        variant={actionType === "delete" ? "danger" : "warning"}
        title={actionType === "delete" ? "Hapus Laporan?" : "Tandai Selesai?"}
        description={
          actionType === "delete"
            ? "Laporan akan dihapus permanen. Tindakan ini tidak dapat dibatalkan."
            : "Laporan akan dipindahkan ke arsip 'Selesai'."
        }
        confirmText={actionType === "delete" ? "Hapus" : "Tandai Selesai"}
        cancelText="Batal"
        onClose={() => {
          setConfirmOpen(false);
          setSelectedReport(null);
          setActionType(null);
        }}
        onConfirm={async () => {
          if (!selectedReport) return;

          if (actionType === "resolve") {
            await handleResolveReport(selectedReport);
          } else if (actionType === "delete") {
            await handleDeleteReport(selectedReport);
          }

          setConfirmOpen(false);
          setSelectedReport(null);
          setActionType(null);
        }}
      />
    </div>
  );
}