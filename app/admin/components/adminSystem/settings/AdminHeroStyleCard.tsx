"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, CheckCircle2, Clapperboard, Gamepad2, Loader2, Trophy } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import { useSectionStore } from "@/store/sectionStore";
import SportsHero, {
  SPORTS_HERO_META,
  SPORTS_HERO_STYLES,
  isSportsHeroStyle,
  type HeroStat,
  type SportsHeroStyle,
} from "@/app/sports/components/SportsHero";

import CategoryShowcaseHero, {
  SHOWCASE_HERO_META,
  SHOWCASE_HERO_STYLES,
  isShowcaseHeroStyle,
  type ShowcaseHeroStyle,
} from "@/app/components/category/CategoryShowcaseHero";

const EVENT_STATS = [
  { label: "Events", value: 48 },
  { label: "Upcoming", value: 21 },
  { label: "Cities", value: 9 },
  { label: "Categories", value: 6 },
];

const GAMING_STATS = [
  { label: "Shows", value: 32 },
  { label: "Upcoming", value: 14 },
  { label: "Cities", value: 8 },
];

const SAMPLE_STATS: HeroStat[] = [
  { label: "Matches", value: 74 },
  { label: "Teams", value: 10 },
  { label: "Cities", value: 12 },
  { label: "Upcoming", value: 31 },
];

const DESIGN_WIDTH = 1100;

const MOVIE_STATS: HeroStat[] = [
  { label: "Now showing", value: 24 },
  { label: "Coming soon", value: 9 },
  { label: "Genres", value: 14 },
];

type Preview = (style: string) => React.ReactNode;

/** A live, scaled-down copy of the real hero, so the admin sees exactly what users will get. */
function HeroPreview({ render, style }: { render: Preview; style: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / DESIGN_WIDTH);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={frame}
      aria-hidden
      className="pointer-events-none relative h-44 select-none overflow-hidden rounded-xl bg-[#f3f5fb] text-slate-900 dark:bg-[#070b17] dark:text-white"
    >
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: DESIGN_WIDTH, transform: `scale(${scale})` }}>
        {render(style)}
      </div>
    </div>
  );
}

type PickerConfig = {
  key: "sports" | "movies" | "events" | "gaming";
  title: string;
  description: string;
  icon: React.ReactNode;
  styles: readonly string[];
  fallback: string;
  isStyle: (value: unknown) => boolean;
  meta: Record<string, { label: string; blurb: string }>;
  render: Preview;
};

const PICKERS: PickerConfig[] = [
  {
    key: "sports",
    title: "Sports page hero",
    description: "Pick the design shown at the top of the Sports page.",
    icon: <Trophy size={18} />,
    styles: SPORTS_HERO_STYLES,
    fallback: "stadium",
    isStyle: isSportsHeroStyle,
    meta: SPORTS_HERO_META,
    render: (style) => (
      <div className="px-10 pb-10">
        <SportsHero style={style as SportsHeroStyle} league="IPL" stats={SAMPLE_STATS} />
      </div>
    ),
  },
  {
    key: "movies",
    title: "Movies page hero",
    description: "Pick the design shown at the top of the Movies page.",
    icon: <Clapperboard size={18} />,
    styles: SHOWCASE_HERO_STYLES,
    fallback: "beams",
    isStyle: isShowcaseHeroStyle,
    meta: SHOWCASE_HERO_META,
    render: (style) => <CategoryShowcaseHero variant="movies" style={style as ShowcaseHeroStyle} stats={MOVIE_STATS} preview />,
  },
  {
    key: "events",
    title: "Events page hero",
    description: "Pick the design shown at the top of the Events page.",
    icon: <CalendarDays size={18} />,
    styles: SHOWCASE_HERO_STYLES,
    fallback: "beams",
    isStyle: isShowcaseHeroStyle,
    meta: SHOWCASE_HERO_META,
    render: (style) => <CategoryShowcaseHero variant="events" style={style as ShowcaseHeroStyle} stats={EVENT_STATS} preview />,
  },
  {
    key: "gaming",
    title: "Gaming page hero",
    description: "Pick the design shown at the top of the Gaming page.",
    icon: <Gamepad2 size={18} />,
    styles: SHOWCASE_HERO_STYLES,
    fallback: "beams",
    isStyle: isShowcaseHeroStyle,
    meta: SHOWCASE_HERO_META,
    render: (style) => <CategoryShowcaseHero variant="gaming" style={style as ShowcaseHeroStyle} stats={GAMING_STATS} preview />,
  },
];

function HeroPicker({ config }: { config: PickerConfig }) {
  const section = useSectionStore((s) => s.sections[config.key]);
  const setSection = useSectionStore((s) => s.setSection);
  const [savingStyle, setSavingStyle] = useState<string | null>(null);

  const current = config.isStyle(section.heroStyle) ? (section.heroStyle as string) : config.fallback;

  const choose = async (style: string) => {
    if (style === current || savingStyle) return;
    setSavingStyle(style);
    try {
      const data = await apiFetch(`/admin/sections/${config.key}`, {
        method: "PATCH",
        body: JSON.stringify({ heroStyle: style }),
      });
      if (data?.section) setSection(data.section);
      toast.success(`${config.title} set to "${config.meta[style].label}". It is live now.`);
    } catch {
      toast.error("Could not change the hero style.");
    } finally {
      setSavingStyle(null);
    }
  };

  return (
    <div
      style={{ background: "var(--admin-surface)", border: "1px solid var(--admin-border)", borderRadius: 20 }}
      className="space-y-5 p-6 shadow-lg"
    >
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500/12 text-indigo-500 dark:text-indigo-400">
          {config.icon}
        </span>
        <div>
          <h3 style={{ color: "var(--admin-text)" }} className="m-0 text-base font-black">
            {config.title}
          </h3>
          <p style={{ color: "var(--admin-text-secondary)" }} className="m-0 mt-0.5 text-xs font-medium">
            {config.description} Every design supports light and dark mode.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {config.styles.map((style) => {
          const active = style === current;
          const busy = savingStyle === style;
          return (
            <button
              key={style}
              type="button"
              onClick={() => choose(style)}
              disabled={Boolean(savingStyle)}
              aria-pressed={active}
              style={{ border: `2px solid ${active ? "var(--admin-primary, #6366f1)" : "var(--admin-border)"}`, borderRadius: 18 }}
              className="cursor-pointer space-y-3 p-3 text-left transition hover:shadow-md disabled:cursor-wait"
            >
              <HeroPreview render={config.render} style={style} />
              <div className="flex items-center justify-between gap-3 px-1">
                <div className="min-w-0">
                  <p style={{ color: "var(--admin-text)" }} className="m-0 text-sm font-extrabold">
                    {config.meta[style].label}
                  </p>
                  <p style={{ color: "var(--admin-text-secondary)" }} className="m-0 mt-0.5 text-[11.5px] font-medium">
                    {config.meta[style].blurb}
                  </p>
                </div>
                {busy ? (
                  <Loader2 size={18} className="shrink-0 animate-spin text-indigo-500" />
                ) : active ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white">
                    <CheckCircle2 size={12} /> Live
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-slate-400/40 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Use this
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminHeroStyleCard() {
  const fetchSections = useSectionStore((s) => s.fetchSections);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchSections(true).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchSections]);

  if (loading) {
    return (
      <div style={{ color: "var(--admin-text-secondary)" }} className="flex items-center gap-2 py-8 text-xs font-semibold">
        <Loader2 size={15} className="animate-spin" /> Loading…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {PICKERS.map((config) => (
        <HeroPicker key={config.key} config={config} />
      ))}
    </div>
  );
}
