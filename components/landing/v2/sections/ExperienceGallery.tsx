"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, CalendarDays, Film, Gamepad2, MapPin, TrainFront, Trophy, type LucideIcon } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { LandingMovie } from "../../shared/useLandingMovies";
import SectionHeading from "./SectionHeading";
import styles from "../landingV2.module.css";

type SportMatch = { teamA?: string; teamB?: string; league?: string; date?: string; time?: string; venue?: string; city?: string };
type GamingShow = { title?: string; city?: string; venue?: string; startDateTime?: string };
type TrainRoute = { trainName?: string; fromStation?: string; toStation?: string; departureTime?: string; arrivalTime?: string; duration?: string; isActive?: boolean };

type Previews = {
  sportsCount: number;
  match: SportMatch | null;
  matchUpcoming: boolean;
  gamingCount: number;
  show: GamingShow | null;
  showUpcoming: boolean;
  trainCount: number;
  route: TrainRoute | null;
};

const EMPTY_PREVIEWS: Previews = {
  sportsCount: 0,
  match: null,
  matchUpcoming: false,
  gamingCount: 0,
  show: null,
  showUpcoming: false,
  trainCount: 0,
  route: null,
};

const toList = <T,>(data: unknown): T[] => {
  if (Array.isArray(data)) return data as T[];
  const obj = data as Record<string, unknown> | null;
  const inner = obj?.data ?? obj?.trains ?? obj?.items;
  return Array.isArray(inner) ? (inner as T[]) : [];
};

const fetchList = <T,>(path: string) =>
  apiFetch(path, { method: "GET", notifyOnError: false, publicRequest: true })
    .then((d) => toList<T>(d))
    .catch(() => [] as T[]);

// Nearest upcoming item, otherwise the most recent one.
const pickFeatured = <T,>(items: T[], getDate: (item: T) => string | undefined) => {
  const now = Date.now();
  const dated = items
    .map((item) => ({ item, t: new Date(getDate(item) ?? "").getTime() }))
    .filter((x) => !Number.isNaN(x.t));
  const upcoming = dated.filter((x) => x.t >= now).sort((a, b) => a.t - b.t);
  if (upcoming.length) return { item: upcoming[0].item, upcoming: true };
  const past = dated.sort((a, b) => b.t - a.t);
  if (past.length) return { item: past[0].item, upcoming: false };
  return { item: items[0] ?? null, upcoming: false };
};

/** Real sports / gaming / train data for the tile previews. */
function useExperiencePreviews() {
  const [previews, setPreviews] = useState<Previews>(EMPTY_PREVIEWS);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchList<SportMatch>("/sports"),
      fetchList<GamingShow>("/gaming"),
      fetchList<TrainRoute>("/trains"),
    ]).then(([sports, gaming, trains]) => {
      if (!active) return;
      const match = pickFeatured(sports, (m) => m.date);
      const show = pickFeatured(gaming, (g) => g.startDateTime);
      const activeTrains = trains.filter((t) => t.isActive !== false);
      setPreviews({
        sportsCount: sports.length,
        match: match.item,
        matchUpcoming: match.upcoming,
        gamingCount: gaming.length,
        show: show.item,
        showUpcoming: show.upcoming,
        trainCount: activeTrains.length,
        route: activeTrains[0] ?? null,
      });
    });
    return () => {
      active = false;
    };
  }, []);

  return previews;
}

const monogram = (name?: string) =>
  (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 3)
    .toUpperCase() || "—";

const shortDate = (value?: string) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

const countLabel = (n: number, one: string, many: string, fallback: string) =>
  n > 0 ? `${n} ${n === 1 ? one : many}` : fallback;

type TileProps = {
  index: number;
  label: string;
  tagline: string;
  badge: string;
  href: string;
  accent: string;
  Icon: LucideIcon;
  pattern: string;
  className: string;
  titleSize: string;
  /** Small bento tiles hide the tagline on large screens to leave room for the preview. */
  compact?: boolean;
  children?: ReactNode;
};

