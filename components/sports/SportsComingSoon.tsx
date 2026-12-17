"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { BellRing, Check, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useThemeStore } from "@/store/themeStore";

const ALERT = { type: "launch", category: "sport", itemId: "sports" } as const;
const ALERT_QUERY = new URLSearchParams(ALERT).toString();

/** "Tell me when Sports goes live": one alert for the whole section. */
function LaunchNotifyButton() {
  const { user } = useAuth();
  const userId = user?.id;
  // The answer belongs to the user it was loaded for.
  const [subscribedFor, setSubscribedFor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const subscribed = Boolean(userId) && subscribedFor === userId;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    apiFetch<{ subscribed: boolean }>(`/alerts?${ALERT_QUERY}`, { notifyOnError: false })
      .then((data) => {
        if (active && data.subscribed) setSubscribedFor(userId);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [userId]);

  if (!userId) {
    return (
      <div className="flex flex-col items-center gap-3">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
        >
          <BellRing aria-hidden className="h-4 w-4" />
          Log in to get notified
        </Link>
        <p className="m-0 text-xs text-slate-500 dark:text-white/50">We&rsquo;ll email you and notify you here.</p>
      </div>
    );
  }

  const toggle = async () => {
    setSaving(true);
    try {
      await apiFetch("/alerts", {
        method: subscribed ? "DELETE" : "POST",
        body: JSON.stringify(ALERT),
      });
      setSubscribedFor(subscribed ? null : userId);
      toast.success(subscribed ? "Alert removed." : "Done. We'll let you know the moment fixtures go live.");
    } catch {
      // apiFetch has already shown the error.
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={toggle}
        disabled={saving}
        aria-pressed={subscribed}
        className={`inline-flex min-w-56 cursor-pointer items-center justify-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-70 ${
          subscribed
            ? "bg-white text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50 dark:bg-white/10 dark:text-indigo-200 dark:ring-white/15 dark:hover:bg-white/15"
            : "bg-indigo-600 text-white hover:bg-indigo-500"
        }`}
      >
        {saving ? (
          <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
        ) : subscribed ? (
          <Check aria-hidden className="h-4 w-4" strokeWidth={2.6} />
        ) : (
          <BellRing aria-hidden className="h-4 w-4" />
        )}
        {subscribed ? "You'll be notified" : "Notify me"}
      </button>
      <p className="m-0 text-xs text-slate-500 dark:text-white/50">
        {subscribed ? "Tap again to remove your alert." : "We'll email you and notify you here."}
      </p>
    </div>
  );
}

/** Shown in place of every Sports page while the admin has Sports switched off. */
export default function SportsComingSoon() {
  const dark = useThemeStore((s) => s.mode) === "dark";

  // Same dark navbar treatment as the other sports pages.
  useEffect(() => {
    if (!dark) return;
    const root = document.documentElement;
    root.setAttribute("data-over-hero", "");
    return () => root.removeAttribute("data-over-hero");
  }, [dark]);

  return (
    <main className="relative flex min-h-screen select-none items-center justify-center overflow-hidden bg-[#f3f5fb] px-5 pb-16 pt-28 text-slate-900 dark:bg-[#070b17] dark:text-white">
      {/* Floodlights over the pitch */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40 dark:opacity-100"
        style={{
          backgroundImage:
            "radial-gradient(55% 60% at 8% 0%, rgba(0,75,160,0.45), transparent 70%), radial-gradient(55% 60% at 92% 0%, rgba(249,212,35,0.22), transparent 70%), radial-gradient(60% 45% at 50% 105%, rgba(99,102,241,0.32), transparent 70%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[55%] opacity-[0.06] dark:block"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, #fff 0 1px, transparent 1px 72px), repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 72px)",
          maskImage: "linear-gradient(to top, #000 30%, transparent)",
          WebkitMaskImage: "linear-gradient(to top, #000 30%, transparent)",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-xl text-center"
      >
        <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-indigo-700 ring-1 ring-indigo-200 dark:bg-white/10 dark:text-indigo-200 dark:ring-white/15">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
          Coming soon
        </span>

        <h1 className="m-0 mt-6 text-[3.4rem] font-black leading-none tracking-[-0.045em] sm:text-[5.2rem]">
          IPL <span className="text-indigo-600 dark:text-indigo-300">2027</span>
        </h1>
        <p className="m-0 mx-auto mt-5 max-w-md text-base leading-relaxed text-slate-600 dark:text-white/65">
          Fixtures will go live soon. Be the first to know when matches open for booking.
        </p>

        <div className="mt-9">
          <LaunchNotifyButton />
        </div>

        <Link
          href="/"
          className="mt-8 inline-block text-sm font-medium text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline dark:text-white/60 dark:hover:text-white"
        >
          Back to home
        </Link>
      </motion.div>
    </main>
  );
}
