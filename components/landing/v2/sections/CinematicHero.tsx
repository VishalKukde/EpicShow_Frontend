"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Star, Ticket } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";
import { formatRuntime, type LandingMovie } from "../../shared/useLandingMovies";
import styles from "../landingV2.module.css";

const SLIDE_MS = 4500;
const HERO_MOVIES = 7;
const EASE = [0.2, 0.8, 0.2, 1] as const;

type CinematicHeroProps = {
  movies: LandingMovie[];
  loading: boolean;
};

// Position of card `i` relative to the active card, wrapped so the deck loops.
const relativeOffset = (i: number, active: number, total: number) => {
  let d = i - active;
  const half = Math.floor(total / 2);
  if (d > half) d -= total;
  if (d < -half) d += total;
  return d;
};

const cardPose = (offset: number) => {
  const abs = Math.abs(offset);
  const side = Math.sign(offset);
  return {
    x: `${side * [0, 76, 138, 188][abs]}%`,
    scale: [1, 0.82, 0.68, 0.56][abs],
    rotateY: -side * [0, 22, 32, 40][abs],
    opacity: [1, 0.92, 0.7, 0.45][abs],
  };
};

// Side cards fade into the stage (dark veil in dark mode, page-colour veil in light mode — see .cfVeil)
const veilOpacity = (offset: number) => [0, 0.32, 0.52, 0.66][Math.abs(offset)];

