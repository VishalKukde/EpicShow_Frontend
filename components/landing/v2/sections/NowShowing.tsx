"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Star, Ticket } from "lucide-react";
import { formatRuntime, type LandingMovie } from "../../shared/useLandingMovies";
import SectionHeading from "./SectionHeading";
import styles from "../landingV2.module.css";

type NowShowingProps = {
  movies: LandingMovie[];
  loading: boolean;
};

export default function NowShowing({ movies, loading }: NowShowingProps) {
  if (!loading && movies.length === 0) return null;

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
        action={{ label: "View all movies", href: "/movies" }}
      />

      <div
        className={`${styles.noScrollbar} -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto overflow-y-hidden px-5 pb-4 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-6 lg:overflow-visible lg:px-0`}
      >
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="aspect-2/3 w-[62vw] max-w-60 shrink-0 animate-pulse snap-start rounded-[22px] sm:w-60 lg:w-auto lg:max-w-none"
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
                className="w-[62vw] max-w-60 shrink-0 snap-start sm:w-60 lg:w-auto lg:max-w-none"
              >
                <MovieTile movie={movie} rank={i + 1} />
              </motion.div>
            ))}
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
        sizes="(max-width: 640px) 62vw, (max-width: 1024px) 240px, 20vw"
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
