"use client";

import ProfilePageHeader from "../components/ProfilePageHeader";

import { CreditCard, LogIn, RotateCcw, Ticket, Activity } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";

const upcoming = [
  { icon: Ticket, title: "Bookings", text: "Every ticket you book or cancel" },
  { icon: CreditCard, title: "Payments", text: "Top-ups, payments and receipts" },
  { icon: RotateCcw, title: "Refunds", text: "Credits returned to your wallet" },
  { icon: LogIn, title: "Sign-ins", text: "New devices and security events" },
];

export default function ActivityPage() {
  const dark = useThemeStore((s) => s.mode === "dark");
  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";

  return (
    <div className="space-y-3 px-3 py-1 pb-4 select-none sm:px-4 lg:px-0">
      <ProfilePageHeader
        icon={Activity}
        title="Your activity"
        subtitle="A timeline of bookings, payments and account events."
        actions={
          <span className={`rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider ${dark ? "bg-indigo-500/15 text-indigo-200" : "bg-indigo-50 text-indigo-700"}`}>
            Coming soon
          </span>
        }
      />
      <section className={`rounded-3xl border p-4 sm:p-5 ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`}>
        <p className={`text-sm font-semibold ${strong}`}>What you&apos;ll see here</p>
        <p className={`mt-0.5 text-xs ${muted}`}>We&apos;re building a single timeline so nothing on your account goes unnoticed.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {upcoming.map(({ icon: Icon, title, text }) => (
            <div key={title} className={`flex items-center gap-3.5 rounded-2xl border p-4 ${dark ? "border-white/8 bg-white/[0.03]" : "border-slate-100 bg-slate-50/60"}`}>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${dark ? "bg-white/5 text-indigo-300" : "bg-white text-indigo-600 shadow-sm"}`}>
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className={`text-sm font-semibold ${strong}`}>{title}</p>
                <p className={`text-xs ${muted}`}>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
