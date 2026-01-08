"use client";

export default function Modal({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
      <div className="bg-zinc-900 p-6 rounded-xl min-w-75">
        {children}
        <button onClick={onClose} className="mt-4 text-sm text-zinc-400">
          Tutup
        </button>
      </div>
    </div>
  );
}
