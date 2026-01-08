import { Curhat } from "@/types/curhat";
import Link from "next/link";
import { Heart, MessageCircle, User, Clock, Lock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { id as idLocale } from "date-fns/locale";

export default function CurhatItem({ curhat }: { curhat: Curhat }) {
  /* ================= TIMESTAMP SAFE ================= */
  const getTimestamp = (): Date | null => {
    if (!curhat.createdAt) return null;

    if (typeof curhat.createdAt === "object") {
      const obj = curhat.createdAt as any;

      if (typeof obj.toDate === "function") {
        return obj.toDate();
      }

      if (obj instanceof Date) {
        return obj;
      }
    }

    if (typeof curhat.createdAt === "number") {
      return new Date(curhat.createdAt);
    }

    if (typeof curhat.createdAt === "string") {
      return new Date(curhat.createdAt);
    }

    return null;
  };

  const timestamp = getTimestamp();
  const timeAgo = timestamp
    ? formatDistanceToNow(timestamp, {
        addSuffix: true,
        locale: idLocale,
      })
    : "Baru saja";

  /* ================= EXCERPT ================= */
  const excerpt =
    curhat.content.length > 150
      ? curhat.content.slice(0, 150) + "..."
      : curhat.content;

  /* ================= 🔥 FINAL LOGIC ================= */
  /**
   * Badge "Ditinjau" HANYA muncul jika:
   * - reports bertipe number
   * - DAN reports > 0
   *
   * reports === 0  → RESOLVED → TIDAK MUNCUL
   * reports undefined / null → DIANGGAP TIDAK DITINJAU
   */
  const showReviewBadge =
    typeof curhat.reports === "number" && curhat.reports > 0;

  return (
    <Link href={`/curhat/${curhat.id}`} className="block group">
      <article
        className="
          bg-white
          border border-slate-200
          rounded-2xl
          p-5
          transition-all
          duration-300
          hover:shadow-md
        "
      >
        {/* ================= HEADER ================= */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-linear-to-r from-indigo-100 to-purple-100 flex items-center justify-center">
              {curhat.displayName ? (
                <span className="text-sm font-semibold text-indigo-600">
                  {curhat.displayName.charAt(0).toUpperCase()}
                </span>
              ) : (
                <User className="w-5 h-5 text-indigo-600" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <p className="font-medium text-slate-900">
                  {curhat.displayName || "Anonim"}
                </p>
                {curhat.uid === "anonymous" && (
                  <Lock className="w-3 h-3 text-slate-400" />
                )}
              </div>

              <div className="flex items-center gap-1 text-sm text-slate-500">
                <Clock className="w-3 h-3" />
                <span>{timeAgo}</span>
              </div>
            </div>
          </div>

          {/* ================= STATS ================= */}
          <div className="flex items-center gap-4 text-sm text-slate-500">
            <div className="flex items-center gap-1">
              <Heart className="w-4 h-4" />
              <span className="font-medium">{curhat.likes?.length ?? 0}</span>
            </div>
            <div className="flex items-center gap-1">
              <MessageCircle className="w-4 h-4" />
              <span className="font-medium">{curhat.commentCount ?? 0}</span>
            </div>
          </div>
        </div>

        {/* ================= CONTENT ================= */}
        <div className="mb-4">
          <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
            {excerpt}
          </p>

          {curhat.content.length > 150 && (
            <span className="text-indigo-600 text-sm font-medium mt-2 inline-block">
              Baca selengkapnya...
            </span>
          )}
        </div>

        {/* ================= FOOTER ================= */}
        <div className="pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-1 rounded-full bg-slate-100 text-slate-700">
                Curhat Pribadi
              </span>
            </div>

            <div className="text-xs text-slate-500">
              {curhat.content.length} karakter
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
}
