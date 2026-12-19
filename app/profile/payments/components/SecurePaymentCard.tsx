import { ShieldCheck } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";

export default function SecurePaymentCard() {
  const dark = useThemeStore((s) => s.mode === "dark");

  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border p-4 ${
        dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          dark ? "bg-emerald-500/15 text-emerald-300" : "bg-emerald-50 text-emerald-700"
        }`}
      >
        <ShieldCheck className="h-4.5 w-4.5" />
      </span>
      <div className="min-w-0">
        <h3 className={`text-sm font-semibold ${dark ? "text-zinc-50" : "text-slate-900"}`}>
          Secure Payment Shield
        </h3>
        <p className={`text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
          End-to-end encrypted checkout with verified signatures and fraud monitoring.
        </p>
      </div>
    </div>
  );
}
