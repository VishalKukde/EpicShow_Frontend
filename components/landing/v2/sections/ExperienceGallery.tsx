"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { CalendarDays, ArrowRight, Film, Gamepad2, Trophy, type LucideIcon } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { LandingMovie } from "../../shared/useLandingMovies";
import SectionHeading from "./SectionHeading";
import styles from "../landingV2.module.css";

type SportMatch = { teamA?: string; teamB?: string; league?: string; date?: string; time?: string; venue?: string; city?: string };
type GamingShow = { title?: string; city?: string; venue?: string; startDateTime?: string };

type Previews = {
  loaded: boolean;
  sportsCount: number;
  match: SportMatch | null;
  matchUpcoming: boolean;
  gamingCount: number;
  show: GamingShow | null;
  showUpcoming: boolean;
  eventCount: number;
  event: GamingShow | null;
  eventUpcoming: boolean;
};

const EMPTY_PREVIEWS: Previews = {
  loaded: false,
  sportsCount: 0,
  match: null,
  matchUpcoming: false,
  gamingCount: 0,
  show: null,
  showUpcoming: false,
  eventCount: 0,
  event: null,
  eventUpcoming: false,
};

const toList = <T,>(data: unknown): T[] => {
  if (Array.isArray(data)) return data as T[];
  const obj = data as Record<string, unknown> | null;
  const inner = obj?.data ?? obj?.items;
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

/** Real sports / gaming data for the tile previews. */
function useExperiencePreviews() {
  const [previews, setPreviews] = useState<Previews>(EMPTY_PREVIEWS);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchList<SportMatch>("/sports"),
      fetchList<GamingShow>("/gaming"),
      fetchList<GamingShow>("/events"),
    ]).then(([sports, gaming, events]) => {
      if (!active) return;
      const match = pickFeatured(sports, (m) => m.date);
      const show = pickFeatured(gaming, (g) => g.startDateTime);
      const event = pickFeatured(events, (e) => e.startDateTime);
      setPreviews({
        loaded: true,
        sportsCount: sports.length,
        match: match.item,
        matchUpcoming: match.upcoming,
        gamingCount: gaming.length,
        show: show.item,
        showUpcoming: show.upcoming,
        eventCount: events.length,
        event: event.item,
        eventUpcoming: event.upcoming,
      });
    });
    return () => {
      active = false;
    };
  }, []);

  return previews;
}

const shortDate = (value?: string) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

const joinParts = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ");

const countLabel = (n: number, one: string, many: string, fallback: string) =>
  n > 0 ? `${n} ${n === 1 ? one : many}` : fallback;

type CardProps = {
  index: number;
  title: string;
  summary: string;
  href: string;
  action: string;
  accent: string;
  Icon: LucideIcon;
  children: ReactNode;
};

/** Every category reads the same way: name, one highlight, one button. */
function CategoryCard({ index, title, summary, href, action, accent, Icon, children }: CardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, delay: index * 0.07, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <Link href={href} className={styles.categoryCard} style={{ ["--category-accent" as string]: accent }}>
        <span className="flex items-center gap-3">
          <span className={styles.categoryIcon}>
            <Icon size={22} />
          </span>
          <span className="min-w-0">
            <span className={`${styles.display} block text-xl font-bold`}>{title}</span>
            <span className="block text-sm" style={{ color: "var(--lx-muted)" }}>
              {summary}
            </span>
          </span>
        </span>

        <span className="flex min-h-32 flex-1 flex-col justify-center gap-1.5">{children}</span>

        <span className={styles.categoryAction}>
          {action}
          <ArrowRight size={16} />
        </span>
      </Link>
    </motion.div>
  );
}

function Highlight({ label, title, detail }: { label: string; title: string; detail: string }) {
  return (
    <>
      <span className="text-xs font-semibold" style={{ color: "var(--lx-muted)" }}>
        {label}
      </span>
      <span className="line-clamp-2 text-lg font-bold leading-snug">{title}</span>
      {detail && (
        <span className="text-sm" style={{ color: "var(--lx-muted)" }}>
          {detail}
        </span>
      )}
    </>
  );
}

type ExperienceGalleryProps = {
  movies: LandingMovie[];
  upcomingCount: number;
};

export default function ExperienceGallery({ movies, upcomingCount }: ExperienceGalleryProps) {
  const p = useExperiencePreviews();
  const posters = movies.filter((m) => m.imageUrl).slice(0, 3);
  const emptyText = p.loaded ? "Nothing scheduled yet." : "Loading…";
  const empty = (
    <span className="text-sm" style={{ color: "var(--lx-muted)" }}>
      {emptyText}
    </span>
  );

  return (
    <section>
      <SectionHeading
        eyebrow="One pass, every experience"
        title={
          <>
            Beyond the <span className={`${styles.serif} ${styles.gradientText}`}>big screen</span>
          </>
        }
        subtitle="Movies, live matches, gaming and live events. Choose one to start booking."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <CategoryCard
          index={0}
          title="Movies"
          summary={movies.length ? joinParts(`${movies.length} now showing`, upcomingCount ? `${upcomingCount} soon` : null) : "Now showing"}
          href="/movies"
          action="Browse movies"
          accent="#818cf8"
          Icon={Film}
        >
          <span className="flex justify-center gap-2.5">
            {posters.map((movie) => (
              <span key={movie.id} className="relative block aspect-2/3 w-[30%] max-w-22 overflow-hidden rounded-xl">
                <Image src={movie.imageUrl as string} alt={movie.title} fill sizes="90px" className="object-cover" />
              </span>
            ))}
          </span>
        </CategoryCard>

        <CategoryCard
          index={1}
          title="Sports"
          summary={countLabel(p.sportsCount, "match", "matches", "Live matches")}
          href="/sports"
          action="View matches"
          accent="#10b981"
          Icon={Trophy}
        >
          {p.match ? (
            <Highlight
              label={joinParts(p.matchUpcoming ? "Next match" : "Featured match", p.match.league)}
              title={`${p.match.teamA} vs ${p.match.teamB}`}
              detail={joinParts(shortDate(p.match.date), p.match.time, p.match.city)}
            />
          ) : (
            empty
          )}
        </CategoryCard>

        <CategoryCard
          index={2}
          title="Gaming"
          summary={countLabel(p.gamingCount, "event", "events", "Esports events")}
          href="/gaming"
          action="See events"
          accent="#f59e0b"
          Icon={Gamepad2}
        >
          {p.show ? (
            <Highlight
              label={p.showUpcoming ? "Next event" : "Featured event"}
              title={p.show.title ?? "Gaming event"}
              detail={joinParts(shortDate(p.show.startDateTime), p.show.city)}
            />
          ) : (
            empty
          )}
        </CategoryCard>

        <CategoryCard
          index={3}
          title="Events"
          summary={countLabel(p.eventCount, "event", "events", "Concerts and more")}
          href="/events"
          action="Explore events"
          accent="#ec4899"
          Icon={CalendarDays}
        >
          {p.event ? (
            <Highlight
              label={p.eventUpcoming ? "Next event" : "Featured event"}
              title={p.event.title ?? "Live event"}
              detail={joinParts(shortDate(p.event.startDateTime), p.event.city)}
            />
          ) : (
            empty
          )}
        </CategoryCard>
      </div>
    </section>
  );
}
