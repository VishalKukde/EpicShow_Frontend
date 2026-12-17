"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Crown, Moon, X } from "lucide-react";
import { getTicketLimits } from "@/lib/proPerks";

const getPerks = () => [
  "Switch between light and dark mode",
  `Up to ${getTicketLimits().pro} seats per booking`,
  "Saved seat and payment preferences",
];

/** Shown when a free member picks dark mode. */
export default function ProThemeModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    primaryRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  // In a portal: the navbar's blur would otherwise trap a fixed overlay inside it.
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/55 p-4 backdrop-blur-sm"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pro-theme-title"
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
            className="relative w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-4 top-4 cursor-pointer rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-600 text-white">
              <Moon className="h-5 w-5" />
            </span>
            <h2 id="pro-theme-title" className="mt-4 text-xl font-bold tracking-tight">
              Dark mode is a Pro feature
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              You&rsquo;re on the Free plan. Subscribe to Pro to unlock it.
            </p>

            <ul className="mt-4 space-y-2.5">
              {getPerks().map((perk) => (
                <li key={perk} className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
                  <Check className="h-4 w-4 shrink-0 text-indigo-600" />
                  {perk}
                </li>
              ))}
            </ul>

            <button
              ref={primaryRef}
              type="button"
              onClick={() => {
                onClose();
                router.push("/profile/subscription");
              }}
              className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
            >
              <Crown className="h-4 w-4" />
              View subscription plans
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="mt-1.5 w-full cursor-pointer rounded-xl py-2.5 text-sm font-semibold text-slate-500 transition hover:text-slate-800"
            >
              Maybe later
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
