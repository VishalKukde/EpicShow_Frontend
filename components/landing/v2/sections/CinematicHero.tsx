"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Star, Ticket } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import { formatRuntime, type LandingMovie } from "../../shared/useLandingMovies";
import styles from "../landingV2.module.css";
import { usePosterAccent } from "./usePosterAccent";

const HERO_MOVIES = 12;
const SLIDE_MS = 5000;
const FALLBACK_POSTER = "/dummy.webp";

type CinematicHeroProps = {
  movies: LandingMovie[];
  loading: boolean;
};

function useWishlist() {
  const { user, loading } = useAuth();
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    if (loading || !user) return;
    let active = true;

    apiFetch("/getwishlist", { method: "GET", notifyOnError: false })
      .then((res) => {
        if (active) setIds((res?.data ?? []).map((movie: { _id: string }) => movie._id));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user, loading]);

  const toggle = async (movieId: string) => {
    if (loading) return;
    if (!user) {
      toast.error("Please log in to use wishlist.");
      return;
    }

    const flip = () =>
      setIds((current) =>
        current.includes(movieId) ? current.filter((id) => id !== movieId) : [...current, movieId],
      );

    flip(); // instant UI update
    try {
      await apiFetch("/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movieId }),
      });
    } catch {
      flip(); // roll back
    }
  };

  return { has: (movieId: string) => Boolean(user) && ids.includes(movieId), toggle };
}

// Flags the page while the hero is behind the fixed navbar, so the navbar can use light text.
function useNavbarOverHero() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const hero = ref.current;
    if (!hero) return;
    const root = document.documentElement;
    const observer = new IntersectionObserver(
      ([entry]) => root.toggleAttribute("data-over-hero", entry.isIntersecting),
      { rootMargin: "0px 0px -95% 0px" },
    );
    observer.observe(hero);

    return () => {
      observer.disconnect();
      root.removeAttribute("data-over-hero");
    };
  }, []);

  return ref;
}

// Keyed by movie id at the call site, so the loaded/failed state resets with the movie.
function Artwork({ movie }: { movie: LandingMovie }) {
  const [loaded, setLoaded] = useState(false);
  const [failedCount, setFailedCount] = useState(0);
  // Wide backdrop first, then the poster, then the placeholder.
  const sources = [movie.backdropUrl, movie.imageUrl, FALLBACK_POSTER].filter(Boolean) as string[];
  const src = sources[Math.min(failedCount, sources.length - 1)];
  const wide = src === movie.backdropUrl;

  return (
    <div className={styles.bbMedia}>
      {/* Without a backdrop: a tiny blurred copy of the poster fills the space behind it. */}
      {!wide && <Image src={src} alt="" fill sizes="48px" className={styles.bbWash} />}
      <div className={wide ? styles.bbBackdrop : styles.bbPoster}>
        {!loaded && <span className={styles.heroSkeleton} />}
        <Image
          src={src}
          alt=""
          fill
          priority
          sizes={wide ? "(max-width: 767px) 200vw, 100vw" : "(max-width: 767px) 100vw, 620px"}
          className={`${styles.bbArtImg} ${loaded ? styles.bbArtImgLoaded : ""}`}
          onLoad={() => setLoaded(true)}
          onError={() => setFailedCount((count) => count + 1)}
          draggable={false}
        />
      </div>
      <div className={styles.bbShade} />
    </div>
  );
}

const movieMeta = (movie: LandingMovie) =>
  [formatRuntime(movie.runtimeMinutes), movie.genre?.slice(0, 2).join(", ")].filter(Boolean).join("  |  ");

