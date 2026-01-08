"use client";

import { AlertTriangle, X } from "lucide-react";
import { ReactNode } from "react";
import { useState } from "react";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string | ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: "warning" | "danger";
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
  showSuccessNotification?: boolean;
  successMessage?: string;
  showErrorNotification?: boolean;
  errorMessage?: string;
}

export default function ConfirmModal({
  open,
  title,
  description,
  confirmText = "Konfirmasi",
  cancelText = "Batal",
  variant = "warning",
  onConfirm,
  onClose,
  showSuccessNotification = false,
  successMessage = "Operasi berhasil!",
  showErrorNotification = false,
  errorMessage = "Terjadi kesalahan!",
}: ConfirmModalProps) {
  const [isLoading, setIsLoading] = useState(false);

  if (!open) return null;

  const styles =
    variant === "danger"
      ? {
          icon: "text-red-600 bg-red-100",
          button: "bg-red-600 hover:bg-red-700 text-white",
        }
      : {
          icon: "text-amber-600 bg-amber-100",
          button: "bg-amber-600 hover:bg-amber-700 text-white",
        };

  const handleConfirm = async () => {
    try {
      setIsLoading(true);
      await onConfirm();
      onClose();
    } catch (error) {
      console.error("Error in ConfirmModal:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Overlay */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
      />

      {/* Modal */}
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl p-6 animate-in fade-in zoom-in">
        {/* Close */}
        <button
          onClick={onClose}
          disabled={isLoading}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center disabled:opacity-50"
        >
          <X className="w-4 h-4 text-slate-500" />
        </button>

        {/* Icon */}
        <div
          className={`w-14 h-14 rounded-xl flex items-center justify-center mb-4 ${styles.icon}`}
        >
          <AlertTriangle className="w-6 h-6" />
        </div>

        {/* Content */}
        <h3 className="text-lg font-semibold text-slate-900 mb-2">{title}</h3>
        <div className="text-sm text-slate-600 mb-6">{description}</div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            onClick={handleConfirm}
            disabled={isLoading}
            className={`px-4 py-2 rounded-lg font-medium transition ${styles.button} disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Memproses...
              </span>
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
