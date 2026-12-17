"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { BellRing, ChevronLeft, ChevronRight, Info } from "lucide-react";
import UpcomingMovieModal from "@/app/components/UpcomingMovieModal";
import { daysUntil, type LandingMovie } from "../../shared/useLandingMovies";
import SectionHeading from "./SectionHeading";
import styles from "../landingV2.module.css";

type ComingSoonProps = {
  movies: LandingMovie[];
  loading: boolean;
};

const parseDate = (date?: string | null) => {
  if (!date) return null;
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return {
    day: d.toLocaleDateString("en-IN", { day: "2-digit" }),
    month: d.toLocaleDateString("en-IN", { month: "short" }).toUpperCase(),
    weekday: d.toLocaleDateString("en-IN", { weekday: "long" }),
  };
};

const countdownLabel = (date?: string | null) => {
  const days = daysUntil(date);
  if (days === null) return "Coming soon";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
};

export default function ComingSoon({ movies, loading }: ComingSoonProps) {
  const [selected, setSelected] = useState<LandingMovie | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  // Hide an arrow once the list cannot scroll further that way.
  const updateEdges = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const start = el.scrollLeft <= 4;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setEdges((current) => (current.start === start && current.end === end ? current : { start, end }));
  }, []);

  useEffect(() => {
    updateEdges();
    window.addEventListener("resize", updateEdges);
    return () => window.removeEventListener("resize", updateEdges);
  }, [movies.length, updateEdges]);

  if (!loading && movies.length === 0) return null;

  const scrollBy = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.8, 720), behavior: "smooth" });
  };

  return (
    <section>
      <SectionHeading
        compact
        eyebrow="Premieres on the calendar"
        title={
          <>
            Coming <span className={`${styles.serif} ${styles.gradientText}`}>soon</span>
          </>
        }
        subtitle="Mark the dates — the biggest releases heading to the big screen."
        aside={
          <span className="self-start text-sm font-semibold sm:self-auto" style={{ color: "var(--lx-muted)" }}>
            {loading ? "Loading…" : `${movies.length} ${movies.length === 1 ? "premiere" : "premieres"}`}
          </span>
        }
      />

      {/* Padding on every breakpoint so the first/last card, its outline and the dot glow are never clipped */}
      <div className={`${styles.rowWrap} relative`}>
        <button
          type="button"
          aria-label="Scroll back"
          disabled={edges.start}
          onClick={() => scrollBy(-1)}
          className={`${styles.sideArrow} ${styles.sideArrowPrev} ${styles.sideArrowTimeline}`}
        >
          <ChevronLeft size={36} strokeWidth={2.5} />
        </button>
        <button
          type="button"
          aria-label="Scroll forward"
          disabled={edges.end}
          onClick={() => scrollBy(1)}
          className={`${styles.sideArrow} ${styles.sideArrowNext} ${styles.sideArrowTimeline}`}
        >
          <ChevronRight size={36} strokeWidth={2.5} />
        </button>

      <div
        ref={trackRef}
        onScroll={updateEdges}
        className={`${styles.noScrollbar} -mx-5 snap-x snap-mandatory scroll-px-5 overflow-x-auto overflow-y-hidden px-5 pb-6 pt-2 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:-mx-4 lg:scroll-px-4 lg:px-4`}
      >
        <ol className={`${styles.timeline} relative flex w-max gap-6 sm:gap-8`}>
          {loading
            ? Array.from({ length: 5 }).map((_, i) => (
                <li key={i} className="w-52 shrink-0 sm:w-56">
                  <div className="mb-10 h-10 w-24 animate-pulse rounded-xl" style={{ background: "var(--lx-line)" }} />
                  <div className="aspect-2/3 animate-pulse rounded-[22px]" style={{ background: "var(--lx-line)" }} />
                </li>
              ))
            : movies.map((movie, i) => {
                const date = parseDate(movie.releaseDate);
                const isNext = i === 0;
                return (
                  <motion.li
                    key={movie.id}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.6, delay: Math.min(i, 5) * 0.08, ease: [0.2, 0.8, 0.2, 1] }}
                    className="w-52 shrink-0 snap-start sm:w-56"
                  >
                    {/* Date above the timeline */}
                    <div className="flex h-12 items-end gap-2.5">
                      {date ? (
                        <>
                          <span className={`${styles.display} text-3xl font-extrabold leading-none`} style={{ color: "var(--lx-text)" }}>
                            {date.day}
                          </span>
                          <span className="pb-0.5 leading-tight">
                            <span className="block text-[11px] font-bold tracking-[0.2em] text-[#6366f1] dark:text-[#a5b4fc]">
                              {date.month}
                            </span>
                            <span className="block text-[11px]" style={{ color: "var(--lx-muted)" }}>
                              {date.weekday}
                            </span>
                          </span>
                        </>
                      ) : (
                        <span className="text-sm font-semibold" style={{ color: "var(--lx-muted)" }}>
                          Date TBA
                        </span>
                      )}
                    </div>

                    {/* Timeline node */}
                    <div className="relative my-4 flex h-4 items-center">
                      <span className={`${styles.tlDot} ${isNext ? styles.tlDotNext : ""}`} />
                      {isNext && (
                        <span
                          className="relative z-1 ml-2 rounded-full border border-[#f59e0b]/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#f59e0b]"
                          style={{ background: "var(--lx-bg)" }}
                        >
                          Next premiere
                        </span>
                      )}
                    </div>

                    {/* Poster */}
                    <button
                      type="button"
                      onClick={() => setSelected(movie)}
                      className={`${styles.movieCard} w-full cursor-pointer text-left`}
                      aria-label={`${movie.title} details`}
                    >
                      <Image
                        src={movie.imageUrl || "/dummy.webp"}
                        alt={movie.title}
                        fill
                        sizes="224px"
                        className={styles.movieCardImg}
                      />
                      <span className={styles.cardShade} />
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                        <BellRing size={12} color="#f59e0b" />
                        {countdownLabel(movie.releaseDate)}
                      </span>
                      <span className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-4">
                        <span className="block">
                          <span className="line-clamp-2 text-[15px] font-bold leading-snug text-white">{movie.title}</span>
                          {movie.genre && movie.genre.length > 0 && (
                            <span className="mt-0.5 block truncate text-[11.5px] text-white/65">
                              {movie.genre.slice(0, 2).join(" · ")}
                            </span>
                          )}
                        </span>
                        <span className={`${styles.cardCta} inline-flex items-center justify-center gap-2 rounded-full bg-white py-2 text-[12.5px] font-bold text-slate-900`}>
                          <Info size={14} />
                          View details
                        </span>
                      </span>
                    </button>
                  </motion.li>
                );
              })}
        </ol>
      </div>
      </div>

      <UpcomingMovieModal open={Boolean(selected)} movie={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
