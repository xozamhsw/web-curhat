"use client";

import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Users, Mail, User, Trash2, Ban } from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";

/* ================= TYPES ================= */
interface UserItem {
  uid: string;
  displayName?: string;
  email?: string;
  isAnonymous?: boolean;
  disabled?: boolean;
}

/* ================= PAGE ================= */
export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);

  /* ===== MODAL STATE ===== */
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmType, setConfirmType] = useState<"disable" | "delete" | null>(
    null
  );
  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);

  /* ================= FETCH USERS ================= */
  useEffect(() => {
    async function fetchUsers() {
      const snap = await getDocs(collection(db, "users"));
      setUsers(
        snap.docs.map((d) => ({
          uid: d.id,
          ...(d.data() as any),
        }))
      );
      setLoading(false);
    }
    fetchUsers();
  }, []);

  /* ================= OPEN MODAL ================= */
  function openDisable(user: UserItem) {
    setSelectedUser(user);
    setConfirmType("disable");
    setConfirmOpen(true);
  }

  function openDelete(user: UserItem) {
    setSelectedUser(user);
    setConfirmType("delete");
    setConfirmOpen(true);
  }

  /* ================= CONFIRM ACTION ================= */
  async function handleConfirm() {
    if (!selectedUser || !confirmType) return;

    if (confirmType === "disable") {
      await updateDoc(doc(db, "users", selectedUser.uid), {
        disabled: !selectedUser.disabled,
      });

      setUsers((prev) =>
        prev.map((u) =>
          u.uid === selectedUser.uid ? { ...u, disabled: !u.disabled } : u
        )
      );
    }

    if (confirmType === "delete") {
      await deleteDoc(doc(db, "users", selectedUser.uid));
      setUsers((prev) => prev.filter((u) => u.uid !== selectedUser.uid));
    }

    setConfirmOpen(false);
    setSelectedUser(null);
    setConfirmType(null);
  }

  /* ================= RENDER ================= */
  return (
    <main className="px-4 py-8 lg:px-6">
      {/* ================= HEADER ================= */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">
          Kelola Pengguna
        </h1>
        <p className="text-sm text-slate-600">
          Kelola akun, status, dan akses pengguna
        </p>
      </div>

      {/* ================= CONTENT ================= */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <Users className="w-4 h-4 text-slate-600" />
          <span className="font-medium text-slate-700">
            Total Pengguna: {users.length}
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-600">
            Memuat pengguna…
          </div>
        ) : users.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-6 py-3 text-left">Pengguna</th>
                  <th className="px-6 py-3 text-left">Email</th>
                  <th className="px-6 py-3 text-center">Status</th>
                  <th className="px-6 py-3 text-center">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr
                    key={u.uid}
                    className={`transition ${
                      u.disabled
                        ? "bg-slate-50 opacity-70"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    {/* USER */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center font-semibold text-indigo-700">
                          {(u.displayName || "A")[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">
                            {u.displayName || "Anonim"}
                          </p>
                          <p className="text-xs text-slate-500">
                            UID: {u.uid.slice(0, 8)}…
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* EMAIL */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-slate-700">
                        <Mail className="w-4 h-4 text-slate-400" />
                        {u.email || "-"}
                      </div>
                    </td>

                    {/* STATUS */}
                    <td className="px-6 py-4 text-center">
                      {u.disabled ? (
                        <Badge color="slate">Nonaktif</Badge>
                      ) : u.isAnonymous ? (
                        <Badge color="amber">Anonim</Badge>
                      ) : (
                        <Badge color="emerald">Aktif</Badge>
                      )}
                    </td>

                    {/* ACTIONS */}
                    <td className="px-6 py-4">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => openDisable(u)}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg
                                     border border-amber-300 text-amber-700 text-xs font-medium
                                     hover:bg-amber-50 transition"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          {u.disabled ? "Aktifkan" : "Nonaktifkan"}
                        </button>

                        <button
                          onClick={() => openDelete(u)}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg
                                     border border-red-300 text-red-600 text-xs font-medium
                                     hover:bg-red-50 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= CONFIRM MODAL ================= */}
      <ConfirmModal
        open={confirmOpen}
        variant={confirmType === "delete" ? "danger" : "warning"}
        title={
          confirmType === "delete"
            ? "Hapus Akun?"
            : selectedUser?.disabled
            ? "Aktifkan Akun?"
            : "Nonaktifkan Akun?"
        }
        description={
          confirmType === "delete"
            ? "Akun ini akan dihapus dari database. Tindakan ini tidak bisa dibatalkan."
            : selectedUser?.disabled
            ? "Akun akan diaktifkan kembali dan dapat digunakan."
            : "Akun akan dinonaktifkan dan tidak dapat digunakan sementara."
        }
        confirmText={
          confirmType === "delete"
            ? "Ya, Hapus"
            : selectedUser?.disabled
            ? "Aktifkan"
            : "Nonaktifkan"
        }
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirm}
      />
    </main>
  );
}

/* ================= COMPONENTS ================= */

function Badge({
  color,
  children,
}: {
  color: "emerald" | "amber" | "slate";
  children: React.ReactNode;
}) {
  const map = {
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    slate: "bg-slate-100 text-slate-600",
  };

  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold ${map[color]}`}
    >
      {children}
    </span>
  );
}

function EmptyState() {
  return (
    <div className="p-12 text-center">
      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-100 flex items-center justify-center">
        <User className="w-8 h-8 text-slate-400" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900 mb-1">
        Tidak ada pengguna
      </h3>
      <p className="text-slate-600">Belum ada akun pengguna terdaftar.</p>
    </div>
  );
}
