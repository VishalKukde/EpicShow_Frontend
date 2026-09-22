"use client";

import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { CategoryCardShell } from "@/app/components/category/CategoryCard";
import { isMatchCompleted, MATCH_COMPLETED_MESSAGE, type SportMatch } from "@/app/sports/data";
import { getTeamVisual, type TeamVisual } from "./teamTheme";

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(new Date(`${date}T00:00:00`));

/** A team is drawn as its short name on its brand colour — no artwork. */
function TeamChip({ team, teamName }: { team: TeamVisual; teamName: string }) {
  return (
    <span
      className="inline-flex min-w-0 items-center rounded-lg px-2.5 py-1 text-xs font-black tracking-[0.1em]"
      style={{ backgroundColor: team.backgroundColor, color: team.color }}
    >
      <span className="truncate">{team.shortName}</span>
      <span className="sr-only">{teamName}</span>
    </span>
  );
}

export default function SportMatchCard({ match }: { match: SportMatch }) {
  const teamA = getTeamVisual(match.teamA);
  const teamB = getTeamVisual(match.teamB);
  const completed = isMatchCompleted(match.date);
  const fromPrice = match.prices?.standard;

  const card = (
    <CategoryCardShell
      interactive={!completed}
      className={`flex flex-col p-3 ${completed ? "opacity-70 grayscale-[0.35]" : ""}`}
    >
      {/* Meta row: match number and date */}
      <div className="flex items-center justify-between gap-2">
        <span className="truncate rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
          {match.matchNo}
        </span>
        <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-zinc-500">
          {completed ? "Booking closed" : formatDate(match.date)}
        </span>
      </div>

      {/* Teams */}
      <div className="mt-2 flex items-center gap-2">
        <TeamChip team={teamA} teamName={match.teamA} />
        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400 dark:text-zinc-500">
          vs
        </span>
        <TeamChip team={teamB} teamName={match.teamB} />
      </div>

      {/* Fixture */}
      <p className="mt-2 truncate text-xs font-semibold text-gray-900 dark:text-gray-50">
        {match.teamA} <span className="font-normal text-gray-400 dark:text-zinc-500">vs</span>{" "}
        {match.teamB}
      </p>

      {/* Footer: venue and entry price */}
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="flex min-w-0 items-center gap-1 text-[11px] text-gray-500 dark:text-zinc-400">
          <MapPin size={11} className="shrink-0" />
          <span className="truncate">
            {match.venue}, {match.city}
          </span>
        </p>

        {!completed && typeof fromPrice === "number" && (
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
            ₹{fromPrice.toLocaleString()}
            <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        )}
      </div>
    </CategoryCardShell>
  );

  if (completed) {
    return (
      <div aria-disabled="true" title={MATCH_COMPLETED_MESSAGE} className="block h-full cursor-not-allowed">
        {card}
      </div>
    );
  }

  return (
    <Link href={`/sports/${match._id}`} className="group block h-full">
      {card}
    </Link>
  );
}
