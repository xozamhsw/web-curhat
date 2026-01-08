"use client";

import { db } from "@/lib/firebase";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Send, Smile, Loader2 } from "lucide-react";
import Link from "next/link";

const EMOJIS = ["😊", "😂", "🥲", "😢", "😔", "😡", "❤️", "💔", "🙏", "👍"];

export default function CommentForm({ curhatId }: { curhatId: string }) {
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);

  const emojiRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  /* ================= AUTO RESIZE TEXTAREA ================= */
  const handleAutoResize = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);

    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 240)}px`;
  };

  /* ================= CLICK OUTSIDE EMOJI ================= */
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (emojiRef.current && !emojiRef.current.contains(e.target as Node)) {
        setShowEmoji(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () =>
      document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !user || submitting) return;

    setSubmitting(true);
    try {
      await addDoc(collection(db, "curhat", curhatId, "comments"), {
        text: text.trim(),
        uid: user.uid,
        displayName: user.displayName || "Anonymous",
        createdAt: serverTimestamp(),
      });

      setText("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    } catch (error) {
      console.error("Error posting comment:", error);
    } finally {
      setSubmitting(false);
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  if (!user) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
        <p className="text-slate-700 mb-2">Login untuk berkomentar</p>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg
                     bg-indigo-600 text-white text-sm font-medium
                     hover:bg-indigo-700 transition"
        >
          Login Sekarang
        </Link>
      </div>
    );
  }

  return (
    <div className="border border-slate-200 rounded-xl bg-white shadow-sm">
      {/* USER INFO */}
      <div className="px-4 pt-4 flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
          <span className="text-sm font-medium text-indigo-600">
            {user.displayName?.charAt(0).toUpperCase() || "A"}
          </span>
        </div>
        <div>
          <p className="text-sm font-medium text-slate-900">
            {user.displayName || "Anonymous"}
          </p>
          <p className="text-xs text-slate-500">
            {user.isAnonymous ? "Akun anonim" : "Member"}
          </p>
        </div>
      </div>

      {/* FORM */}
      <form onSubmit={handleSubmit} className="p-4">
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleAutoResize}
            onKeyDown={handleKeyDown}
            placeholder="Tulis komentarmu di sini..."
            disabled={submitting}
            rows={2}
            className="
              w-full
              min-h-12
              px-4 py-3 pr-14
              rounded-xl
              border border-slate-300
              bg-white
              text-slate-900 text-sm leading-relaxed
              placeholder:text-slate-500

              focus:outline-none
              focus:border-indigo-500
              focus:ring-2 focus:ring-indigo-500/30

              resize-none
              transition-all
            "
          />

          {/* ACTION BUTTONS */}
          <div
            ref={emojiRef}
            className="absolute bottom-3 right-3 flex items-center gap-2"
          >
            {/* EMOJI BUTTON */}
            <button
              type="button"
              onClick={() => setShowEmoji((v) => !v)}
              className="p-2 rounded-xl border border-slate-200 bg-white
                         hover:bg-slate-50 transition"
              title="Tambah emoji"
            >
              <Smile className="w-4 h-4 text-slate-600" />
            </button>

            {/* EMOJI PICKER */}
            {showEmoji && (
              <div className="absolute bottom-12 right-0 z-20 w-56 sm:w-64
                              rounded-2xl bg-white border border-slate-200
                              shadow-xl overflow-hidden">
                <div className="px-4 py-2 border-b bg-slate-50">
                  <p className="text-xs font-medium text-slate-600">
                    Pilih emoji
                  </p>
                </div>

                <div className="grid grid-cols-6 gap-1 p-2">
                  {EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        setText((prev) => prev + emoji);
                        textareaRef.current?.focus();
                        setShowEmoji(false);
                      }}
                      className="h-9 w-9 flex items-center justify-center
                                 rounded-lg text-lg hover:bg-slate-100 transition"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* SEND BUTTON */}
            <button
              type="submit"
              disabled={!text.trim() || submitting}
              className="p-2 rounded-xl bg-indigo-600 text-white
                         hover:bg-indigo-700
                         disabled:opacity-50 disabled:cursor-not-allowed
                         transition shadow-sm"
              title="Kirim komentar"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* FOOTER INFO */}
        <div className="flex items-center justify-between mt-2 px-1">
          <p className="text-xs text-slate-500">
            Enter untuk kirim • Shift+Enter untuk baris baru
          </p>
          <span
            className={`text-xs ${
              text.length > 500 ? "text-red-500" : "text-slate-500"
            }`}
          >
            {text.length}/500
          </span>
        </div>
      </form>
    </div>
  );
}
