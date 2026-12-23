"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Clapperboard, Gamepad2 } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";

export type ShowcaseVariant = "events" | "gaming" | "movies";

export const SHOWCASE_HERO_STYLES = ["beams", "classic", "spotlight", "marquee"] as const;
export type ShowcaseHeroStyle = (typeof SHOWCASE_HERO_STYLES)[number];

export const SHOWCASE_HERO_META: Record<ShowcaseHeroStyle, { label: string; blurb: string }> = {
  beams: { label: "Light beams", blurb: "Full-height hero with sweeping stage lights and live stats." },
  classic: { label: "Classic", blurb: "Compact and clean: icon, title and tagline, then straight to the listings." },
  spotlight: { label: "Spotlight", blurb: "One big spotlight over a centred title, with stats in glass cards." },
  marquee: { label: "Marquee", blurb: "Bold repeating headline behind the title, like a venue marquee." },
};

export const isShowcaseHeroStyle = (value: unknown): value is ShowcaseHeroStyle =>
  typeof value === "string" && (SHOWCASE_HERO_STYLES as readonly string[]).includes(value);

const THEME: Record<ShowcaseVariant, { a: string; b: string; badge: string; title: string; tagline: string; Icon: typeof CalendarDays }> = {
  movies: {
    a: "#6366f1",
    b: "#f43f5e",
    badge: "Now showing",
    title: "Movies",
    tagline: "Now showing & upcoming releases near you",
    Icon: Clapperboard,
  },
  events: {
    a: "#7c3aed",
    b: "#f59e0b",
    badge: "Live experiences",
    title: "Events",
    tagline: "Concerts, comedy, festivals and workshops",
    Icon: CalendarDays,
  },
  gaming: {
    a: "#10b981",
    b: "#6366f1",
    badge: "Esports & tournaments",
    title: "Gaming",
    tagline: "Live tournaments and gaming experiences",
    Icon: Gamepad2,
  },
};

export type ShowcaseStat = { label: string; value: number };

type Props = {
  variant: ShowcaseVariant;
  /** Undefined while the admin's choice is still loading: reserves the space so the page doesn't jump. */
  style?: ShowcaseHeroStyle;
  stats: ShowcaseStat[];
  loading?: boolean;
  /** Used by the admin preview: fixed height, no navbar tweak, no scrolling. */
  preview?: boolean;
};

/** The background layers dissolve into the page colour, so the hero has no visible bottom edge. */
const EASED = "linear-gradient(to bottom, #000 0%, #000 30%, rgba(0,0,0,0.92) 42%, rgba(0,0,0,0.75) 54%, rgba(0,0,0,0.5) 66%, rgba(0,0,0,0.28) 77%, rgba(0,0,0,0.12) 88%, rgba(0,0,0,0.03) 96%, transparent 100%)";
const BG_MASK = { maskImage: EASED, WebkitMaskImage: EASED } as const;

/** Second blend layer in the exact page colour, eased, so nothing can end in a line. */
const PAGE_BLEND = {
  backgroundImage:
    "linear-gradient(to bottom, transparent 0%, color-mix(in srgb, var(--background) 10%, transparent) 25%, color-mix(in srgb, var(--background) 35%, transparent) 50%, color-mix(in srgb, var(--background) 70%, transparent) 75%, var(--background) 100%)",
} as const;
const GRID = {
  backgroundImage: "repeating-linear-gradient(90deg, #fff 0 1px, transparent 1px 72px), repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 72px)",
  maskImage: "linear-gradient(to bottom, #000 40%, transparent)",
  WebkitMaskImage: "linear-gradient(to bottom, #000 40%, transparent)",
};

const full = (preview?: boolean) =>
  preview ? "min-h-[560px] pt-16 pb-16" : "pt-24 pb-8 sm:min-h-[90svh] sm:pt-28 sm:pb-24";

function StatChips({ stats, loading }: { stats: ShowcaseStat[]; loading?: boolean }) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:mt-7 sm:gap-2.5">
      {stats.map((stat) => (
        <span
          key={stat.label}
          className="inline-flex items-baseline gap-1.5 rounded-full bg-white/85 px-3 py-1.5 ring-1 sm:gap-2 sm:px-4 sm:py-2 ring-slate-200 backdrop-blur dark:bg-white/10 dark:ring-white/15"
        >
          <span className="text-base font-black tabular-nums sm:text-lg">{loading ? "–" : stat.value}</span>
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-white/55">{stat.label}</span>
        </span>
      ))}
    </div>
  );
}

