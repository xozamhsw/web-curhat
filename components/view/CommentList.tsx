"use client";

import { db } from "@/lib/firebase";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  addDoc,
  serverTimestamp,
  updateDoc,
  doc,
  arrayUnion,
  arrayRemove,
  deleteDoc,
  getDocs,
  increment,
} from "firebase/firestore";
import { useEffect, useState, useRef } from "react";
import {
  MessageSquare,
  User,
  Clock,
  MoreVertical,
  Heart,
  Reply,
  Send,
  Loader2,
  Trash2,
  Edit,
  ChevronDown,
  ChevronUp,
  Flag,
  AlertTriangle,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";
import { useAuth } from "@/hooks/useAuth";
import toast from "react-hot-toast";
import ConfirmModal from "@/components/ui/ConfirmModal";

interface Comment {
  id: string;
  text: string;
  uid: string;
  displayName?: string;
  createdAt: any;
  likes: string[];
}

interface Reply {
  id: string;
  text: string;
  uid: string;
  displayName?: string;
  createdAt: any;
  likes: string[];
}

interface ReplyFormState {
  commentId: string;
  text: string;
  show: boolean;
}

interface DeleteModalState {
  open: boolean;
  commentId: string;
  isReply: boolean;
  replyId?: string;
}

interface ReportModalState {
  open: boolean;
  type: "comment" | "reply";
  commentId: string;
  replyId?: string;
  content: string;
  authorName: string;
}

export default function CommentList({ curhatId }: { curhatId: string }) {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [replies, setReplies] = useState<Record<string, Reply[]>>({});
  const [loading, setLoading] = useState(true);
  const [replyingTo, setReplyingTo] = useState<ReplyFormState>({
    commentId: "",
    text: "",
    show: false,
  });
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [showAllComments, setShowAllComments] = useState(true);
  const [showReplies, setShowReplies] = useState<Record<string, boolean>>({});
  const [replyLoading, setReplyLoading] = useState<string | null>(null);
  const [likeLoading, setLikeLoading] = useState<string | null>(null);
  const [deleteModal, setDeleteModal] = useState<DeleteModalState>({
    open: false,
    commentId: "",
    isReply: false,
    replyId: undefined,
  });
  const [reportModal, setReportModal] = useState<ReportModalState>({
    open: false,
    type: "comment",
    commentId: "",
    replyId: undefined,
    content: "",
    authorName: "",
  });
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Fetch comments
  useEffect(() => {
    const q = query(
      collection(db, "curhat", curhatId, "comments"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      const commentsData = snap.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Comment[];

      setComments(commentsData);

      // Fetch replies for each comment
      commentsData.forEach((comment) => {
        fetchReplies(comment.id);
      });

      setLoading(false);
    });

    return () => unsubscribe();
  }, [curhatId]);

  // Function to fetch replies for a specific comment
  const fetchReplies = async (commentId: string) => {
    try {
      const repliesQuery = query(
        collection(db, "curhat", curhatId, "comments", commentId, "replies"),
        orderBy("createdAt", "asc")
      );

      const unsubscribe = onSnapshot(repliesQuery, (snap) => {
        const repliesData = snap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Reply[];

        setReplies((prev) => ({
          ...prev,
          [commentId]: repliesData,
        }));
      });

      // Return unsubscribe function for cleanup
      return unsubscribe;
    } catch (error) {
      console.error("Error fetching replies:", error);
      return () => {};
    }
  };

  // Auto-show replies when a new one is added
  useEffect(() => {
    if (replyingTo.commentId && replies[replyingTo.commentId]?.length > 0) {
      setShowReplies((prev) => ({
        ...prev,
        [replyingTo.commentId]: true,
      }));
    }
  }, [replies, replyingTo.commentId]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (openMenuId && menuRefs.current[openMenuId]) {
        if (!menuRefs.current[openMenuId]?.contains(event.target as Node)) {
          setOpenMenuId(null);
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [openMenuId]);

  const handleLike = async (
    commentId: string,
    isReply: boolean = false,
    replyId?: string
  ) => {
    if (!user || likeLoading) return;

    setLikeLoading(isReply ? replyId || "" : commentId);
    try {
      if (isReply && replyId) {
        // Like reply
        const replyRef = doc(
          db,
          "curhat",
          curhatId,
          "comments",
          commentId,
          "replies",
          replyId
        );

        const currentReplies = replies[commentId] || [];
        const reply = currentReplies.find((r) => r.id === replyId);

        if (reply) {
          const isLiked = reply.likes?.includes(user.uid);

          await updateDoc(replyRef, {
            likes: isLiked ? arrayRemove(user.uid) : arrayUnion(user.uid),
          });

          toast.success(isLiked ? "Unlike berhasil!" : "Like berhasil!", {
            icon: isLiked ? "💔" : "❤️",
            duration: 2000,
          });
        }
      } else {
        // Like comment
        const commentRef = doc(db, "curhat", curhatId, "comments", commentId);
        const comment = comments.find((c) => c.id === commentId);

        if (comment) {
          const isLiked = comment.likes?.includes(user.uid);

          await updateDoc(commentRef, {
            likes: isLiked ? arrayRemove(user.uid) : arrayUnion(user.uid),
          });

          toast.success(isLiked ? "Unlike berhasil!" : "Like berhasil!", {
            icon: isLiked ? "💔" : "❤️",
            duration: 2000,
          });
        }
      }
    } catch (error) {
      console.error("Error liking:", error);
      toast.error("Gagal memberi like. Silakan coba lagi.");
    } finally {
      setLikeLoading(null);
    }
  };

  const handleReply = async (commentId: string) => {
    if (!user || !replyingTo.text.trim() || replyLoading) {
      if (!replyingTo.text.trim()) {
        toast.error("Balasan tidak boleh kosong");
      }
      return;
    }

    setReplyLoading(commentId);
    try {
      await addDoc(
        collection(db, "curhat", curhatId, "comments", commentId, "replies"),
        {
          text: replyingTo.text.trim(),
          uid: user.uid,
          displayName: user.displayName || "Anonymous",
          createdAt: serverTimestamp(),
          likes: [],
        }
      );

      // Clear reply form
      setReplyingTo({ commentId: "", text: "", show: false });

      // Auto-show replies after successful reply
      setShowReplies((prev) => ({
        ...prev,
        [commentId]: true,
      }));

      toast.success("Balasan berhasil dikirim!", {
        icon: "💬",
        duration: 3000,
      });
    } catch (error) {
      console.error("Error replying to comment:", error);
      toast.error("Gagal mengirim balasan. Silakan coba lagi.");
    } finally {
      setReplyLoading(null);
    }
  };

  const handleEdit = async (
    commentId: string,
    isReply: boolean = false,
    replyId?: string
  ) => {
    if (!editText.trim() || !user) {
      if (!editText.trim()) {
        toast.error("Teks tidak boleh kosong");
      }
      return;
    }

    try {
      if (isReply && replyId) {
        const replyRef = doc(
          db,
          "curhat",
          curhatId,
          "comments",
          commentId,
          "replies",
          replyId
        );

        await updateDoc(replyRef, {
          text: editText.trim(),
          updatedAt: serverTimestamp(),
        });

        toast.success("Balasan berhasil diedit!", {
          icon: "✏️",
          duration: 3000,
        });
      } else {
        const commentRef = doc(db, "curhat", curhatId, "comments", commentId);

        await updateDoc(commentRef, {
          text: editText.trim(),
          updatedAt: serverTimestamp(),
        });

        toast.success("Komentar berhasil diedit!", {
          icon: "✏️",
          duration: 3000,
        });
      }

      setEditingCommentId(null);
      setEditText("");
    } catch (error) {
      console.error("Error editing:", error);
      toast.error("Gagal mengedit. Silakan coba lagi.");
    }
  };

  const openDeleteModal = (
    commentId: string,
    isReply: boolean = false,
    replyId?: string
  ) => {
    setDeleteModal({
      open: true,
      commentId,
      isReply,
      replyId,
    });
    setOpenMenuId(null);
  };

  const closeDeleteModal = () => {
    setDeleteModal({
      open: false,
      commentId: "",
      isReply: false,
      replyId: undefined,
    });
  };

  const openReportModal = (
    type: "comment" | "reply",
    commentId: string,
    content: string,
    authorName: string,
    replyId?: string
  ) => {
    setReportModal({
      open: true,
      type,
      commentId,
      replyId,
      content,
      authorName,
    });
    setOpenMenuId(null);
  };

  const closeReportModal = () => {
    setReportModal({
      open: false,
      type: "comment",
      commentId: "",
      replyId: undefined,
      content: "",
      authorName: "",
    });
  };

  const handleDelete = async () => {
    const { commentId, isReply, replyId } = deleteModal;

    try {
      if (isReply && replyId) {
        await deleteDoc(
          doc(db, "curhat", curhatId, "comments", commentId, "replies", replyId)
        );
        toast.success("Balasan berhasil dihapus!", {
          icon: "🗑️",
          duration: 3000,
        });
      } else {
        await deleteDoc(doc(db, "curhat", curhatId, "comments", commentId));
        toast.success("Komentar berhasil dihapus!", {
          icon: "🗑️",
          duration: 3000,
        });
      }

      closeDeleteModal();
    } catch (error) {
      console.error("Error deleting:", error);
      toast.error("Gagal menghapus. Silakan coba lagi.");
    }
  };

  const handleReport = async () => {
    const { type, commentId, replyId, content, authorName } = reportModal;

    if (!user) {
      toast.error("Silakan login untuk melaporkan");
      closeReportModal();
      return;
    }

    try {
      if (type === "comment") {
        // Laporan komentar
        const commentRef = doc(db, "curhat", curhatId, "comments", commentId);

        await updateDoc(commentRef, {
          reports: increment(1),
        });

        await addDoc(collection(db, "reports"), {
          type: "comment",
          curhatId,
          commentId: commentId,
          content: content,
          authorName: authorName,
          authorId: comments.find((c) => c.id === commentId)?.uid,
          reportedBy: user.uid,
          reportedByDisplayName: user.displayName || "Anonymous",
          reportedAt: serverTimestamp(),
          status: "pending",
          reason: "Pelanggaran konten",
        });
      } else if (type === "reply" && replyId) {
        // Laporan balasan
        const replyRef = doc(
          db,
          "curhat",
          curhatId,
          "comments",
          commentId,
          "replies",
          replyId
        );

        await updateDoc(replyRef, {
          reports: increment(1),
        });

        const replyData = replies[commentId]?.find((r) => r.id === replyId);

        await addDoc(collection(db, "reports"), {
          type: "reply",
          curhatId,
          commentId,
          replyId: replyId,
          content: content,
          authorName: authorName,
          authorId: replyData?.uid,
          reportedBy: user.uid,
          reportedByDisplayName: user.displayName || "Anonymous",
          reportedAt: serverTimestamp(),
          status: "pending",
          reason: "Pelanggaran konten",
        });
      }

      toast.success(
        `${
          type === "comment" ? "Komentar" : "Balasan"
        } berhasil dilaporkan. Tim kami akan meninjau laporan ini.`,
        {
          icon: "🚩",
          duration: 4000,
        }
      );

      closeReportModal();
    } catch (error) {
      console.error("Error reporting:", error);
      toast.error("Gagal melaporkan. Silakan coba lagi.");
      closeReportModal();
    }
  };

  const toggleReplies = (commentId: string) => {
    setShowReplies((prev) => ({
      ...prev,
      [commentId]: !prev[commentId],
    }));
  };

  const toggleMenu = (commentId: string) => {
    setOpenMenuId(openMenuId === commentId ? null : commentId);
  };

  // Auto-show replies if there are any
  useEffect(() => {
    const initialShowReplies: Record<string, boolean> = {};
    Object.keys(replies).forEach((commentId) => {
      if (replies[commentId] && replies[commentId].length > 0) {
        initialShowReplies[commentId] = true;
      }
    });
    setShowReplies((prev) => ({ ...prev, ...initialShowReplies }));
  }, [replies]);

  if (loading) {
    return (
      <div className="py-8 text-center">
        <div className="inline-block">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
        <p className="text-slate-600 mt-2">Memuat komentar...</p>
      </div>
    );
  }

  if (comments.length === 0) {
    return (
      <div className="bg-linear-to-r from-slate-50 to-slate-100 border border-slate-200 rounded-xl p-8 text-center">
        <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-slate-200 flex items-center justify-center">
          <MessageSquare className="w-6 h-6 text-slate-500" />
        </div>
        <h3 className="text-lg font-medium text-slate-900 mb-2">
          Belum ada komentar
        </h3>
        <p className="text-slate-600 mb-4">
          Jadilah yang pertama memberikan komentar pada curhat ini.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={deleteModal.open}
        title={`Hapus ${deleteModal.isReply ? "Balasan" : "Komentar"}`}
        description={`Apakah Anda yakin ingin menghapus ${
          deleteModal.isReply ? "balasan" : "komentar"
        } ini? Tindakan ini tidak dapat dibatalkan.`}
        confirmText="Hapus"
        cancelText="Batal"
        variant="danger"
        onConfirm={handleDelete}
        onClose={closeDeleteModal}
      />

      {/* Report Confirmation Modal */}
      <ConfirmModal
        open={reportModal.open}
        title={`Laporkan ${
          reportModal.type === "comment" ? "Komentar" : "Balasan"
        }`}
        description={
          <div className="space-y-3">
            <p>
              Apakah Anda yakin ingin melaporkan{" "}
              {reportModal.type === "comment" ? "komentar" : "balasan"} ini?
            </p>
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
              <p className="text-sm font-medium text-slate-700 mb-1">
                Dari: {reportModal.authorName || "Anonymous"}
              </p>
              <p className="text-sm text-slate-600 line-clamp-3">
                "{reportModal.content}"
              </p>
            </div>
            <p className="text-sm text-slate-500">
              Tim kami akan meninjau laporan ini dalam waktu 24 jam.
            </p>
          </div>
        }
        confirmText="Laporkan"
        cancelText="Batal"
        variant="warning"
        onConfirm={handleReport}
        onClose={closeReportModal}
      />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-indigo-600" />
          <h3 className="font-medium text-slate-900">
            Komentar ({comments.length})
          </h3>
        </div>
      </div>

      {/* Comments List */}
      <div className="space-y-4">
        {comments
          .slice(0, showAllComments ? comments.length : 3)
          .map((comment: Comment) => {
            const timestamp = comment.createdAt?.toDate();
            const timeAgo = timestamp
              ? formatDistanceToNow(timestamp, {
                  addSuffix: true,
                  locale: id,
                })
              : "Baru saja";

            const isLiked = user && comment.likes?.includes(user.uid);
            const isOwner = user && comment.uid === user.uid;
            const commentReplies = replies[comment.id] || [];
            const hasReplies = commentReplies.length > 0;

            return (
              <div key={comment.id} className="space-y-3">
                {/* Main Comment */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-300 transition">
                  <div className="flex gap-3">
                    {/* Avatar */}
                    <div className="shrink-0">
                      <div className="w-10 h-10 rounded-full bg-linear-to-r from-indigo-100 to-purple-100 flex items-center justify-center">
                        <User className="w-5 h-5 text-indigo-600" />
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      {/* Header */}
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-900">
                              {comment.displayName || "Anonymous"}
                            </span>
                            {isOwner && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                                Anda
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                            <Clock className="w-3 h-3" />
                            <span>{timeAgo}</span>
                          </div>
                        </div>

                        {/* Actions Menu */}
                        <div className="relative">
                          <button
                            onClick={() => toggleMenu(comment.id)}
                            className="p-1 hover:bg-slate-100 rounded-lg transition"
                          >
                            <MoreVertical className="w-4 h-4 text-slate-500" />
                          </button>

                          {openMenuId === comment.id && (
                            <div
                              ref={(el) => {
                                if (el) menuRefs.current[comment.id] = el;
                              }}
                              className="absolute right-0 top-full mt-1 w-32 bg-white border border-slate-200 rounded-lg shadow-lg z-50"
                            >
                              {isOwner && (
                                <>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingCommentId(comment.id);
                                      setEditText(comment.text);
                                      setOpenMenuId(null);
                                    }}
                                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                                  >
                                    <Edit className="w-3 h-3" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openDeleteModal(comment.id);
                                    }}
                                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Hapus</span>
                                  </button>
                                </>
                              )}
                              {(!isOwner || !user) && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openReportModal(
                                      "comment",
                                      comment.id,
                                      comment.text,
                                      comment.displayName || "Anonymous"
                                    );
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                                >
                                  <Flag className="w-3 h-3" />
                                  <span>Laporkan</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Comment Text */}
                      {editingCommentId === comment.id ? (
                        <div className="mb-3">
                          <textarea
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                            rows={3}
                          />
                          <div className="flex gap-2 mt-2">
                            <button
                              onClick={() => handleEdit(comment.id)}
                              className="px-3 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700"
                            >
                              Simpan
                            </button>
                            <button
                              onClick={() => setEditingCommentId(null)}
                              className="px-3 py-1.5 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-slate-800 whitespace-pre-wrap mb-3">
                          {comment.text}
                        </p>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-4">
                        {/* Like Button */}
                        <button
                          onClick={() => handleLike(comment.id)}
                          disabled={!user || likeLoading === comment.id}
                          className={`flex items-center gap-1 text-sm ${
                            isLiked
                              ? "text-red-600 font-medium"
                              : "text-slate-600 hover:text-red-600"
                          }`}
                        >
                          {likeLoading === comment.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Heart
                              className={`w-4 h-4 ${
                                isLiked ? "fill-current" : ""
                              }`}
                            />
                          )}
                          <span>{comment.likes?.length || 0}</span>
                        </button>

                        <button
                          onClick={() =>
                            setReplyingTo((prev) => {
                              if (prev?.commentId === comment.id) {
                                // toggle show
                                return { ...prev, show: !prev.show };
                              }

                              // buka reply baru
                              return {
                                commentId: comment.id,
                                text: "",
                                show: true,
                              };
                            })
                          }
                          className="flex items-center gap-1 text-sm text-slate-600 hover:text-indigo-600"
                        >
                          <Reply className="w-4 h-4" />
                          <span>Balas</span>
                        </button>

                        {/* Show Replies Toggle */}
                        {hasReplies && (
                          <button
                            onClick={() => toggleReplies(comment.id)}
                            className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-700"
                          >
                            {showReplies[comment.id] ? (
                              <>
                                <ChevronUp className="w-4 h-4" />
                                <span>
                                  Sembunyikan {commentReplies.length} balasan
                                </span>
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-4 h-4" />
                                <span>
                                  Lihat {commentReplies.length} balasan
                                </span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Reply Form */}
                  {replyingTo.show && replyingTo.commentId === comment.id && (
                    <div className="mt-4 pl-12">
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <textarea
                            value={replyingTo.text}
                            onChange={(e) =>
                              setReplyingTo((prev) => ({
                                ...prev,
                                text: e.target.value,
                              }))
                            }
                            placeholder="Tulis balasan..."
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                            rows={2}
                          />
                        </div>
                        <button
                          onClick={() => handleReply(comment.id)}
                          disabled={
                            !replyingTo.text.trim() ||
                            replyLoading === comment.id
                          }
                          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {replyLoading === comment.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Replies */}
                  {hasReplies && showReplies[comment.id] && (
                    <div className="mt-4 pl-12 space-y-3">
                      {commentReplies.map((reply) => {
                        const replyTimestamp = reply.createdAt?.toDate();
                        const replyTimeAgo = replyTimestamp
                          ? formatDistanceToNow(replyTimestamp, {
                              addSuffix: true,
                              locale: id,
                            })
                          : "Baru saja";

                        const isReplyLiked =
                          user && reply.likes?.includes(user.uid);
                        const isReplyOwner = user && reply.uid === user.uid;

                        return (
                          <div
                            key={reply.id}
                            className="bg-slate-50 rounded-lg p-3"
                          >
                            <div className="flex gap-3">
                              <div className="shrink-0">
                                <div className="w-8 h-8 rounded-full bg-linear-to-r from-blue-100 to-cyan-100 flex items-center justify-center">
                                  <User className="w-4 h-4 text-blue-600" />
                                </div>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between mb-1">
                                  <div>
                                    <span className="font-medium text-slate-900 text-sm">
                                      {reply.displayName || "Anonymous"}
                                    </span>
                                    {isReplyOwner && (
                                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 ml-2">
                                        Anda
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <button
                                      onClick={() =>
                                        handleLike(comment.id, true, reply.id)
                                      }
                                      disabled={
                                        !user || likeLoading === reply.id
                                      }
                                      className={`flex items-center gap-1 text-xs ${
                                        isReplyLiked
                                          ? "text-red-600"
                                          : "text-slate-500 hover:text-red-600"
                                      }`}
                                    >
                                      {likeLoading === reply.id ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Heart
                                          className={`w-3 h-3 ${
                                            isReplyLiked ? "fill-current" : ""
                                          }`}
                                        />
                                      )}
                                      <span>{reply.likes?.length || 0}</span>
                                    </button>
                                    {/* HAPUS → hanya pemilik */}
                                    {isReplyOwner && (
                                      <button
                                        onClick={() =>
                                          openDeleteModal(
                                            comment.id,
                                            true,
                                            reply.id
                                          )
                                        }
                                        className="text-xs text-red-600 hover:text-red-700"
                                      >
                                        Hapus
                                      </button>
                                    )}

                                    {/* LAPORKAN → semua user KECUALI pemilik */}
                                    {user && !isReplyOwner && (
                                      <button
                                        onClick={() =>
                                          openReportModal(
                                            "reply",
                                            comment.id,
                                            reply.text,
                                            reply.displayName || "Anonymous",
                                            reply.id
                                          )
                                        }
                                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600 transition"
                                        title="Laporkan balasan"
                                      >
                                        <Flag className="w-3.5 h-3.5" />
                                        <span>Laporkan</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <p className="text-slate-700 text-sm whitespace-pre-wrap">
                                  {reply.text}
                                </p>
                                <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                                  <Clock className="w-3 h-3" />
                                  <span>{replyTimeAgo}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
      </div>

      {/* Show More/Less Button */}
      {comments.length > 3 && (
        <div className="text-center">
          <button
            onClick={() => setShowAllComments(!showAllComments)}
            className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition"
          >
            {showAllComments ? (
              <>
                <ChevronUp className="w-4 h-4" />
                <span>Sembunyikan komentar</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                <span>Tampilkan {comments.length - 3} komentar lainnya</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
