"use client";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useThemeStore } from "@/store/themeStore";

type Props = {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  actions?: ReactNode;
};

/** Compact, consistent header shared by the profile pages. */
export default function ProfilePageHeader({ icon: Icon, title, subtitle, actions }: Props) {
  const dark = useThemeStore((s) => s.mode === "dark");
  return (
    <header
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 lg:py-2.5 ${
        dark ? "border-white/10 bg-zinc-900/60" : "border-slate-200 bg-white shadow-sm"
      }`}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <span
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
            dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-50 text-indigo-600"
          }`}
        >
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0">
          <h1 className={`leading-snug lg:truncate text-base font-semibold tracking-tight sm:text-lg ${dark ? "text-zinc-50" : "text-slate-900"}`}>
            {title}
          </h1>
          <p className={`text-xs leading-relaxed lg:truncate ${dark ? "text-zinc-400" : "text-slate-500"}`}>{subtitle}</p>
        </div>
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  );
}
