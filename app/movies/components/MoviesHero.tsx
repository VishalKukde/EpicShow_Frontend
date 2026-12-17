"use client";

import { Clapperboard, Film } from "lucide-react";

export const MOVIES_HERO_STYLES = ["classic", "spotlight", "marquee", "filmstrip"] as const;
export type MoviesHeroStyle = (typeof MOVIES_HERO_STYLES)[number];

export const MOVIES_HERO_META: Record<MoviesHeroStyle, { label: string; blurb: string }> = {
  classic: { label: "Classic", blurb: "Clean, compact title and subtitle." },
  spotlight: { label: "Spotlight", blurb: "A cinema spotlight beam over a bold headline." },
  marquee: { label: "Marquee", blurb: "A theatre marquee sign with glowing bulbs." },
  filmstrip: { label: "Film Strip", blurb: "Perforated film reel edges with live stats." },
};

export const isMoviesHeroStyle = (value: unknown): value is MoviesHeroStyle =>
  typeof value === "string" && (MOVIES_HERO_STYLES as readonly string[]).includes(value);

export type MovieHeroStat = { label: string; value: number };

type Props = { style: MoviesHeroStyle; stats: MovieHeroStat[]; loading?: boolean };

const val = (s: MovieHeroStat, loading?: boolean) => (loading ? "–" : s.value);

const SUBTITLE = "Now showing & upcoming releases in theatres near you";

/* ───── 1. Classic (the original) ───── */
function ClassicHero() {
  return (
    <section className="bg-background px-6 pb-16 pt-28 text-center">
      <h1 className="mb-4 text-4xl font-semibold text-gray-900 dark:text-gray-50 sm:text-5xl">Movies</h1>
      <p className="mx-auto max-w-xl text-gray-500 dark:text-zinc-400">{SUBTITLE}</p>
    </section>
  );
}

/* ───── 2. Spotlight ───── */
function SpotlightHero({ stats, loading }: Omit<Props, "style">) {
  return (
    <section className="relative overflow-hidden px-6 pb-14 pt-28 text-center">
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-b from-indigo-100 via-white to-transparent dark:from-[#14122e] dark:via-[#0b0a1c] dark:to-transparent"
      />
      <span
        aria-hidden
        className="absolute left-1/2 top-0 h-full w-[46rem] max-w-full -translate-x-1/2 opacity-60 dark:opacity-80"
        style={{
          backgroundImage: "linear-gradient(to bottom, rgba(99,102,241,0.45), transparent 80%)",
          clipPath: "polygon(44% 0, 56% 0, 100% 100%, 0 100%)",
        }}
      />
      <div className="relative">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/30">
          <Clapperboard className="h-6 w-6" />
        </span>
        <h1 className="mt-5 text-5xl font-black tracking-tight text-gray-900 dark:text-white sm:text-7xl">
          Lights. <span className="bg-gradient-to-r from-indigo-600 to-fuchsia-500 bg-clip-text text-transparent">Camera.</span> Book.
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-gray-600 dark:text-zinc-300 sm:text-base">{SUBTITLE}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {stats.map((s) => (
            <span key={s.label} className="inline-flex items-baseline gap-2 rounded-full bg-white/85 px-4 py-2 ring-1 ring-slate-200 backdrop-blur dark:bg-white/10 dark:ring-white/15">
              <span className="text-lg font-black tabular-nums text-gray-900 dark:text-white">{val(s, loading)}</span>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500 dark:text-zinc-400">{s.label}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───── 3. Marquee (full width) ───── */
function MarqueeHero({ stats, loading }: Omit<Props, "style">) {
  const bulbs = Array.from({ length: 40 });
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#1b1340] to-[#0d0a24] px-6 pb-14 pt-32 text-center">
      <div className="absolute inset-x-0 top-24 flex justify-between px-3" aria-hidden>
        {bulbs.map((_, i) => (
          <span key={i} className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_2px_rgba(252,211,77,0.8)]" style={{ opacity: i % 2 ? 1 : 0.55 }} />
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-3 flex justify-between px-3" aria-hidden>
        {bulbs.map((_, i) => (
          <span key={i} className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_2px_rgba(252,211,77,0.8)]" style={{ opacity: i % 2 ? 0.55 : 1 }} />
        ))}
      </div>
      <div className="relative mx-auto max-w-4xl pt-6">
        <p className="m-0 text-[11px] font-bold uppercase tracking-[0.5em] text-indigo-200">Now showing</p>
        <h1 className="mt-2 text-6xl font-black uppercase tracking-wide text-white sm:text-8xl" style={{ textShadow: "0 0 28px rgba(165,180,252,0.7)" }}>
          Movies
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-indigo-100/80">{SUBTITLE}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-8">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <p className="m-0 font-mono text-3xl font-black tabular-nums text-amber-300">{val(s, loading)}</p>
              <p className="m-0 text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-200/80">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───── 4. Film strip (full width) ───── */
function Perforations() {
  return (
    <div aria-hidden className="flex justify-between overflow-hidden px-2">
      {Array.from({ length: 56 }).map((_, i) => (
        <span key={i} className="h-2.5 w-3.5 shrink-0 rounded-[3px] bg-slate-300 dark:bg-white/15" />
      ))}
    </div>
  );
}

function FilmstripHero({ stats, loading }: Omit<Props, "style">) {
  return (
    <section className="border-b border-slate-200 bg-white pt-24 dark:border-white/10 dark:bg-zinc-900">
      <Perforations />
      <div className="mx-auto grid max-w-6xl items-center gap-6 px-6 py-10 sm:grid-cols-[1.2fr_1fr] sm:py-14">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-indigo-600/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.25em] text-indigo-600 dark:text-indigo-300">
            <Film className="h-3.5 w-3.5" /> Cinema
          </span>
          <h1 className="mt-3 text-5xl font-black tracking-tight text-gray-900 dark:text-white sm:text-7xl">Movies</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-zinc-300">{SUBTITLE}</p>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl bg-slate-50 px-3 py-4 text-center ring-1 ring-slate-200 dark:bg-white/5 dark:ring-white/10">
              <p className="m-0 text-3xl font-black tabular-nums text-gray-900 dark:text-white">{val(s, loading)}</p>
              <p className="m-0 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500 dark:text-zinc-400">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
      <Perforations />
    </section>
  );
}

export default function MoviesHero({ style, ...rest }: Props) {
  switch (style) {
    case "spotlight":
      return <SpotlightHero {...rest} />;
    case "marquee":
      return <MarqueeHero {...rest} />;
    case "filmstrip":
      return <FilmstripHero {...rest} />;
    default:
      return <ClassicHero />;
  }
}

