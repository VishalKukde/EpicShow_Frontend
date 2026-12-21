"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLogoutStore } from "@/store/logoutStore";

/** The one logout confirmation for the whole site; mounted once in the root layout. */
export default function LogoutConfirmHost() {
  const request = useLogoutStore((s) => s.request);
  const cancel = useLogoutStore((s) => s.cancel);
  const { logout } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!request) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [request, cancel]);

  if (!request) return null;

  const confirm = async () => {
    setBusy(true);
    try {
      if (request.onConfirm) await request.onConfirm();
      else {
        await logout();
        router.replace("/login");
      }
    } finally {
      setBusy(false);
      cancel();
    }
  };

  return (
    <div className="fixed inset-0 z-[100001] flex items-end justify-center bg-black/55 p-3 sm:items-center" onClick={cancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="logout-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl p-5 text-center shadow-2xl"
        style={{ background: "var(--background)", border: "1px solid var(--border)", color: "var(--text-primary)", marginBottom: "env(safe-area-inset-bottom)" }}
      >
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-rose-500/12 text-rose-500">
          <LogOut className="h-5 w-5" />
        </span>
        <h2 id="logout-title" className="mt-3 text-lg font-bold">{request.title || "Log out?"}</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>{request.message || "You will need to sign in again to see your bookings and wallet."}</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" autoFocus onClick={cancel} disabled={busy} className="h-11 cursor-pointer rounded-xl text-sm font-semibold" style={{ border: "1px solid var(--border)" }}>
            Cancel
          </button>
          <button type="button" onClick={confirm} disabled={busy} className="h-11 cursor-pointer rounded-xl bg-rose-600 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60">
            {busy ? "Logging out..." : "Log out"}
          </button>
        </div>
      </div>
    </div>
  );
}
