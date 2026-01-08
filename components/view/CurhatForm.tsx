"use client";

import { useState } from "react";
import { db } from "@/lib/firebase";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useAuth } from "@/hooks/useAuth";
import { Send, Lock, Loader2, Eye, EyeOff, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function CurhatForm() {
  const { user, loading } = useAuth();
  const [text, setText] = useState("");
  const [charCount, setCharCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const router = useRouter();

  const MAX_CHARS = 1000;

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    if (value.length <= MAX_CHARS) {
      setText(value);
      setCharCount(value.length);
    }
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || text.length < 10 || !user || submitting) return;

    setSubmitting(true);
    try {
      await addDoc(collection(db, "curhat"), {
        content: text.trim(),
        uid: user.uid,
        displayName: user.displayName || "Anonim",
        likes: [],
        reports: 0,
        commentCount: 0,
        createdAt: serverTimestamp(),
      });

      setText("");
      setCharCount(0);
      setShowPreview(false);
      router.push("/");
    } catch (err) {
      console.error(err);
      alert("Gagal mengirim curhat");
    } finally {
      setSubmitting(false);
    }
  }

  /* ================= LOADING ================= */
  if (loading) {
    return (
      <div className="bg-white border rounded-2xl p-8 text-center">
        <Loader2 className="mx-auto mb-3 animate-spin text-indigo-600" />
        <p className="text-sm text-slate-500">Menyiapkan form...</p>
      </div>
    );
  }

  /* ================= NOT LOGGED IN ================= */
  if (!user) {
    return (
      <div className="bg-white border rounded-2xl p-8 text-center">
        <Lock className="mx-auto mb-4 text-indigo-600" />
        <h2 className="text-lg font-semibold text-slate-800 mb-2">
          Login Diperlukan
        </h2>
        <p className="text-sm text-slate-500 mb-6">
          Masuk untuk menulis dan membagikan curhatmu
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/login"
            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition"
          >
            Login
          </Link>
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl border text-slate-600 hover:bg-slate-50 transition"
          >
            Kembali
          </Link>
        </div>
      </div>
    );
  }

  /* ================= MAIN FORM ================= */
  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
    >
      <div className="mb-2 px-5 pt-6">
        <Link
          href="/curhat"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </Link>
      </div>

      {/* HEADER */}
      <div
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4
                px-5 sm:px-6 py-5
                border-b border-slate-200
                bg-white"
      >
        {/* TITLE */}
        <div>
          <h1 className="text-xl font-semibold text-slate-900 leading-tight">
            Tulis Curhat
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Ceritakan perasaanmu dengan aman
          </p>
        </div>

        {/* PREVIEW TOGGLE */}
        <button
          type="button"
          onClick={() => setShowPreview(!showPreview)}
          className="
      inline-flex items-center gap-2
      px-4 py-2
      rounded-xl
      border border-slate-300
      bg-slate-50
      text-sm font-medium text-slate-700

      hover:bg-slate-100
      focus:outline-none focus:ring-2 focus:ring-indigo-500/30

      transition
    "
        >
          {showPreview ? <EyeOff size={16} /> : <Eye size={16} />}
          {showPreview ? "Tutup Preview" : "Lihat Preview"}
        </button>
      </div>

      {/* CONTENT */}
      <div className="p-6">
        {/* USER INFO */}
        <div className="flex items-center gap-3 mb-5 text-sm">
          <div className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center font-semibold">
            {user.displayName?.charAt(0) || "A"}
          </div>
          <div>
            <p className="font-medium text-slate-800">
              {user.displayName || "Anonim"}
            </p>
            <p className="text-xs text-slate-500">Identitas kamu terlindungi</p>
          </div>
        </div>

        <div className="relative">
          <textarea
            value={text}
            onChange={handleTextChange}
            disabled={submitting}
            className="
      peer
      w-full min-h-50 sm:min-h-60
      px-6 py-6
      rounded-2xl
      border border-slate-300
      bg-white
      text-slate-800 leading-relaxed
      placeholder-transparent
      resize-none

      focus:outline-none
      focus:border-indigo-500
      focus:ring-4 focus:ring-indigo-500/15
      transition
    "
            placeholder="Apa yang ingin kamu ceritakan hari ini?"
          />

          <span
            className="
      pointer-events-none
      absolute left-6 top-6
      text-slate-400 text-sm
      transition-all

      peer-focus:-top-3
      peer-focus:text-xs
      peer-focus:text-indigo-600
      peer-focus:bg-white peer-focus:px-2

      peer-not-placeholder-shown:-top-3
      peer-not-placeholder-shown:text-xs
      peer-not-placeholder-shown:bg-white peer-not-placeholder-shown:px-2
    "
          >
            Apa yang ingin kamu ceritakan hari ini?
          </span>
        </div>

        {/* COUNTER */}
        <div className="mt-2 flex justify-between text-xs text-slate-500">
          <span>
            {charCount >= 10 ? "Siap dikirim" : "Minimal 10 karakter"}
          </span>
          <span className={charCount > 900 ? "text-red-500" : ""}>
            {charCount}/{MAX_CHARS}
          </span>
        </div>

        {/* PREVIEW */}
        {showPreview && text && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* Top bar */}
            <div className="flex items-center justify-between px-5 py-3 border-b bg-slate-50">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <div className="w-2 h-2 rounded-full bg-indigo-500" />
                Pratinjau
              </div>
              <span className="text-xs text-slate-400">Preview mode</span>
            </div>

            {/* Content */}
            <div className="px-5 py-5">
              <p className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-wrap">
                {text}
              </p>
            </div>
          </div>
        )}

        {/* ACTIONS */}
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <button
            type="submit"
            disabled={
              !text.trim() ||
              text.length < 10 ||
              submitting ||
              charCount > MAX_CHARS
            }
            className="
              flex-1 inline-flex items-center justify-center gap-2
              px-6 py-3 rounded-xl
              bg-indigo-600 text-white font-semibold
              hover:bg-indigo-700
              disabled:opacity-50
              transition
            "
          >
            {submitting ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Send size={18} />
            )}
            Kirim Curhat
          </button>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="
              px-6 py-3 rounded-xl
              border text-slate-600
              hover:bg-slate-100 transition
            "
          >
            Batal
          </button>
        </div>
      </div>
    </form>
  );
}
