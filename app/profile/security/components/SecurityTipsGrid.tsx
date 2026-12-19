import type { SecurityTip } from "../data";
import { useThemeStore } from "@/store/themeStore";

type SecurityTipsGridProps = {
  tips: SecurityTip[];
};

export default function SecurityTipsGrid({ tips }: SecurityTipsGridProps) {
  const dark = useThemeStore((s) => s.mode === "dark");

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {tips.map((tip) => (
        <article
          key={tip.title}
          className={`flex items-start gap-3 rounded-2xl border p-4 ${
            dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"
          }`}
        >
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-100 text-indigo-600"
            }`}
          >
            <tip.icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className={`text-sm font-semibold ${dark ? "text-zinc-50" : "text-slate-900"}`}>{tip.title}</p>
            <p className={`mt-0.5 text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>{tip.note}</p>
          </div>
        </article>
      ))}
    </section>
  );
}
