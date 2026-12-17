"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight, Star, Ticket } from "lucide-react";
import { formatRuntime, type LandingMovie } from "../../shared/useLandingMovies";
import SectionHeading from "./SectionHeading";
import styles from "../landingV2.module.css";

type NowShowingProps = {
  movies: LandingMovie[];
  loading: boolean;
};

export default function NowShowing({ movies, loading }: NowShowingProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  // Grey out an arrow once the list can't scroll further that way.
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

  const scrollByPage = (direction: 1 | -1) => {
    const el = trackRef.current;
    el?.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section>
      <SectionHeading
        eyebrow="In cinemas now"
        title={
          <>
            Now <span className={`${styles.serif} ${styles.gradientText}`}>showing</span>
          </>
        }
        subtitle="The latest releases on the big screen — pick a title, choose your seat and walk in with an instant e-ticket."
        aside={
          <Link href="/movies" className={`${styles.btnGhost} self-start sm:self-auto`}>
            View all movies
            <ArrowUpRight size={16} />
          </Link>
        }
      />

      {/* Arrows sit on the two ends of the row and show on hover. */}
      <div className={`${styles.rowWrap} relative`}>
        <button
          type="button"
          aria-label="Scroll left"
          disabled={edges.start}
          onClick={() => scrollByPage(-1)}
          className={`${styles.sideArrow} ${styles.sideArrowPrev}`}
        >
          <ChevronLeft size={36} strokeWidth={2.5} />
        </button>
        <button
          type="button"
          aria-label="Scroll right"
          disabled={edges.end}
          onClick={() => scrollByPage(1)}
          className={`${styles.sideArrow} ${styles.sideArrowNext}`}
        >
          <ChevronRight size={36} strokeWidth={2.5} />
        </button>

      <div
        ref={trackRef}
        onScroll={updateEdges}
        className={`${styles.noScrollbar} -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto overflow-y-hidden px-5 pb-4 pt-2 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:-mx-4 lg:scroll-px-4 lg:gap-6 lg:px-4`}
      >
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="aspect-2/3 w-[62vw] max-w-60 shrink-0 animate-pulse snap-start rounded-[22px] sm:w-60"
                style={{ background: "var(--lx-line)" }}
              />
            ))
          : movies.map((movie, i) => (
              <motion.div
                key={movie.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.6, delay: (i % 5) * 0.08, ease: [0.2, 0.8, 0.2, 1] }}
                className="w-[62vw] max-w-60 shrink-0 snap-start sm:w-60"
              >
                <MovieTile movie={movie} rank={i + 1} />
              </motion.div>
            ))}
      </div>
      </div>
    </section>
  );
}

function MovieTile({ movie, rank }: { movie: LandingMovie; rank: number }) {
  const runtime = formatRuntime(movie.runtimeMinutes);
  const meta = [movie.genre?.[0], runtime].filter(Boolean).join(" · ");

  return (
    <Link href={`/movies/${movie.id}`} className={styles.movieCard} aria-label={`Book ${movie.title}`}>
      <Image
        src={movie.imageUrl || "/dummy.webp"}
        alt={movie.title}
        fill
        sizes="(max-width: 640px) 62vw, 240px"
        className={styles.movieCardImg}
      />
      <div className={styles.cardShade} />

      <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
        {movie.rating ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
            <Star size={12} fill="#f59e0b" color="#f59e0b" />
            {movie.rating.toFixed(1)}
          </span>
        ) : (
          <span />
        )}
        {movie.language && (
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
            {movie.language}
          </span>
        )}
      </div>

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-4">
        <div className="flex items-end gap-3">
          <span className={styles.rank}>{String(rank).padStart(2, "0")}</span>
          <div className="min-w-0 pb-0.5">
            <p className="line-clamp-2 text-[15px] font-bold leading-snug text-white">{movie.title}</p>
            {meta && <p className="mt-0.5 truncate text-[11.5px] text-white/65">{meta}</p>}
          </div>
        </div>
        <span
          className={`${styles.cardCta} inline-flex items-center justify-center gap-2 rounded-full bg-white py-2 text-[12.5px] font-bold text-slate-900`}
        >
          <Ticket size={14} />
          Book now
        </span>
      </div>
    </Link>
  );
}
