"use client";

import { Curhat } from "@/types/curhat";
import CurhatItem from "./CurhatItem";
import { useState, useEffect } from "react";
import { Grid, List, Search } from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, getCountFromServer } from "firebase/firestore";

export default function CurhatList({ data }: { data: Curhat[] }) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [filter, setFilter] = useState<"all" | "popular" | "recent">("recent");
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});
  const [loadingComments, setLoadingComments] = useState(false);

  // Fetch comment counts for each curhat
  useEffect(() => {
    const fetchCommentCounts = async () => {
      if (data.length === 0) return;
      
      setLoadingComments(true);
      try {
        const counts: Record<string, number> = {};
        
        // Process in batches to avoid too many requests
        const batchSize = 10;
        for (let i = 0; i < data.length; i += batchSize) {
          const batch = data.slice(i, i + batchSize);
          const promises = batch.map(async (curhat) => {
            try {
              const commentsRef = collection(db, "curhat", curhat.id, "comments");
              const snapshot = await getCountFromServer(commentsRef);
              counts[curhat.id] = snapshot.data().count;
            } catch (error) {
              console.error(`Error fetching comments for curhat ${curhat.id}:`, error);
              counts[curhat.id] = curhat.commentCount || 0;
            }
          });
          
          await Promise.all(promises);
        }
        
        setCommentCounts(counts);
      } catch (error) {
        console.error("Error fetching comment counts:", error);
      } finally {
        setLoadingComments(false);
      }
    };

    fetchCommentCounts();
  }, [data]);

  // Calculate total comments
  const calculateTotalComments = () => {
    if (Object.keys(commentCounts).length > 0) {
      // Use fetched comment counts
      return Object.values(commentCounts).reduce((sum, count) => sum + count, 0);
    } else {
      // Fallback to commentCount property or calculate from data
      return data.reduce((sum, item) => {
        // Use commentCount if exists, otherwise use 0
        return sum + (item.commentCount || 0);
      }, 0);
    }
  };

  // Add commentCount to curhat data before passing to CurhatItem
  const enhancedData = data.map(item => ({
    ...item,
    // Use fetched comment count if available, otherwise use existing commentCount
    commentCount: commentCounts[item.id] !== undefined 
      ? commentCounts[item.id] 
      : item.commentCount || 0
  }));

  if (data.length === 0) {
    return (
      <div className="bg-linear-to-br from-slate-50 to-slate-100 border border-slate-200 rounded-2xl p-12 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-200 flex items-center justify-center">
          <div className="text-2xl">📝</div>
        </div>
        <h3 className="text-xl font-semibold text-slate-900 mb-2">
          Belum ada curhat
        </h3>
        <p className="text-slate-600 max-w-md mx-auto">
          Jadilah yang pertama membagikan cerita atau perasaanmu di sini.
        </p>
      </div>
    );
  }

  // Apply filters
  const filteredData = enhancedData.filter((item) => {
    if (filter === "popular") {
      return (item.likes?.length || 0) > 5;
    }
    return true;
  });

  // Sort data
  const sortedData = [...filteredData].sort((a, b) => {
    if (filter === "popular") {
      return (b.likes?.length || 0) - (a.likes?.length || 0);
    }
    // Recent (default) - sort by createdAt
    const timeA = a.createdAt ? new Date(a.createdAt) : new Date(0);
    const timeB = b.createdAt ? new Date(b.createdAt) : new Date(0);
    return timeB.getTime() - timeA.getTime();
  });

  const totalComments = calculateTotalComments();

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-slate-700">
              <Search className="w-4 h-4" />
              <span>{sortedData.length} curhat ditemukan</span>
            </div>
            {loadingComments && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-indigo-600"></div>
                <span>Menghitung komentar...</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Filter Buttons */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              {(["all", "recent", "popular"] as const).map((filterType) => (
                <button
                  key={filterType}
                  onClick={() => setFilter(filterType)}
                  className={`
                    px-3 py-1.5 rounded-lg text-sm font-medium transition
                    ${
                      filter === filterType
                        ? "bg-white text-indigo-600 shadow-sm"
                        : "text-slate-700 hover:text-slate-900"
                    }
                  `}
                >
                  {filterType === "all"
                    ? "Semua"
                    : filterType === "recent"
                    ? "Terbaru"
                    : "Populer"}
                </button>
              ))}
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setViewMode("list")}
                className={`
                  p-1.5 rounded-lg transition
                  ${
                    viewMode === "list"
                      ? "bg-white text-indigo-600"
                      : "text-slate-500 hover:text-slate-700"
                  }
                `}
                title="List view"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("grid")}
                className={`
                  p-1.5 rounded-lg transition
                  ${
                    viewMode === "grid"
                      ? "bg-white text-indigo-600"
                      : "text-slate-500 hover:text-slate-700"
                  }
                `}
                title="Grid view"
              >
                <Grid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Curhat List */}
      <section
        className={`
        ${
          viewMode === "grid"
            ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            : "space-y-4"
        }
      `}
      >
        {sortedData.map((item) => (
          <CurhatItem key={item.id} curhat={item} />
        ))}
      </section>

      {/* Stats Footer */}
      <div className="bg-linear-to-r from-slate-50 to-slate-100 border border-slate-200 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-slate-700">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
            <span>
              Total Curhat: <strong>{data.length}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
            <span>
              Total Likes:{" "}
              <strong>
                {data.reduce((sum, item) => sum + (item.likes?.length || 0), 0)}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-amber-500"></div>
            <span>
              Total Komentar:{" "}
              <strong>
                {loadingComments ? (
                  <span className="inline-flex items-center gap-1">
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-amber-600"></div>
                    Menghitung...
                  </span>
                ) : (
                  totalComments
                )}
              </strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}