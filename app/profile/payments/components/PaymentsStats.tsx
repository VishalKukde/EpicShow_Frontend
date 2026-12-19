import type { PaymentStat } from "../types";
import { useThemeStore } from "@/store/themeStore";

type PaymentsStatsProps = {
  stats: PaymentStat[];
};

export default function PaymentsStats({ stats }: PaymentsStatsProps) {
  const dark = useThemeStore((s) => s.mode === "dark");

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {stats.map((stat) => (
        <article
          key={stat.title}
          className={`flex items-center gap-3.5 rounded-2xl border p-4 ${
            dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"
          }`}
        >
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-100 text-indigo-600"
            }`}
          >
            <stat.icon className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className={`text-[10px] font-bold uppercase tracking-[0.18em] ${dark ? "text-zinc-400" : "text-slate-500"}`}>
              {stat.title}
            </p>
            <p className={`mt-0.5 truncate text-xl font-semibold tracking-tight ${dark ? "text-zinc-50" : "text-slate-900"}`}>
              {stat.value}
            </p>
            <p className={`truncate text-[11px] ${dark ? "text-zinc-400" : "text-slate-500"}`}>{stat.note}</p>
          </div>
        </article>
      ))}
    </section>
  );
}
