"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Loader2 } from "lucide-react";

/** Small confirmation dialog used before changing what customers can see or book. */
export default function SectionConfirmModal({
  title,
  body,
  confirmLabel,
  tone = "primary",
  busy = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  tone?: "primary" | "warning";
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}
      className="fixed inset-0 z-[1000] grid place-items-center bg-black/55 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)", color: "var(--admin-text)" }}
        className="w-full max-w-sm rounded-2xl p-5 shadow-2xl"
      >
        <h3 className="m-0 text-[15px] font-black">{title}</h3>
        <p style={{ color: "var(--admin-text-secondary)" }} className="m-0 mt-2 text-[13px] font-medium leading-relaxed">
          {body}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            style={{ border: "1px solid var(--admin-border)", color: "var(--admin-text)" }}
            className="cursor-pointer rounded-lg px-3.5 py-2 text-xs font-bold disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-black text-white disabled:opacity-60 ${
              tone === "warning" ? "bg-slate-700 hover:bg-slate-600" : "bg-indigo-600 hover:bg-indigo-500"
            }`}
          >
            {busy && <Loader2 size={13} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