/** Billboard for the selected movie, with the latest releases listed underneath. */
export default function CinematicHero({ movies, loading }: CinematicHeroProps) {
  const latest = movies.slice(0, HERO_MOVIES);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const wishlist = useWishlist();
  const heroRef = useNavbarOverHero();
  const activeIndex = Math.max(0, latest.findIndex((movie) => movie.id === selectedId));
  const active = latest[activeIndex];
  const nextId = latest.length > 1 ? latest[(activeIndex + 1) % latest.length].id : null;
  const [paused, setPaused] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const accent = usePosterAccent(active?.imageUrl);

  // Auto-advance in a loop. Picking a movie by hand restarts the countdown.
  useEffect(() => {
    if (!nextId || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setSelectedId(nextId), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [active?.id, nextId, paused]);

  // Keep the selected card in view. Scrolls only the row, never the page.
  useEffect(() => {
    const row = rowRef.current;
    const card = row?.firstElementChild as HTMLElement | null;
    if (!row || !card) return;
    const step = (card.offsetHeight * 2) / 3 + 12; // collapsed card width + gap
    row.scrollTo({ left: activeIndex * step, behavior: "smooth" });
  }, [activeIndex]);

  // Hold the slide while the visitor is reading or choosing.
  const pauseProps = {
    onMouseEnter: () => setPaused(true),
    onMouseLeave: () => setPaused(false),
    onFocus: () => setPaused(true),
    onBlur: () => setPaused(false),
  };

  if (loading || !active) {
    return (
      <section ref={heroRef} className={styles.hero} aria-busy={loading}>
        <div className={styles.bbStage}>
          <div className={styles.bbCopy}>
            {loading ? (
              <>
                <span className={`${styles.bbBone} h-6 w-48`} />
                <span className={`${styles.bbBone} h-12 w-full max-w-sm`} />
                <span className={`${styles.bbBone} h-4 w-56`} />
                <span className={`${styles.bbBone} h-12 w-40`} />
              </>
            ) : (
              <Link href="/movies" className={styles.btnPrimary}>
                Browse movies
              </Link>
            )}
          </div>
        </div>
        {loading && (
          <div className={styles.bbRow}>
            {Array.from({ length: HERO_MOVIES }, (_, i) => (
              <span key={i} className={`${styles.bbBone} ${styles.bbCard} ${i === 0 ? styles.bbCardActive : ""}`} />
            ))}
          </div>
        )}
      </section>
    );
  }

  const year = active.releaseDate ? new Date(active.releaseDate).getFullYear() : null;
  const facts = [year, active.language, formatRuntime(active.runtimeMinutes)].filter(Boolean);
  const wishlisted = wishlist.has(active.id);
  // Poster colour: tints the foot of the hero and casts a soft light below it.
  const glow = accent
    ? ({ "--bb-glow": accent.background } as React.CSSProperties)
    : undefined;

  return (
    <>
    <section ref={heroRef} className={styles.hero} style={glow}>
      <Artwork key={active.id} movie={active} />
      <div className={styles.bbTint} style={glow} aria-hidden="true" />

      <div className={styles.bbStage}>
          <div className={styles.bbCopy} {...pauseProps}>
            {active.genre && active.genre.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {active.genre.slice(0, 3).map((genre) => (
                  <span key={genre} className={styles.bbPill}>
                    {genre}
                  </span>
                ))}
              </div>
            )}

            <h1 className={`${styles.display} ${styles.bbTitle}`}>{active.title}</h1>

            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-white/75">
              {active.rating && (
                <span className="inline-flex items-center gap-1 font-bold text-[#fbbf24]">
                  <Star size={14} fill="currentColor" />
                  {active.rating.toFixed(1)}
                </span>
              )}
              {facts.map((fact) => (
                <span key={fact}>{fact}</span>
              ))}
            </p>

            {active.description && (
              <p className="line-clamp-1 max-w-md text-sm leading-relaxed text-white/60">{active.description}</p>
            )}

            <div className="mt-1 flex items-center gap-3">
              <Link
                href={`/movies/${active.id}`}
                className={`${styles.btnPrimary} ${styles.bbCta}`}
                style={
                  accent
                    ? {
                        background: `linear-gradient(135deg, rgba(255, 255, 255, 0.12), transparent 60%) ${accent.background}`,
                        color: accent.text,
                        boxShadow: `0 18px 40px -18px ${accent.background}`,
                      }
                    : undefined
                }
              >
                <Ticket size={17} />
                Book now
              </Link>
              <button
                type="button"
                onClick={() => wishlist.toggle(active.id)}
                aria-pressed={wishlisted}
                aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
                className={styles.bbIconBtn}
              >
                <Heart size={20} className={wishlisted ? "fill-[#fb7185] text-[#fb7185]" : ""} />
              </button>
            </div>
          </div>
      </div>

      <h2 className={styles.bbHeading}>Latest releases</h2>
        <div ref={rowRef} className={`${styles.bbRow} ${styles.noScrollbar}`} {...pauseProps}>
          {latest.map((movie) => {
            const isActive = movie.id === active.id;
            return (
              <div key={movie.id} className={`${styles.bbCard} ${isActive ? styles.bbCardActive : ""}`}>
                <button
                  type="button"
                  onClick={() => setSelectedId(movie.id)}
                  aria-label={`Show ${movie.title}`}
                  aria-pressed={isActive}
                  className="absolute inset-0 cursor-pointer"
                >
                  <Image
                    src={(isActive && movie.backdropUrl) || movie.imageUrl || FALLBACK_POSTER}
                    alt=""
                    fill
                    sizes={isActive ? "440px" : "140px"}
                    className="object-cover object-[center_25%]"
                    draggable={false}
                  />
                </button>

                {isActive && (
                  <div className={styles.bbCardInfo}>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{movie.title}</p>
                      <p className="truncate text-[11px] text-white/70">{movieMeta(movie)}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
    </section>
    <div className={styles.bbSpill} style={glow} aria-hidden="true" />
    </>
  );
}