const Reveal = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <motion.div
    initial={{ opacity: 0, y: 18 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

/** 1. Light beams: the original full-height hero. */
function BeamsHero({ variant, stats, loading, preview }: Props) {
  const { a, b, badge, title, tagline, Icon } = THEME[variant];
  return (
    <section className={`relative flex select-none flex-col items-center justify-center overflow-hidden px-5 text-center ${full(preview)}`}>
      <div aria-hidden className="absolute inset-0" style={BG_MASK}>
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-slate-100 via-white to-slate-50 dark:from-[#0a1330] dark:via-[#0b1226] dark:to-[#0b0f1c]" />
      <div
        aria-hidden
        className="absolute inset-0 opacity-40 dark:opacity-100"
        style={{ backgroundImage: `radial-gradient(55% 70% at 8% 10%, ${a}55, transparent 70%), radial-gradient(55% 70% at 92% 10%, ${b}40, transparent 70%), radial-gradient(60% 45% at 50% 110%, ${a}40, transparent 70%)` }}
      />
      {[10, 32, 68, 90].map((left, i) => (
        <span
          key={left}
          aria-hidden
          className="absolute top-0 h-full w-24 origin-top opacity-40 blur-[2px] dark:opacity-60 sm:w-32"
          style={{
            left: `${left}%`,
            transform: `translateX(-50%) rotate(${i < 2 ? -14 + i * 6 : 8 + (i - 2) * 6}deg)`,
            backgroundImage: `linear-gradient(to bottom, ${i % 2 ? b : a}80, transparent 85%)`,
            clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)",
          }}
        />
      ))}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden opacity-[0.05] dark:block" style={GRID} />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%]" style={PAGE_BLEND} />
      <Reveal className="relative mx-auto w-full max-w-4xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.25em] text-slate-700 ring-1 ring-slate-200 backdrop-blur dark:bg-white/10 dark:text-white/80 dark:ring-white/15">
          <Icon className="h-3.5 w-3.5" style={{ color: b }} />
          {badge}
        </span>
        <h1 className="m-0 mt-3 text-5xl font-black leading-none tracking-tight sm:mt-5 sm:text-8xl">
          <span className="bg-clip-text text-transparent" style={{ backgroundImage: `linear-gradient(90deg, ${a}, ${b})` }}>{title}</span>
        </h1>
        <p className="m-0 mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600 dark:text-white/70 sm:mt-4 sm:text-sm sm:tracking-[0.3em]">{tagline}</p>
        <StatChips stats={stats} loading={loading} />
      </Reveal>
    </section>
  );
}

/** 2. Classic: compact, no stats. */
function ClassicHero({ variant, preview }: Props) {
  const { a, b, title, tagline, Icon } = THEME[variant];
  return (
    <section className={`relative select-none px-6 text-center ${preview ? "pt-20 pb-16" : "pt-24 pb-6 sm:pt-28 sm:pb-14"}`}>
      <Reveal>
        <span
          className="mx-auto grid h-12 w-12 place-items-center rounded-2xl text-white shadow-lg"
          style={{ backgroundImage: `linear-gradient(135deg, ${a}, ${b})` }}
        >
          <Icon className="h-6 w-6" />
        </span>
        <h1 className="m-0 mt-4 text-4xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-5xl">{title}</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-slate-500 dark:text-white/60 sm:text-base">{tagline}</p>
      </Reveal>
    </section>
  );
}

/** 3. Spotlight: one big cone of light, stats in glass cards. */
function SpotlightHero({ variant, stats, loading, preview }: Props) {
  const { a, b, badge, title, tagline, Icon } = THEME[variant];
  return (
    <section className={`relative flex select-none flex-col items-center justify-center overflow-hidden px-5 text-center ${full(preview)}`}>
      <div aria-hidden className="absolute inset-0" style={BG_MASK}>
      <div aria-hidden className="absolute inset-0 bg-slate-50 dark:bg-[#070b17]" />
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-full opacity-60 dark:opacity-100"
        style={{ backgroundImage: `radial-gradient(40% 75% at 50% 0%, ${a}66, transparent 72%), radial-gradient(70% 50% at 50% 100%, ${b}33, transparent 70%)` }}
      />
      <span
        aria-hidden
        className="absolute top-0 left-1/2 h-full w-[70%] -translate-x-1/2 opacity-30 blur-md dark:opacity-40"
        style={{ backgroundImage: `linear-gradient(to bottom, ${a}, transparent 80%)`, clipPath: "polygon(44% 0, 56% 0, 100% 100%, 0 100%)" }}
      />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%]" style={PAGE_BLEND} />
      <Reveal className="relative mx-auto w-full max-w-4xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.25em] text-slate-700 ring-1 ring-slate-200 backdrop-blur dark:bg-white/10 dark:text-white/80 dark:ring-white/15">
          <Icon className="h-3.5 w-3.5" style={{ color: b }} />
          {badge}
        </span>
        <h1 className="m-0 mt-3 text-4xl font-black leading-none tracking-tight text-slate-900 dark:text-white sm:mt-5 sm:text-7xl">{title}</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 dark:text-white/65 sm:mt-4 sm:text-base">{tagline}</p>
        <div className="mx-auto mt-4 grid max-w-2xl grid-cols-2 gap-2 sm:mt-8 sm:grid-cols-4 sm:gap-3">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl bg-white px-3 py-2 shadow-sm sm:px-4 sm:py-3 ring-1 ring-slate-200 backdrop-blur-md dark:bg-white/[0.06] dark:shadow-none dark:ring-white/10">
              <p className="m-0 text-xl font-black tabular-nums sm:text-2xl">{loading ? "–" : stat.value}</p>
              <p className="m-0 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-white/45">{stat.label}</p>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

/** 4. Marquee: repeating outlined headline behind the title. */
function MarqueeHero({ variant, stats, loading, preview }: Props) {
  const { a, b, badge, title, tagline, Icon } = THEME[variant];
  const word = title.toUpperCase();
  return (
    <section className={`relative flex select-none flex-col items-center justify-center overflow-hidden px-5 text-center ${full(preview)}`}>
      <div aria-hidden className="absolute inset-0" style={BG_MASK}>
      <div aria-hidden className="absolute inset-0 bg-slate-50 dark:bg-[#080b16]" />
      <div
        aria-hidden
        className="absolute inset-0 opacity-50 dark:opacity-100"
        style={{ backgroundImage: `radial-gradient(60% 60% at 50% 50%, ${a}30, transparent 75%), radial-gradient(50% 40% at 90% 100%, ${b}30, transparent 70%)` }}
      />
      <div aria-hidden className="absolute inset-0 flex -rotate-6 scale-125 flex-col justify-center gap-1 overflow-hidden">
        {[0, 1, 2, 3, 4].map((row) => (
          <p
            key={row}
            className="m-0 whitespace-nowrap text-[7rem] font-black leading-[0.95] tracking-tight text-transparent opacity-[0.12] dark:opacity-[0.16]"
            style={{ WebkitTextStroke: `2px ${row % 2 ? b : a}`, transform: `translateX(${row % 2 ? "-8%" : "-22%"})` }}
          >
            {`${word} · `.repeat(8)}
          </p>
        ))}
      </div>
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%]" style={PAGE_BLEND} />
      <Reveal className="relative mx-auto w-full max-w-4xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.25em] text-slate-700 ring-1 ring-slate-200 backdrop-blur dark:bg-white/10 dark:text-white/80 dark:ring-white/15">
          <Icon className="h-3.5 w-3.5" style={{ color: b }} />
          {badge}
        </span>
        <h1 className="m-0 mt-3 text-5xl font-black leading-none tracking-tight sm:mt-5 sm:text-8xl">
          <span className="bg-clip-text text-transparent" style={{ backgroundImage: `linear-gradient(90deg, ${a}, ${b})` }}>{title}</span>
        </h1>
        <p className="m-0 mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600 dark:text-white/70 sm:mt-4 sm:text-sm sm:tracking-[0.3em]">{tagline}</p>
        <StatChips stats={stats} loading={loading} />
      </Reveal>
    </section>
  );
}

/**
 * Hero for the Events and Gaming pages. The admin picks the design under
 * Admin > Settings > Hero style; the full-height designs take 90% of the first screen.
 */
export default function CategoryShowcaseHero(props: Props) {
  const { style, preview } = props;
  const dark = useThemeStore((s) => s.mode) === "dark";
  const overDarkHero = dark && !preview && style !== "classic";

  // The hero is dark in dark mode, so the navbar uses its light-on-dark treatment over it.
  useEffect(() => {
    if (!overDarkHero) return;
    const root = document.documentElement;
    root.setAttribute("data-over-hero", "");
    return () => root.removeAttribute("data-over-hero");
  }, [overDarkHero]);

  if (!style) return <section aria-busy="true" className={preview ? "min-h-[560px]" : "min-h-[220px] sm:min-h-[90svh]"} />;
  if (style === "classic") return <ClassicHero {...props} />;
  if (style === "spotlight") return <SpotlightHero {...props} />;
  if (style === "marquee") return <MarqueeHero {...props} />;
  return <BeamsHero {...props} />;
}
