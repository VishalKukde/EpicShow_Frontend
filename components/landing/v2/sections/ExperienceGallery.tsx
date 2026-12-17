"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { hasMatchStarted } from "@/app/sports/data";
import { getTeamVisual } from "@/app/sports/components/teamTheme";
import { useSectionBooking } from "@/components/section/SectionBookingGate";
import type { LandingMovie } from "../../shared/useLandingMovies";
import SectionHeading from "./SectionHeading";
import styles from "../landingV2.module.css";

type SportMatch = { teamA?: string; teamB?: string; league?: string; date?: string; time?: string; city?: string };
type LiveShow = { title?: string; city?: string; startDateTime?: string };

/** Only what is still to come: a landing page should never advertise a past date. */
type Upcoming<T> = { count: number; next: T | null };

type Previews = {
  loaded: boolean;
  sports: Upcoming<SportMatch>;
  gaming: Upcoming<LiveShow>;
  events: Upcoming<LiveShow>;
};

const NONE = { count: 0, next: null };
const EMPTY_PREVIEWS: Previews = { loaded: false, sports: NONE, gaming: NONE, events: NONE };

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

const upcomingShows = (shows: LiveShow[]): Upcoming<LiveShow> => {
  const startOf = (show: LiveShow) => new Date(show.startDateTime ?? "").getTime();
  const ahead = shows.filter((show) => startOf(show) > Date.now()).sort((a, b) => startOf(a) - startOf(b));
  return { count: ahead.length, next: ahead[0] ?? null };
};

const upcomingMatches = (matches: SportMatch[]): Upcoming<SportMatch> => {
  const ahead = matches
    .filter((match) => match.date && !hasMatchStarted(match.date, match.time))
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  return { count: ahead.length, next: ahead[0] ?? null };
};

function useExperiencePreviews() {
  const [previews, setPreviews] = useState<Previews>(EMPTY_PREVIEWS);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchList<SportMatch>("/sports"),
      fetchList<LiveShow>("/gaming"),
      fetchList<LiveShow>("/events"),
    ]).then(([sports, gaming, events]) => {
      if (!active) return;
      setPreviews({
        loaded: true,
        sports: upcomingMatches(sports),
        gaming: upcomingShows(gaming),
        events: upcomingShows(events),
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

type Highlight = { label: string; title: string; detail?: string; teams?: [string, string] };

type CategoryTileProps = {
  index: number;
  title: string;
  href: string;
  image: string;
  imagePosition?: string;
  badge?: string | null;
  /** null while loading */
  highlight: Highlight | null;
};

/** Photo tile: category name, plus the next thing you can actually book there. */
function CategoryTile({ index, title, href, image, imagePosition = "center", badge, highlight }: CategoryTileProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, delay: index * 0.07, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <Link href={href} className={styles.expTile}>
        <Image
          src={image}
          alt=""
          fill
          sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 25vw"
          className={styles.expImage}
          style={{ objectPosition: imagePosition }}
        />
        <span className={styles.expShade} aria-hidden="true" />

        <span className="relative flex items-start justify-between gap-3">
          {badge ? <span className={styles.expBadge}>{badge}</span> : <span />}
          <span className={styles.expArrow} aria-hidden="true">
            <ArrowUpRight size={18} />
          </span>
        </span>

        <span className="relative mt-auto block">
          <span className={`${styles.display} block text-[1.75rem] font-bold leading-none`}>{title}</span>

          <span className={styles.expInfo}>
            {highlight ? (
              <>
                <span className="block truncate text-xs font-medium text-white/65">{highlight.label}</span>
                {highlight.teams ? (
                  <span className="flex items-center gap-2 text-xs font-bold">
                    {highlight.teams.map((team, i) => {
                      const visual = getTeamVisual(team);
                      return (
                        <span key={team} className="contents">
                          {i === 1 && <span className="font-medium text-white/65">vs</span>}
                          <span
                            className="rounded-md px-2 py-1 leading-none"
                            style={{ background: visual.backgroundColor, color: visual.color }}
                          >
                            <span aria-hidden="true">{visual.shortName}</span>
                            <span className="sr-only">{team}</span>
                          </span>
                        </span>
                      );
                    })}
                  </span>
                ) : (
                  <span className="block truncate text-[15px] font-bold">{highlight.title}</span>
                )}
                {highlight.detail && (
                  <span className="block truncate text-[13px] text-white/75">{highlight.detail}</span>
                )}
              </>
            ) : (
              <>
                <span className={`${styles.bbBone} h-3 w-20`} />
                <span className={`${styles.bbBone} h-4 w-36`} />
                <span className={`${styles.bbBone} h-3 w-28`} />
              </>
            )}
          </span>
        </span>
      </Link>
    </motion.div>
  );
}

const showHighlight = (show: LiveShow | null, emptyTitle: string): Highlight =>
  show
    ? {
        label: "Next event",
        title: show.title ?? "Live event",
        detail: joinParts(shortDate(show.startDateTime), show.city),
      }
    : { label: "Coming up", title: emptyTitle, detail: "New dates are on the way" };

const upcomingBadge = (count: number) => (count > 0 ? `${count} upcoming` : null);

type ExperienceGalleryProps = {
  movies: LandingMovie[];
  upcomingCount: number;
};

export default function ExperienceGallery({ movies, upcomingCount }: ExperienceGalleryProps) {
  const { loaded, sports, gaming, events } = useExperiencePreviews();
  const latest = movies[0];
  const match = sports.next;
  const sportsLive = useSectionBooking("sports").live;

  const matchHighlight: Highlight = match
    ? {
        label: joinParts("Next match", match.league),
        title: `${match.teamA} vs ${match.teamB}`,
        teams: match.teamA && match.teamB ? [match.teamA, match.teamB] : undefined,
        detail: joinParts(shortDate(match.date), match.time, match.city),
      }
    : { label: "Coming up", title: "Live matches", detail: "New fixtures are on the way" };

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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        <CategoryTile
          index={0}
          title="Movies"
          href="/movies"
          image="/assets/category/tiles/movie.webp"
          badge={upcomingCount > 0 ? `${upcomingCount} coming soon` : null}
          highlight={
            latest
              ? {
                  label: "Now showing",
                  title: latest.title,
                  detail: latest.genre?.slice(0, 2).join(" · ") || "In cinemas now",
                }
              : { label: "Now showing", title: "In cinemas now", detail: "Pick a title and choose your seat" }
          }
        />
        <CategoryTile
          index={1}
          title="Sports"
          href="/sports"
          image="/assets/category/tiles/sport.webp"
          badge={sportsLive ? upcomingBadge(sports.count) : "Coming soon"}
          highlight={
            sportsLive
              ? loaded
                ? matchHighlight
                : null
              : { label: "IPL 2027", title: "Fixtures go live soon", detail: "Tap to get notified" }
          }
        />
        <CategoryTile
          index={2}
          title="Gaming"
          href="/gaming"
          image="/assets/category/tiles/gaming.webp"
          badge={upcomingBadge(gaming.count)}
          highlight={loaded ? showHighlight(gaming.next, "Esports and LAN events") : null}
        />
        <CategoryTile
          index={3}
          title="Events"
          href="/events"
          image="/assets/category/tiles/concert.webp"
          imagePosition="62% center"
          badge={upcomingBadge(events.count)}
          highlight={loaded ? showHighlight(events.next, "Concerts and live shows") : null}
        />
      </div>
    </section>
  );
}
