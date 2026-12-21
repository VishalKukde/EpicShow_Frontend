"use client";

import { useSyncExternalStore } from "react";
import { isServerWaiting, subscribeServerWaiting } from "@/lib/serverActivity";

export default function ServerWakeNotice() {
  const waiting = useSyncExternalStore(subscribeServerWaiting, isServerWaiting, () => false);
  if (!waiting) return null;
  return (
    <div role="status" className="pointer-events-none fixed left-1/2 top-[calc(env(safe-area-inset-top)+4.5rem)] z-[100002] flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-2.5 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xl ring-1 ring-white/15">
      <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      Waking up the server, hang on a moment…
    </div>
  );
}