export default function CinematicHero({ movies, loading }: CinematicHeroProps) {
  const dark = useThemeStore((s) => s.mode === "dark");
  const featured = movies.slice(0, HERO_MOVIES);
  const total = featured.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const active = featured[index] ?? null;

  const go = (step: number) => {
    if (total < 2) return;
    setIndex((current) => (current + step + total) % total);
  };

  useEffect(() => {
    if (total < 2 || paused) return;
    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % total);
    }, SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [index, paused, total]);

  const runtime = formatRuntime(active?.runtimeMinutes);
  const meta = [
    runtime,
    active?.language,
    active?.genre?.slice(0, 2).join(" / "),
  ].filter(Boolean);

  return (
    <section className={`${styles.hero} ${styles.stage}`}>
      {/* Ambient colour from the active poster — dark mode only (light mode uses a clean brand glow,
          and rendering a hidden image would warn about an unused `sizes`). */}
      <AnimatePresence>
        {dark && active?.imageUrl && (
          <motion.div
            key={`bg-${active.id}`}
            className={styles.heroBackdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: EASE }}
          >
            <Image src={active.imageUrl} alt="" fill priority sizes="100vw" className={styles.heroBackdropImg} />
          </motion.div>
        )}
      </AnimatePresence>
      <div className={styles.stageShade} />
      <div className={styles.beam} />
      <div className={styles.stageFloor} />

      <div className="relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col items-center px-5 pb-[calc(env(safe-area-inset-bottom)+6.5rem)] pt-20 text-center sm:px-8 lg:pb-8 lg:pt-20">
        {/* Headline */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: EASE }}
          className="flex flex-col items-center"
        >
          <span className={`${styles.glass} mb-5 inline-flex items-center gap-2 rounded-full px-4 py-1.5`}>
            <span className="h-1.5 w-1.5 rounded-full bg-[#f59e0b] shadow-[0_0_10px_#f59e0b]" />
            <span className={styles.eyebrow} style={{ letterSpacing: "0.24em" }}>
              Now showing at EpicShow
            </span>
          </span>
          <h1 className={`${styles.display} ${styles.stageTitle}`}>
            Every premiere.{" "}
            <span className={`${styles.serif} ${styles.gradientText} whitespace-nowrap`}>Your perfect seat.</span>
          </h1>
        </motion.div>

        {/* Coverflow */}
        <div
          className={`${styles.coverflow} relative mt-5 w-full flex-1 sm:mt-6`}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center gap-4">
              {[0.56, 0.68, 0.82, 1, 0.82, 0.68, 0.56].map((scale, i) => (
                <div
                  key={i}
                  className={`${styles.cfCard} animate-pulse rounded-[26px]`}
                  style={{ position: "relative", transform: `scale(${scale})`, background: "var(--lx-line)" }}
                />
              ))}
            </div>
          ) : total > 0 ? (
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              drag={total > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={(_, info) => {
                if (info.offset.x < -50) go(1);
                else if (info.offset.x > 50) go(-1);
              }}
            >
              {featured.map((movie, i) => {
                const offset = relativeOffset(i, index, total);
                if (Math.abs(offset) > 3) return null;
                const pose = cardPose(offset);
                const isActive = offset === 0;
                return (
                  <motion.button
                    key={movie.id}
                    type="button"
                    aria-label={isActive ? movie.title : `Show ${movie.title}`}
                    onClick={() => !isActive && setIndex(i)}
                    className={`${styles.cfCard} ${isActive ? styles.cfActive : "cursor-pointer"} absolute`}
                    initial={false}
                    animate={pose}
                    transition={{ duration: 0.8, ease: EASE }}
                    style={{ zIndex: 10 - Math.abs(offset) }}
                  >
                    <span className={`${styles.posterFrame} relative block h-full w-full`}>
                      <Image
                        src={movie.imageUrl || "/dummy.webp"}
                        alt={movie.title}
                        fill
                        priority={isActive}
                        sizes="(max-width: 640px) 60vw, 300px"
                        className="pointer-events-none object-cover"
                        draggable={false}
                      />
                      <span className={styles.posterShine} />
                      <motion.span
                        className={styles.cfVeil}
                        initial={false}
                        animate={{ opacity: veilOpacity(offset) }}
                        transition={{ duration: 0.8, ease: EASE }}
                      />
                      {isActive && movie.rating && (
                        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                          <Star size={12} fill="#f59e0b" color="#f59e0b" />
                          {movie.rating.toFixed(1)}
                        </span>
                      )}
                    </span>
                  </motion.button>
                );
              })}
            </motion.div>
          ) : null}

          {total > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous movie"
                onClick={() => go(-1)}
                className={`${styles.glass} ${styles.cfArrow} left-0 sm:left-2 lg:-left-2`}
              >
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                aria-label="Next movie"
                onClick={() => go(1)}
                className={`${styles.glass} ${styles.cfArrow} right-0 sm:right-2 lg:-right-2`}
              >
                <ChevronRight size={20} />
              </button>
            </>
          )}
        </div>

        {/* Active movie details */}
        <div className="mt-6 flex min-h-34 w-full flex-col items-center sm:mt-8">
          {active ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="flex flex-col items-center"
              >
                <h2 className={`${styles.display} line-clamp-1 max-w-2xl text-2xl font-bold sm:text-3xl`} style={{ color: "var(--lx-text)" }}>
                  {active.title}
                </h2>
                {meta.length > 0 && (
                  <p className="mt-1.5 text-[13px] font-medium sm:text-sm" style={{ color: "var(--lx-muted)" }}>
                    {meta.join("  ·  ")}
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          ) : (
            !loading && (
              <p className="max-w-md text-sm" style={{ color: "var(--lx-muted)" }}>
                From movie seats to stadium passes — book any experience in seconds.
              </p>
            )
          )}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link href={active ? `/movies/${active.id}` : "/movies"} className={styles.btnPrimary}>
              <Ticket size={17} />
              Book tickets
            </Link>
            <Link href="/movies" className={styles.btnGhost}>
              All movies
              <ArrowRight size={16} />
            </Link>
          </div>

          {total > 1 && (
            <div className={`${paused ? styles.railPaused : ""} mt-6 flex items-center gap-2`}>
              {featured.map((movie, i) => (
                <button
                  key={movie.id}
                  type="button"
                  aria-label={`Show ${movie.title}`}
                  onClick={() => setIndex(i)}
                  className={`${styles.railProgress} cursor-pointer transition-all duration-500`}
                  style={{ width: i === index ? 36 : 8, height: 4 }}
                >
                  {i === index && (
                    <span
                      key={`${movie.id}-${index}`}
                      className={`${styles.railProgressFill} block`}
                      style={{ ["--rail-duration" as string]: `${SLIDE_MS}ms` }}
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