function Tile({ index, label, tagline, badge, href, accent, Icon, pattern, className, titleSize, compact, children }: TileProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay: index * 0.08, ease: [0.2, 0.8, 0.2, 1] }}
      className={className}
    >
      <Link
        href={href}
        className={`${styles.expTile} ${styles.expSurface} group`}
        style={{ ["--exp-accent" as string]: accent }}
        aria-label={`Explore ${label}`}
      >
        <span className={`${styles.expPattern} ${pattern}`} />
        <Icon className={styles.expWatermark} strokeWidth={0.8} />

        {/* Live preview built from real data */}
        {children}

        <span className="absolute inset-x-5 top-4 z-10 flex items-start justify-between gap-3">
          <span className="inline-flex min-w-0 items-center gap-2 rounded-full border border-white/12 bg-white/6 px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-white/85 backdrop-blur-md">
            <span className={`${styles.expLiveDot} shrink-0`} />
            <span className="truncate whitespace-nowrap">{badge}</span>
          </span>
          <span className={styles.expArrow}>
            <ArrowUpRight size={18} />
          </span>
        </span>

        <span className="absolute inset-x-5 bottom-4 z-10">
          <span className="flex items-center gap-3 text-[11px] font-bold tracking-[0.24em] text-white/55">
            {String(index + 1).padStart(2, "0")}
            <span className={styles.expLine} />
            <Icon size={14} color={accent} />
          </span>
          <span className={`${styles.display} ${titleSize} mt-2.5 block font-extrabold leading-none text-white`}>{label}</span>
          <span className={`${styles.serif} mt-1.5 block text-base text-white/70 sm:text-lg ${compact ? "lg:hidden" : ""}`}>{tagline}</span>
        </span>
      </Link>
    </motion.div>
  );
}

type ExperienceGalleryProps = {
  movies: LandingMovie[];
  upcomingCount: number;
};

