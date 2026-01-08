"use client";

import { useEffect, useState } from "react";
import {
  collectionGroup,
  getDocs,
  deleteDoc,
  DocumentReference,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  MessageCircle,
  Trash2,
  User,
  Calendar,
  Clock,
  CornerDownRight,
} from "lucide-react";
import ConfirmModal from "../ui/ConfirmModal";

/* ================= TYPES ================= */
interface CommentItem {
  id: string;
  ref: DocumentReference;
  text: string;
  displayName?: string;
  uid?: string;
  createdAt?: any;
}

/* ================= UTIL ================= */
function formatDateTime(value: any) {
  if (!value) return null;

  const date =
    typeof value === "object" && "toDate" in value
      ? value.toDate()
      : value instanceof Date
      ? value
      : null;

  if (!date) return null;

  return {
    date: date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }),
    time: date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

export default function AdminCommentsPage() {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [replies, setReplies] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<{
    item: CommentItem;
    isReply: boolean;
  } | null>(null);

  /* ================= FETCH DATA ================= */
  useEffect(() => {
    async function fetchAll() {
      setLoading(true);

      const commentsSnap = await getDocs(collectionGroup(db, "comments"));
      const repliesSnap = await getDocs(collectionGroup(db, "replies"));

      setComments(
        commentsSnap.docs.map((d) => ({
          id: d.id,
          ref: d.ref,
          ...(d.data() as any),
        }))
      );

      setReplies(
        repliesSnap.docs.map((d) => ({
          id: d.id,
          ref: d.ref,
          ...(d.data() as any),
        }))
      );

      setLoading(false);
    }

    fetchAll();
  }, []);

  async function confirmDelete() {
    if (!confirmTarget) return;

    const { item, isReply } = confirmTarget;

    try {
      await deleteDoc(item.ref);

      if (isReply) {
        setReplies((prev) => prev.filter((x) => x.id !== item.id));
      } else {
        setComments((prev) => prev.filter((x) => x.id !== item.id));
      }
    } catch (error) {
      console.error("Error deleting comment:", error);
    } finally {
      setConfirmOpen(false);
      setConfirmTarget(null);
    }
  }

  /* ================= LOADING ================= */
  if (loading) {
    return (
      <main className="px-4 py-8 lg:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-slate-900">
            Kelola Komentar
          </h1>
          <p className="text-sm text-slate-600">
            Komentar utama dan balasan pengguna
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Loading untuk Komentar Utama */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-900">
                Komentar Utama (Memuat...)
              </h2>
            </div>
            <div className="p-12 text-center text-slate-600">
              Memuat komentar utama...
            </div>
          </div>

          {/* Loading untuk Balasan */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
              <CornerDownRight className="w-4 h-4 text-indigo-600" />
              <h2 className="font-semibold text-slate-900">
                Balasan / Reply (Memuat...)
              </h2>
            </div>
            <div className="p-12 text-center text-slate-600">
              Memuat balasan...
            </div>
          </div>
        </div>
      </main>
    );
  }

  function openConfirm(item: CommentItem, isReply: boolean) {
    setConfirmTarget({ item, isReply });
    setConfirmOpen(true);
  }

  function confirmRemove(): void {
    confirmDelete();
  }

  return (
    <main className="px-4 py-8 lg:px-6">
      {/* ================= HEADER ================= */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">
          Kelola Komentar
        </h1>
        <p className="text-sm text-slate-600">
          Komentar utama dan balasan pengguna
        </p>
      </div>

      {/* ================= GRID ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ================= KOMENTAR UTAMA ================= */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">
              Komentar Utama ({comments.length})
            </h2>
          </div>

          {comments.length === 0 ? (
            <EmptyState label="Tidak ada komentar utama" />
          ) : (
            <div className="divide-y divide-slate-100">
              {comments.map((c) => {
                const time = formatDateTime(c.createdAt);

                return (
                  <div key={c.id} className="p-6 hover:bg-slate-50 transition">
                    <p className="text-slate-800 mb-3">{c.text}</p>

                    <Meta name={c.displayName} uid={c.uid} time={time} />

                    <ActionButton onClick={() => openConfirm(c, false)} />
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ================= BALASAN ================= */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <CornerDownRight className="w-4 h-4 text-indigo-600" />
            <h2 className="font-semibold text-slate-900">
              Balasan / Reply ({replies.length})
            </h2>
          </div>

          {replies.length === 0 ? (
            <EmptyState label="Tidak ada balasan" />
          ) : (
            <div className="divide-y divide-slate-100">
              {replies.map((r) => {
                const time = formatDateTime(r.createdAt);

                return (
                  <div key={r.id} className="p-6 hover:bg-slate-50 transition">
                    <p className="text-slate-800 mb-3">{r.text}</p>

                    <Meta name={r.displayName} uid={r.uid} time={time} />

                    <ActionButton onClick={() => openConfirm(r, true)} />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        open={confirmOpen}
        variant="danger"
        title={
          confirmTarget
            ? `Hapus ${confirmTarget.isReply ? "Balasan" : "Komentar"}`
            : "Hapus Data"
        }
        description={
          confirmTarget
            ? `Tindakan ini akan menghapus ${
                confirmTarget.isReply ? "balasan" : "komentar"
              } secara permanen. Data yang sudah dihapus tidak dapat dipulihkan.`
            : "Data yang dipilih akan dihapus secara permanen."
        }
        confirmText="Ya, Hapus"
        cancelText="Batal"
        onClose={() => {
          setConfirmOpen(false);
          setConfirmTarget(null);
        }}
        onConfirm={confirmRemove}
      />
    </main>
  );
}

/* ================= COMPONENTS ================= */

function Meta({ name, uid, time }: { name?: string; uid?: string; time: any }) {
  return (
    <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 mb-4">
      <span className="flex items-center gap-1">
        <User className="w-3 h-3" />
        {name || "Anonim"}
      </span>

      {uid && (
        <span className="text-xs bg-slate-100 px-2 py-0.5 rounded">
          {uid.slice(0, 8)}…
        </span>
      )}

      {time && (
        <>
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {time.date}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {time.time}
          </span>
        </>
      )}
    </div>
  );
}

function ActionButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="
        inline-flex items-center gap-2
        px-3 py-1.5
        rounded-lg
        border border-red-300
        bg-white
        text-red-600 text-sm font-medium
        hover:bg-red-50 hover:border-red-400
        transition
      "
    >
      <Trash2 className="w-3.5 h-3.5" />
      Hapus
    </button>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="p-12 text-center text-slate-600">
      <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
        <MessageCircle className="w-6 h-6 text-slate-400" />
      </div>
      {label}
    </div>
  );
}
