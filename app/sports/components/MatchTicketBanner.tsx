"use client";

import { Calendar, Clock, MapPin } from "lucide-react";
import { getTeamVisual } from "./teamTheme";

const TIER_BY_STAND: Record<string, "vip" | "premium" | "standard"> = {
  A: "premium",
  B: "vip",
  C: "standard",
  D: "standard",
  E: "premium",
  F: "vip",
  G: "standard",
  H: "standard",
};

const TIER_CHIP = {
  vip: "bg-amber-400/20 text-amber-200 ring-amber-300/40",
  premium: "bg-indigo-400/20 text-indigo-200 ring-indigo-300/40",
  standard: "bg-white/10 text-white/80 ring-white/20",
} as const;

export const matchGlow = (teamA?: string, teamB?: string): [string, string] => [
  teamA ? getTeamVisual(teamA).backgroundColor : "#004BA0",
  teamB ? getTeamVisual(teamB).backgroundColor : "#F9D423",
];

/**
 * The match as a ticket: team badges, when and where, and the chosen seats.
 * Always dark, so it reads the same on light and dark checkout pages.
 */
export default function MatchTicketBanner({
  teamA,
  teamB,
  league,
  matchNo,
  date,
  time,
  venue,
  seats = [],
}: {
  teamA: string;
  teamB: string;
  league?: string;
  matchNo?: string;
  date?: string;
  time?: string;
  venue?: string;
  seats?: string[];
}) {
  const a = getTeamVisual(teamA);
  const b = getTeamVisual(teamB);

  const dateText = date
    ? new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" }).format(
        new Date(`${date}T00:00:00`)
      )
    : "";

  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#0b1020] text-white shadow-[0_20px_50px_rgba(15,23,42,0.35)] ring-1 ring-white/10">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(60% 110% at 0% 50%, ${a.backgroundColor}80 0%, transparent 70%), radial-gradient(60% 110% at 100% 50%, ${b.backgroundColor}80 0%, transparent 70%)`,
        }}
      />
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, #fff 0 1px, transparent 1px 48px), repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 48px)",
        }}
      />

      <div className="relative p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="truncate text-[10px] font-bold uppercase tracking-[0.22em] text-white/70">
            {[league, matchNo].filter(Boolean).join(" · ") || "Match ticket"}
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/70 ring-1 ring-white/15">
            E-ticket
          </span>
        </div>

        <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex min-w-0 flex-col items-center text-center">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-2xl text-sm font-black tracking-wider shadow-[0_10px_24px_rgba(0,0,0,0.45)] ring-2 ring-white/15 sm:h-16 sm:w-16"
              style={{ backgroundColor: a.backgroundColor, color: a.color }}
            >
              {a.shortName}
            </span>
            <p className="mt-2 w-full truncate text-xs font-semibold text-white/90">{teamA}</p>
          </div>
          <span className="text-[11px] font-black tracking-[0.35em] text-white/55">VS</span>
          <div className="flex min-w-0 flex-col items-center text-center">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-2xl text-sm font-black tracking-wider shadow-[0_10px_24px_rgba(0,0,0,0.45)] ring-2 ring-white/15 sm:h-16 sm:w-16"
              style={{ backgroundColor: b.backgroundColor, color: b.color }}
            >
              {b.shortName}
            </span>
            <p className="mt-2 w-full truncate text-xs font-semibold text-white/90">{teamB}</p>
          </div>
        </div>

        {/* Ticket perforation */}
        <div className="relative my-5">
          <div className="border-t border-dashed border-white/25" />
          <span className="absolute -left-[30px] -top-2.5 h-5 w-5 rounded-full bg-slate-50 sm:-left-[34px] dark:bg-zinc-950" />
          <span className="absolute -right-[30px] -top-2.5 h-5 w-5 rounded-full bg-slate-50 sm:-right-[34px] dark:bg-zinc-950" />
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/80">
          {dateText && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-white/50" />
              {dateText}
            </span>
          )}
          {time && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-white/50" />
              {time}
            </span>
          )}
          {venue && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-white/50" />
              {venue}
            </span>
          )}
        </div>

        {seats.length > 0 && (
          <div className="mt-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">
              Your seats · {seats.length}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {seats.map((seat) => (
                <span
                  key={seat}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ring-1 ${TIER_CHIP[TIER_BY_STAND[seat[0]] ?? "standard"]}`}
                >
                  {seat}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