export default function ExperienceGallery({ movies, upcomingCount }: ExperienceGalleryProps) {
  const p = useExperiencePreviews();
  const posters = movies.filter((m) => m.imageUrl).slice(0, 3);

  return (
    <section>
      <SectionHeading
        eyebrow="One pass, every experience"
        title={
          <>
            Beyond the <span className={`${styles.serif} ${styles.gradientText}`}>big screen</span>
          </>
        }
        subtitle="Stadium passes, esports arenas and express rail — booked in the same few taps."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:h-112 lg:grid-cols-12 lg:grid-rows-2 lg:gap-4">
        {/* Movies — fan of real posters */}
        <Tile
          index={0}
          label="Movies"
          tagline="Cinema & blockbusters"
          badge={
            movies.length
              ? `${movies.length} now showing${upcomingCount ? ` · ${upcomingCount} soon` : ""}`
              : "Now showing & upcoming"
          }
          href="/movies"
          accent="#818cf8"
          Icon={Film}
          pattern={styles.patternFilm}
          className="h-76 sm:col-span-2 lg:col-span-6 lg:row-span-2 lg:h-auto"
          titleSize="text-3xl lg:text-4xl"
        >
          {posters.length > 0 && (
            <span className={styles.posterFan} aria-hidden="true">
              {posters.map((m, i) => (
                <span
                  key={m.id}
                  className={styles.posterFanCard}
                  data-pos={posters.length === 1 ? 0 : i - 1}
                >
                  <Image src={m.imageUrl as string} alt="" fill sizes="220px" className="object-cover" />
                </span>
              ))}
            </span>
          )}
        </Tile>

        {/* Sports — featured match */}
        <Tile
          index={1}
          label="Sports"
          tagline="Arenas & live matches"
          badge={countLabel(p.sportsCount, "match", "matches", "Stadium live passes")}
          href="/sports"
          accent="#10b981"
          Icon={Trophy}
          pattern={styles.patternPitch}
          className="h-80 sm:col-span-2 sm:h-56 lg:col-span-6 lg:h-auto"
          titleSize="text-2xl"
        >
          {p.match && (
            <span className="absolute inset-x-5 top-15 sm:inset-x-auto sm:right-5 sm:top-[58%] sm:-translate-y-1/2">
              <span className={`${styles.expPreview} flex w-full flex-col gap-2.5 p-3.5 sm:w-64`}>
                <span className="truncate text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">
                  {p.matchUpcoming ? "Next match" : "Featured match"}
                  {p.match.league ? ` · ${p.match.league}` : ""}
                </span>
                <span className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 flex-col items-center gap-1.5">
                    <span className={styles.crest}>{monogram(p.match.teamA)}</span>
                    <span className="w-24 truncate text-center text-[11px] text-white/70">{p.match.teamA}</span>
                  </span>
                  <span className={`${styles.serif} text-2xl text-white/80`}>vs</span>
                  <span className="flex min-w-0 flex-col items-center gap-1.5">
                    <span className={styles.crest}>{monogram(p.match.teamB)}</span>
                    <span className="w-24 truncate text-center text-[11px] text-white/70">{p.match.teamB}</span>
                  </span>
                </span>
                <span className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-[11px] text-white/60">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <CalendarDays size={12} /> {shortDate(p.match.date)} {p.match.time}
                  </span>
                  <span className="inline-flex min-w-0 items-center gap-1">
                    <MapPin size={12} className="shrink-0" />
                    <span className="truncate">{p.match.city}</span>
                  </span>
                </span>
              </span>
            </span>
          )}
        </Tile>

        {/* Train — live route */}
        <Tile
          index={2}
          label="Train"
          tagline="Express railways"
          badge={countLabel(p.trainCount, "route", "routes", "Instant booking")}
          href="/trains"
          accent="#06b6d4"
          Icon={TrainFront}
          pattern={styles.patternRails}
          className="h-64 lg:col-span-3 lg:h-auto"
          titleSize="text-xl"
          compact
        >
          {p.route && (
            <span className="absolute inset-x-5 top-15">
              <span className="flex items-end justify-between gap-3 text-white">
                <span className="min-w-0">
                  <span className={`${styles.display} block text-xl font-bold`}>{p.route.departureTime}</span>
                  <span className="block truncate text-[11px] text-white/60">{p.route.fromStation}</span>
                </span>
                <span className="min-w-0 text-right">
                  <span className={`${styles.display} block text-xl font-bold`}>{p.route.arrivalTime}</span>
                  <span className="block truncate text-[11px] text-white/60">{p.route.toStation}</span>
                </span>
              </span>
              <span className={styles.routeLine}>
                <span className={styles.routeTrain}>
                  <TrainFront size={12} />
                </span>
              </span>
              <span className="mt-2 block truncate text-center text-[10.5px] font-semibold uppercase tracking-[0.16em] text-cyan-300/90">
                {p.route.trainName}
                {p.route.duration ? ` · ${p.route.duration}` : ""}
              </span>
            </span>
          )}
        </Tile>

        {/* Gaming — featured event */}
        <Tile
          index={3}
          label="Gaming"
          tagline="Esports & tournaments"
          badge={countLabel(p.gamingCount, "event", "events", "Upcoming esports")}
          href="/gaming"
          accent="#f59e0b"
          Icon={Gamepad2}
          pattern={styles.patternPixels}
          className="h-64 lg:col-span-3 lg:h-auto"
          titleSize="text-xl"
          compact
        >
          {p.show && (
            <span className="absolute inset-x-5 top-15">
              <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">
                {p.showUpcoming ? "Next event" : "Featured event"}
              </span>
              <span className={`${styles.display} mt-1 line-clamp-2 block text-lg font-bold leading-tight text-white`}>
                {p.show.title}
              </span>
              <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/60">
                {shortDate(p.show.startDateTime) && (
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={12} /> {shortDate(p.show.startDateTime)}
                  </span>
                )}
                {p.show.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} /> {p.show.city}
                  </span>
                )}
              </span>
            </span>
          )}
        </Tile>
      </div>
    </section>
  );
}
