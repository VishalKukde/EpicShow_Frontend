import { Zap } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";

export default function WalletUsageHint() {
  const isDark = useThemeStore((s) => s.mode) === "dark";
  return (
    <section className={`flex items-start gap-3 rounded-3xl border p-4 ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-white"}`}>
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${isDark ? "bg-amber-500/15 text-amber-300" : "bg-amber-50 text-amber-600"}`}>
        <Zap className="h-4 w-4" />
      </span>
      <p className={`text-xs leading-relaxed ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
        <span className={`font-semibold ${isDark ? "text-zinc-100" : "text-slate-900"}`}>Pay faster. </span>
        Use wallet balance at checkout to skip payment steps and confirm bookings in seconds.
      </p>
    </section>
  );
}
