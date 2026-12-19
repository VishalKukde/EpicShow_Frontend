import { CalendarClock } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";

export default function NextAutoDebitCard() {
  const dark = useThemeStore((s) => s.mode === "dark");

  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border p-4 ${
        dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          dark ? "bg-white/8 text-zinc-300" : "bg-slate-100 text-slate-600"
        }`}
      >
        <CalendarClock className="h-4.5 w-4.5" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className={`text-sm font-semibold ${dark ? "text-zinc-50" : "text-slate-900"}`}>Next Auto Debit</h3>
        <p className={`text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>No upcoming recurring payments.</p>
      </div>
      <span
        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
          dark ? "bg-white/8 text-zinc-300" : "bg-slate-100 text-slate-600"
        }`}
      >
        Recurring disabled
      </span>
    </div>
  );
}
