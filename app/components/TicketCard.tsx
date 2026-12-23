"use client";

import { Movie } from "@/types/Movie";
import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";

interface TicketCardProps {
  movie: Movie;
  /** Set on the first card so Next can preload the LCP image. */
  priority?: boolean;
}

const isFutureDate = (value: string) => new Date(value).getTime() > Date.now();

const formatRuntime = (minutes?: number) => {
  if (!minutes || minutes <= 0) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m}m`;
};

const formatRelease = (value?: string) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export default function TicketCard({ movie, priority = false }: TicketCardProps) {
  const isUpcoming = movie.releaseDate ? isFutureDate(movie.releaseDate) : false;
  const runtime = formatRuntime(movie.runtimeMinutes);
  const meta = [movie.language, runtime].filter(Boolean).join(" · ");
  const genres = (movie.genre ?? []).slice(0, 2).join(" / ");
  const release = isUpcoming ? formatRelease(movie.releaseDate) : null;

  return (
    <Link href={`/movies/${movie._id}`} className="group block min-w-0 active:scale-[0.98] transition-transform">
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.07)] transition-all duration-300 ease-out sm:hover:-translate-y-1 sm:hover:shadow-[0_22px_45px_rgba(15,23,42,0.12)] dark:border-zinc-800/80 dark:bg-zinc-900/90">
        <div className="relative aspect-[2/3] overflow-hidden">
          <Image
            src={movie.imageUrl ?? "/dummy.webp"}
            alt={movie.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            priority={priority}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

          <span
            className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] backdrop-blur-md ${
              isUpcoming
                ? "border border-amber-400/50 bg-amber-500/40 text-amber-100"
                : "border border-white/30 bg-black/30 text-white"
            }`}
          >
            {isUpcoming ? "Upcoming" : "Now"}
          </span>

          {movie.rating ? (
            <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-md">
              <Star size={11} className="fill-amber-400 text-amber-400" />
              {movie.rating}
            </span>
          ) : null}
        </div>

        <div className="space-y-0.5 px-2.5 pb-3 pt-2.5">
          <h3 className="line-clamp-1 text-sm font-bold leading-snug text-slate-900 dark:text-zinc-100">{movie.name}</h3>
          {genres ? <p className="line-clamp-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400">{genres}</p> : null}
          {meta ? <p className="line-clamp-1 text-[11px] text-slate-400 dark:text-zinc-500">{meta}</p> : null}
          {release ? <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">Releases {release}</p> : null}
        </div>
      </div>
    </Link>
  );
}
