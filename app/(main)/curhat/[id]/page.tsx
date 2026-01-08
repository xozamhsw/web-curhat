"use client";

import { useParams, useRouter } from "next/navigation";
import { db } from "@/lib/firebase";
import { doc, getDoc, deleteDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { Curhat } from "@/types/curhat";
import CurhatActions from "@/components/view/CurhatActions";
import CommentForm from "@/components/view/CommentForm";
import CommentList from "@/components/view/CommentList";
import { ArrowLeft, User, Clock, AlertTriangle, Trash2 } from "lucide-react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { useAuth } from "@/hooks/useAuth";
import toast from "react-hot-toast";
import ConfirmModal from "@/components/ui/ConfirmModal"; // Import ConfirmModal

export default function CurhatDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [data, setData] = useState<Curhat | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const getTimestamp = (createdAt: Curhat["createdAt"]): Date | null => {
    if (!createdAt) return null;
    if (typeof createdAt === "object" && "toDate" in createdAt)
      return (createdAt as any).toDate();
    return new Date(createdAt);
  };

  useEffect(() => {
    let mounted = true;

    async function fetchDetail() {
      try {
        setLoading(true);
        if (!id) throw new Error("ID tidak ditemukan");

        const snap = await getDoc(doc(db, "curhat", id));
        if (!snap.exists()) throw new Error("Curhat tidak ditemukan");

        if (mounted) {
          setData({ id: snap.id, ...snap.data() } as Curhat);
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Terjadi kesalahan";
        setError(errorMessage);
        toast.error(errorMessage);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchDetail();
    return () => {
      mounted = false;
    };
  }, [id]);

  async function handleDeleteCurhat() {
    if (!data || !user) return;

    try {
      setIsDeleting(true);
      await deleteDoc(doc(db, "curhat", data.id));

      toast.success("Curhat berhasil dihapus", {
        duration: 3000,
        icon: "🗑️",
      });

      router.push("/curhat");
    } catch (err) {
      console.error(err);
      toast.error("Gagal menghapus curhat. Silakan coba lagi.");
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  }

  const openDeleteModal = () => {
    if (!isOwner) return;
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    if (isDeleting) return;
    setShowDeleteModal(false);
  };

  if (loading) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-8 text-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-600">Memuat curhat...</p>
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-8 text-center">
        <AlertTriangle className="mx-auto mb-3 text-amber-600 w-12 h-12" />
        <h3 className="text-lg font-semibold text-slate-900 mb-2">
          {error ? "Terjadi Kesalahan" : "Curhat Tidak Ditemukan"}
        </h3>
        <p className="text-slate-600 mb-6">
          {error || "Curhat yang Anda cari tidak ditemukan."}
        </p>
        <Link
          href="/curhat"
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Curhat
        </Link>
      </main>
    );
  }

  const timestamp = getTimestamp(data.createdAt);
  const timeAgo = timestamp
    ? formatDistanceToNow(timestamp, { addSuffix: true, locale: idLocale })
    : "Baru saja";

  const isOwner = user?.uid === data.uid;

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={showDeleteModal}
        title="Hapus Curhat"
        description="Apakah Anda yakin ingin menghapus curhat ini? Tindakan ini tidak dapat dibatalkan."
        confirmText={isDeleting ? "Menghapus..." : "Hapus"}
        cancelText="Batal"
        variant="danger"
        onConfirm={handleDeleteCurhat}
        onClose={closeDeleteModal}
      />

      <Link
        href="/curhat"
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-indigo-600 mb-4 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Daftar Curhat
      </Link>

      {/* Curhat Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden mb-8">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-slate-100">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center">
                {data.displayName ? (
                  <span className="font-semibold text-indigo-600 text-lg">
                    {data.displayName.charAt(0).toUpperCase()}
                  </span>
                ) : (
                  <User className="w-6 h-6 text-indigo-600" />
                )}
              </div>
              <div>
                <h1 className="text-lg font-semibold text-slate-900">
                  {data.displayName || "Anonim"}
                </h1>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <Clock className="w-3 h-3" />
                  <span>{timeAgo}</span>
                  {isOwner && (
                    <span className="px-2 py-0.5 text-xs bg-indigo-100 text-indigo-600 rounded-full">
                      Curhat Anda
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Delete Button */}
            {isOwner && (
              <button
                onClick={openDeleteModal}
                disabled={isDeleting}
                title="Hapus curhat"
                className="
                  inline-flex items-center
                  text-slate-400
                  hover:text-red-600
                  transition-colors
                  disabled:opacity-50
                  disabled:cursor-not-allowed
                "
              >
                {isDeleting ? (
                  <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-6">
          <p className="text-slate-800 whitespace-pre-wrap leading-relaxed text-[15px]">
            {data.content}
          </p>
        </div>

        {/* Actions */}
        <div className="px-6 pb-6">
          <CurhatActions
            id={data.id}
            likes={data.likes}
            content={data.content}
            authorName={data.displayName}
          />
        </div>
      </div>

      {/* Comments */}
      <div id="comments" className="space-y-6">
        <CommentForm curhatId={data.id} />
        <CommentList curhatId={data.id} />
      </div>
    </main>
  );
}
