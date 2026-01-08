"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  FileText,
  Trash2,
  User,
  Calendar,
  Heart,
  MessageCircle,
  Clock,
} from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";

export default function AdminCurhatPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedCurhatId, setSelectedCurhatId] = useState<string | null>(null);

  useEffect(() => {
    getDocs(collection(db, "curhat")).then((snap) => {
      setData(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, []);

  async function remove(id: string) {
    if (!confirm("Hapus curhat ini beserta semua komentarnya?")) return;

    try {
      // 1. Hapus curhat utama
      await deleteDoc(doc(db, "curhat", id));

      // 2. Ambil semua komentar terkait
      const commentsRef = collection(db, "curhat", id, "comments");
      const commentsSnap = await getDocs(commentsRef);

      // 3. Hapus semua komentar
      const deletePromises = commentsSnap.docs.map((c) => deleteDoc(c.ref));
      await Promise.all(deletePromises);

      // 4. Update state UI
      setData((prev) => prev.filter((c) => c.id !== id));
    } catch (error) {
      console.error("Error deleting curhat:", error);
      alert("Gagal menghapus curhat");
    }
  }

  function formatDateTime(value: any) {
    if (!value) return null;

    const date =
      typeof value === "object" && value !== null && "toDate" in value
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

  return (
    <main className="py-8 px-4 lg:px-6">
      {/* ================= HEADER ================= */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">
          Kelola Curhat ({data.length})
        </h1>
        <p className="text-sm text-slate-600">
          Semua curhat yang diposting oleh pengguna
        </p>
      </div>

      {/* ================= CONTENT ================= */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-600">Memuat curhat…</div>
        ) : data.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-indigo-100 flex items-center justify-center">
              <FileText className="w-8 h-8 text-indigo-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              Belum ada curhat
            </h3>
            <p className="text-slate-600">
              Tidak ada curhat yang tersedia saat ini.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.map((c) => {
              const time = formatDateTime(c.createdAt);

              return (
                <div key={c.id} className="p-6 hover:bg-slate-50 transition">
                  <div className="flex flex-col lg:flex-row lg:items-start gap-6">
                    {/* ================= CONTENT ================= */}
                    <div className="flex-1">
                      <p className="text-slate-800 leading-relaxed mb-4 whitespace-pre-wrap">
                        {c.content}
                      </p>

                      {/* METADATA */}
                      <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {c.displayName || "Anonim"}
                        </span>

                        <span className="text-xs bg-slate-100 px-2 py-0.5 rounded">
                          {c.uid?.substring(0, 8)}…
                        </span>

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

                        {(c.likes?.length || 0) > 0 && (
                          <span className="flex items-center gap-1 text-red-600">
                            <Heart className="w-3 h-3" />
                            {c.likes.length}
                          </span>
                        )}

                        {(c.commentCount || 0) > 0 && (
                          <span className="flex items-center gap-1 text-blue-600">
                            <MessageCircle className="w-3 h-3" />
                            {c.commentCount}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* ================= ACTION ================= */}
                    <div className="lg:self-end">
                      <button
                        onClick={() => {
                          setSelectedCurhatId(c.id);
                          setConfirmOpen(true);
                        }}
                        className="
                          group inline-flex items-center gap-2
                          px-3 py-1.5
                          rounded-lg
                          border border-red-300
                          bg-white
                          text-red-600 text-sm font-medium
                          hover:bg-red-50 hover:border-red-400
                          transition
                        "
                      >
                        <Trash2 className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <ConfirmModal
        open={confirmOpen}
        variant="danger"
        title="Hapus Curhat?"
        description="Curhat ini beserta seluruh komentarnya akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan."
        confirmText="Ya, Hapus"
        cancelText="Batal"
        onClose={() => {
          setConfirmOpen(false);
          setSelectedCurhatId(null);
        }}
        onConfirm={async () => {
          if (!selectedCurhatId) return;

          await remove(selectedCurhatId);
          setConfirmOpen(false);
          setSelectedCurhatId(null);
        }}
      />
    </main>
  );
}
