import { Moon, Palette, Sun } from "lucide-react";
import type { ThemeMode } from "@/store/themeStore";

type AppearanceCardProps = {
  dark: boolean;
  isPro: boolean;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
};

export function AppearanceCard({ dark, isPro, setTheme, toggleTheme }: AppearanceCardProps) {
  const segBase =
    "inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition";
  const inactive = dark ? "text-zinc-300 hover:bg-white/8" : "text-slate-600 hover:bg-slate-100";

  return (
    <article
      className={`rounded-3xl border p-5 ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
              dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-100 text-indigo-600"
            }`}
          >
            <Palette className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className={`text-sm font-semibold ${dark ? "text-zinc-50" : "text-slate-900"}`}>Appearance</h2>
            <p className={`text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
              Choose light or dark theme for your profile.
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] ${
            dark ? "bg-white/8 text-zinc-300" : "bg-slate-100 text-slate-600"
          }`}
        >
          {isPro ? `Active: ${dark ? "Dark" : "Light"}` : "Free: Light only"}
        </span>
      </div>

      <div
        className={`mt-4 flex gap-1 rounded-2xl border p-1 ${dark ? "border-white/10" : "border-slate-200"}`}
      >
        <button
          type="button"
          onClick={() => setTheme("light")}
          disabled={!isPro && dark}
          className={`${segBase} ${!dark ? "bg-indigo-600 text-white" : inactive} ${
            !isPro && dark ? "cursor-not-allowed opacity-50" : ""
          }`}
        >
          <Sun className="h-4 w-4" />
          Light
        </button>
        <button
          type="button"
          onClick={() => setTheme("dark")}
          disabled={!isPro}
          className={`${segBase} ${dark ? "bg-indigo-600 text-white" : inactive} ${
            !isPro ? "cursor-not-allowed opacity-50" : ""
          }`}
        >
          <Moon className="h-4 w-4" />
          Dark
        </button>
      </div>

      <div className={`mt-3 flex items-center justify-between gap-3 border-t pt-3 ${dark ? "border-white/8" : "border-slate-100"}`}>
        <div className="min-w-0">
          <p className={`text-sm font-medium ${dark ? "text-zinc-50" : "text-slate-900"}`}>Toggle theme</p>
          <p className={`text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
            Quick switch between light and dark mode
          </p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          disabled={!isPro}
          role="switch"
          aria-checked={dark}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
            dark ? "bg-indigo-600" : "bg-slate-300"
          } ${!isPro ? "cursor-not-allowed opacity-50" : ""}`}
        >
          <span
            className={`inline-block h-5 w-5 rounded-full shadow-sm transition-transform ${
              dark ? "translate-x-5" : "translate-x-0.5"
            }`}
            style={{ background: "#ffffff" }}
          />
        </button>
      </div>
    </article>
  );
}
