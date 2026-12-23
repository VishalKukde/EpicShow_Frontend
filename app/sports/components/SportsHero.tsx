"use client";

import { Trophy, Zap } from "lucide-react";

export const SPORTS_HERO_STYLES = ["stadium", "classic", "floodlights", "scoreboard"] as const;
export type SportsHeroStyle = (typeof SPORTS_HERO_STYLES)[number];

export const SPORTS_HERO_META: Record<SportsHeroStyle, { label: string; blurb: string }> = {
  stadium: { label: "Stadium Night", blurb: "Big headline with live season stats in glass tiles." },
  classic: { label: "Classic", blurb: "Clean, compact title and subtitle, like the Movies page." },
  floodlights: { label: "Floodlights", blurb: "IPL blue and orange beams over the stadium rim." },
  scoreboard: { label: "Scoreboard", blurb: "A glowing LED scoreboard showing the season numbers." },
};

export const isSportsHeroStyle = (value: unknown): value is SportsHeroStyle =>
  typeof value === "string" && (SPORTS_HERO_STYLES as readonly string[]).includes(value);

export type HeroStat = { label: string; value: number };

type Props = {
  style: SportsHeroStyle;
  league: string;
  stats: HeroStat[];
  loading?: boolean;
  /** Fill the whole viewport (100svh), content centred. */
  fullScreen?: boolean;
};

const IPL_BLUE = "#2563eb";
const IPL_ORANGE = "#f97316";

const GLASS =
  "rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 backdrop-blur-md dark:bg-white/[0.06] dark:shadow-none dark:ring-white/10";

const val = (stat: HeroStat, loading?: boolean) => (loading ? "–" : stat.value);

/* ───────────── 1. Stadium Night (the original) ───────────── */

function StadiumHero({ league, stats, loading }: Omit<Props, "style">) {
  return (
    <header className="mt-8 sm:mt-10">
      <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.25em] text-slate-700 ring-1 ring-slate-200 dark:bg-white/10 dark:text-white dark:ring-white/15">
        <Trophy className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />
        {league} · Season fixtures
      </span>
      <h1 className="mt-4 text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">
        Feel the roar.
        <span className="block bg-gradient-to-r from-indigo-600 via-violet-600 to-rose-500 bg-clip-text text-transparent dark:from-amber-300 dark:via-orange-400 dark:to-rose-400">
          Book the match.
        </span>
      </h1>
      <p className="mt-3 max-w-xl text-sm text-slate-600 dark:text-white/65 sm:text-base">
        Every IPL fixture in one place, with live stadium seating, from stand to row to seat.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className={`${GLASS} px-4 py-3`}>
            <p className="text-2xl font-black tabular-nums">{val(stat, loading)}</p>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-white/45">{stat.label}</p>
          </div>
        ))}
      </div>
    </header>
  );
}

/* ───────────── 2. Classic (compact) ───────────── */

function ClassicHero({ league }: Omit<Props, "style">) {
  return (
    <header className="mt-8 text-center sm:mt-10">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/25">
        <Trophy className="h-6 w-6" />
      </span>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-5xl">Sports</h1>
      <p className="mx-auto mt-3 max-w-xl text-sm text-slate-500 dark:text-white/60 sm:text-base">
        Live {league} matches and tournament fixtures at stadiums near you
      </p>
    </header>
  );
}

/* ───────────── 3. Floodlights (IPL blue and orange) ───────────── */

