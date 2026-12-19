import { Languages } from "lucide-react";
import { languageOptions, type Language } from "./PreferenceTypes";

type LanguageCardProps = {
  dark: boolean;
  language: Language;
  setLanguage: (language: Language) => void;
};

export function LanguageCard({ dark, language, setLanguage }: LanguageCardProps) {
  return (
    <article
      className={`rounded-3xl border p-5 ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
            dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-100 text-indigo-600"
          }`}
        >
          <Languages className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <h2 className={`text-sm font-semibold ${dark ? "text-zinc-50" : "text-slate-900"}`}>Language</h2>
          <p className={`text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
            English is currently supported.
          </p>
        </div>
      </div>

      <div className={`mt-3 divide-y ${dark ? "divide-white/8" : "divide-slate-100"}`}>
        {languageOptions.map((option) => {
          const selected = language === option.value;
          return (
            <button
              key={option.value}
              type="button"
              disabled={!option.enabled}
              onClick={() => option.enabled && setLanguage(option.value)}
              className={`flex w-full items-center justify-between gap-3 py-3 text-left text-sm transition ${
                !option.enabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`grid h-4 w-4 place-items-center rounded-full border ${
                    selected
                      ? "border-indigo-500 bg-indigo-600"
                      : dark
                        ? "border-white/20"
                        : "border-slate-300"
                  }`}
                >
                  {selected && <span className="h-1.5 w-1.5 rounded-full" style={{ background: "#ffffff" }} />}
                </span>
                <span className={`font-medium capitalize ${dark ? "text-zinc-50" : "text-slate-900"}`}>
                  {option.label}
                </span>
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] ${
                  option.enabled
                    ? dark
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-emerald-50 text-emerald-700"
                    : dark
                      ? "bg-white/8 text-zinc-400"
                      : "bg-slate-100 text-slate-500"
                }`}
              >
                {option.enabled ? "Enabled" : "Disabled"}
              </span>
            </button>
          );
        })}
      </div>
    </article>
  );
}
