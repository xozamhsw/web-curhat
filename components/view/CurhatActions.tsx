"use client";

import { db } from "@/lib/firebase";
import {
  doc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  increment,
  addDoc,
  collection,
  serverTimestamp,
  onSnapshot,
  query,
  getDoc, // Tambahkan getDoc
} from "firebase/firestore";
import { useAuth } from "@/hooks/useAuth";
import { Heart, MessageCircle, Share2, Flag } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import ConfirmModal from "@/components/ui/ConfirmModal";

export default function CurhatActions({
  id,
  likes = [],
  content,
  authorName,
}: {
  id: string;
  likes: string[];
  content: string;
  authorName?: string;
}) {
  const { user } = useAuth();

  const [liking, setLiking] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [shared, setShared] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  // 🔥 REALTIME COMMENT COUNT
  const [commentCount, setCommentCount] = useState(0);

  const liked = user && likes.includes(user.uid);
  const likeCount = likes.length;

  // ================= REALTIME COMMENT LISTENER =================
  useEffect(() => {
    const q = query(collection(db, "curhat", id, "comments"));

    const unsub = onSnapshot(q, (snap) => {
      setCommentCount(snap.size);
    });

    return () => unsub();
  }, [id]);

  // ================= LIKE =================
  async function handleLike() {
    if (!user || liking) return;

    setLiking(true);
    try {
      await updateDoc(doc(db, "curhat", id), {
        likes: liked ? arrayRemove(user.uid) : arrayUnion(user.uid),
      });

      toast.success(liked ? "Unlike berhasil!" : "Like berhasil!", {
        icon: liked ? "💔" : "❤️",
        duration: 2000,
      });
    } catch (error) {
      console.error("Like error:", error);
      toast.error("Gagal memberi like. Silakan coba lagi.");
    } finally {
      setLiking(false);
    }
  }

  // Fungsi untuk mendapatkan author ID
  const getAuthorId = async (curhatId: string): Promise<string | null> => {
    try {
      const curhatRef = doc(db, "curhat", curhatId);
      const curhatSnap = await getDoc(curhatRef);
      if (curhatSnap.exists()) {
        return curhatSnap.data().uid || null;
      }
      return null;
    } catch (error) {
      console.error("Error getting author ID:", error);
      return null;
    }
  };

  // ================= REPORT =================
  const openReportModal = () => {
    if (!user) {
      toast.error("Silakan login untuk melaporkan curhat");
      return;
    }
    setShowReportModal(true);
  };

  const closeReportModal = () => {
    setShowReportModal(false);
  };

  const handleReport = async () => {
    if (!user || reporting) return;

    setReporting(true);
    try {
      // Dapatkan author ID
      const authorId = await getAuthorId(id);

      // Simpan data laporan
      await addDoc(collection(db, "reports"), {
        type: "curhat",
        curhatId: id,
        content: content.substring(0, 500), // Batasi panjang konten
        authorName: authorName || "Anonim",
        authorId: authorId || "unknown",
        reportedBy: user.uid,
        reportedByDisplayName: user.displayName || "Anonymous",
        reportedAt: serverTimestamp(),
        status: "pending",
        reason: "Pelanggaran konten",
      });

      // Tambah counter reports di curhat
      await updateDoc(doc(db, "curhat", id), {
        reports: increment(1),
      });

      toast.success(
        "Curhat berhasil dilaporkan. Tim kami akan meninjau laporan ini dalam waktu 24 jam.",
        {
          icon: "🚩",
          duration: 4000,
        }
      );

      closeReportModal();
    } catch (error) {
      console.error("Report error:", error);
      toast.error("Gagal mengirim laporan. Silakan coba lagi.");
    } finally {
      setReporting(false);
    }
  };

  // ================= SHARE =================
  async function handleShare() {
    const url = `${window.location.origin}/curhat/${id}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: "Curhat - " + (authorName || "Anonim"),
          text: content.substring(0, 100) + "...",
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Link berhasil disalin ke clipboard!", {
          icon: "📋",
          duration: 3000,
        });
      }
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    } catch (error) {
      console.error("Share error:", error);
      toast.error("Gagal membagikan curhat");
    }
  }

  return (
    <>
      {/* Report Confirmation Modal */}
      <ConfirmModal
        open={showReportModal}
        title="Laporkan Curhat"
        description={
          <div className="space-y-3">
            <p>Apakah Anda yakin ingin melaporkan curhat ini?</p>
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
              <p className="text-sm font-medium text-slate-700 mb-1">
                Dari: {authorName || "Anonim"}
              </p>
              <p className="text-sm text-slate-600 line-clamp-3">
                "{content.substring(0, 200)}
                {content.length > 200 ? "..." : ""}"
              </p>
            </div>
            <p className="text-sm text-slate-500">
              Tim kami akan meninjau laporan ini dalam waktu 24 jam.
            </p>
          </div>
        }
        confirmText={reporting ? "Melaporkan..." : "Laporkan"}
        cancelText="Batal"
        variant="warning"
        onConfirm={handleReport}
        onClose={closeReportModal}
      />

      <div className="mt-4 pt-4 border-t border-slate-200">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* LIKE */}
          <button
            onClick={handleLike}
            disabled={!user || liking}
            className={`
              inline-flex items-center gap-2
              px-4 py-2 rounded-xl text-sm font-medium
              border transition
              disabled:opacity-50 disabled:cursor-not-allowed
              ${
                liked
                  ? "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }
            `}
          >
            {liking ? (
              <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
            )}
            {likeCount}
          </button>

          {/* COMMENT (REALTIME) */}
          <Link
            href={`/curhat/${id}#comments`}
            className="
              inline-flex items-center gap-2
              px-4 py-2 rounded-xl text-sm font-medium
              bg-white text-slate-700
              border border-slate-200
              hover:bg-slate-50 transition
            "
          >
            <MessageCircle className="w-4 h-4" />
            {commentCount}
          </Link>

          {/* SHARE */}
          <button
            onClick={handleShare}
            className={`
              inline-flex items-center gap-2
              px-4 py-2 rounded-xl text-sm font-medium
              border transition
              ${
                shared
                  ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }
            `}
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">
              {shared ? "Tersalin" : "Bagikan"}
            </span>
          </button>

          {/* REPORT */}
          <button
            onClick={openReportModal}
            disabled={reporting}
            className="
              inline-flex items-center gap-2
              px-4 py-2 rounded-xl text-sm font-medium
              bg-white text-slate-600
              border border-slate-200
              hover:bg-red-50 hover:text-red-600 hover:border-red-200
              disabled:opacity-50 transition
            "
          >
            {reporting ? (
              <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <Flag className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">Lapor</span>
          </button>
        </div>
      </div>
    </>
  );
}