function FloodlightsHero({ league, stats, loading, fullScreen }: Omit<Props, "style">) {
  return (
    <header
      className={`relative overflow-hidden px-5 ${
        fullScreen ? "flex flex-col justify-center pb-8 pt-24 sm:min-h-[100svh] sm:pb-28 sm:pt-32" : "pb-14 pt-10 sm:pb-20 sm:pt-16"
      }`}
    >
      {/* sky */}
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-b from-sky-100 via-white to-orange-50 dark:from-[#0a1330] dark:via-[#0b1226] dark:to-[#1a0f08]"
      />
      {/* beams */}
      {[8, 30, 70, 92].map((left, i) => (
        <span
          key={left}
          aria-hidden
          className="absolute top-0 h-full w-24 origin-top opacity-50 blur-[2px] dark:opacity-70 sm:w-32"
          style={{
            left: `${left}%`,
            transform: `translateX(-50%) rotate(${i < 2 ? -14 + i * 6 : 8 + (i - 2) * 6}deg)`,
            backgroundImage: `linear-gradient(to bottom, ${i % 2 ? IPL_ORANGE : IPL_BLUE}88, transparent 85%)`,
            clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)",
          }}
        />
      ))}
      {/* stadium rim */}
      <svg aria-hidden viewBox="0 0 1000 200" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-32 w-full opacity-60 dark:opacity-80">
        <ellipse cx="500" cy="230" rx="560" ry="150" fill="none" stroke={IPL_BLUE} strokeWidth="3" opacity="0.5" />
        <ellipse cx="500" cy="250" rx="600" ry="150" fill="none" stroke={IPL_ORANGE} strokeWidth="3" opacity="0.5" />
        <ellipse cx="500" cy="270" rx="640" ry="150" fill="none" stroke={IPL_BLUE} strokeWidth="2" opacity="0.35" />
      </svg>

      {/* soft fade into the page colour, so the hero has no hard bottom edge */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent via-[#f3f5fb]/70 to-[#f3f5fb] dark:via-[#070b17]/70 dark:to-[#070b17]"
      />
      <div className="relative mx-auto max-w-6xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.25em] text-slate-700 ring-1 ring-slate-200 backdrop-blur dark:bg-white/10 dark:text-white dark:ring-white/15">
          <Zap className="h-3.5 w-3.5" style={{ color: IPL_ORANGE }} />
          Season live
        </span>
        <h1 className="mt-3 text-5xl font-black leading-none tracking-tight sm:mt-4 sm:text-8xl">
          <span className="bg-clip-text text-transparent" style={{ backgroundImage: `linear-gradient(90deg, ${IPL_BLUE}, ${IPL_ORANGE})` }}>
            {league}
          </span>
        </h1>
        <p className="mt-3 text-sm font-semibold uppercase tracking-[0.35em] text-slate-600 dark:text-white/70">
          Under the lights
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:mt-6 sm:gap-2.5">
          {stats.map((stat) => (
            <span
              key={stat.label}
              className="inline-flex items-baseline gap-2 rounded-full bg-white/85 px-4 py-2 ring-1 ring-slate-200 backdrop-blur dark:bg-white/10 dark:ring-white/15"
            >
              <span className="text-lg font-black tabular-nums">{val(stat, loading)}</span>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-white/55">{stat.label}</span>
            </span>
          ))}
        </div>
      </div>
    </header>
  );
}

/* ───────────── 4. Scoreboard (LED) ───────────── */

function ScoreboardHero({ league, stats, loading, fullScreen }: Omit<Props, "style">) {
  return (
    <header className={fullScreen ? "flex flex-col justify-center pb-6 pt-24 sm:min-h-[100svh] sm:pb-16 sm:pt-32" : "mt-8 sm:mt-10"}>
      <div className="mx-auto max-w-6xl px-5">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em] text-slate-600 dark:text-white/65">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
          </span>
          {league} · Season live
        </div>
        <h1 className="mt-3 text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">
          The season,
          <span className="block bg-clip-text text-transparent" style={{ backgroundImage: `linear-gradient(90deg, ${IPL_BLUE}, ${IPL_ORANGE})` }}>
            on the board.
          </span>
        </h1>
      </div>

      {/* The board stays dark in both themes, like a real stadium scoreboard */}
      <div className="mt-8 border-y border-white/10 bg-[#05080f] py-6 sm:py-8">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px px-5 sm:grid-cols-4 [&>div]:border-white/10 sm:[&>div]:border-l first:[&>div]:border-l-0">
          {stats.map((stat) => (
            <div key={stat.label} className="px-4 py-3 text-center">
              <p
                className="font-mono text-4xl font-black tabular-nums sm:text-6xl"
                style={{ color: IPL_ORANGE, textShadow: `0 0 18px ${IPL_ORANGE}99` }}
              >
                {loading ? "--" : String(stat.value).padStart(2, "0")}
              </p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.25em] text-sky-300/80">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </header>
  );
}

export default function SportsHero({ style, ...rest }: Props) {
  switch (style) {
    case "classic":
      return <ClassicHero {...rest} />;
    case "floodlights":
      return <FloodlightsHero {...rest} />;
    case "scoreboard":
      return <ScoreboardHero {...rest} />;
    default:
      return <StadiumHero {...rest} />;
  }
}
