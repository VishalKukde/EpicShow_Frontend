"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { MovieRowItem } from "@/app/components/MovieRow";

export type LandingMovie = MovieRowItem & {
  id: string;
  backdropUrl?: string | null;
  language?: string | null;
  runtimeMinutes?: number | null;
};

type ApiMovie = {
  _id?: string;
  name?: string;
  title?: string;
  imageUrl?: string | null;
  backdropUrl?: string | null;
  description?: string | null;
  genre?: string[] | string | null;
  rating?: number | null;
  releaseDate?: string | null;
  language?: string | null;
  runtimeMinutes?: number | null;
};

const toLandingMovie = (movie: ApiMovie): LandingMovie => ({
  id: String(movie._id || movie.name || movie.title || ""),
  title: movie.name || movie.title || "Untitled",
  imageUrl: movie.imageUrl || null,
  backdropUrl: movie.backdropUrl || null,
  description: movie.description || null,
  genre: Array.isArray(movie.genre)
    ? movie.genre.filter(Boolean)
    : movie.genre
      ? [String(movie.genre)]
      : [],
  rating: typeof movie.rating === "number" && movie.rating > 0 ? movie.rating : null,
  releaseDate: movie.releaseDate || null,
  language: movie.language || null,
  runtimeMinutes:
    typeof movie.runtimeMinutes === "number" && movie.runtimeMinutes > 0
      ? movie.runtimeMinutes
      : null,
});

const fetchMovies = async (path: string) => {
  const data = await apiFetch(path, {
    method: "GET",
    notifyOnError: false,
    publicRequest: true,
  });
  const items: ApiMovie[] = Array.isArray(data) ? data : data?.movies ?? [];
  return items.map(toLandingMovie).filter((m) => m.id);
};

/**
 * Loads the movie data every landing version works with:
 * released titles (`/movies/latest`) and upcoming titles (`/movies/upcoming`).
 */
export function useLandingMovies({ latestLimit = 10 }: { latestLimit?: number } = {}) {
  const [nowShowing, setNowShowing] = useState<LandingMovie[]>([]);
  const [upcoming, setUpcoming] = useState<LandingMovie[]>([]);
  const [nowShowingLoading, setNowShowingLoading] = useState(true);
  const [upcomingLoading, setUpcomingLoading] = useState(true);

  useEffect(() => {
    let active = true;

    fetchMovies(`/movies/latest?limit=${latestLimit}`)
      .then((movies) => {
        const now = Date.now();
        const released = movies.filter(
          (m) => !m.releaseDate || new Date(m.releaseDate).getTime() <= now
        );
        if (active) setNowShowing(released);
      })
      .catch(() => {
        if (active) setNowShowing([]);
      })
      .finally(() => {
        if (active) setNowShowingLoading(false);
      });

    fetchMovies("/movies/upcoming")
      .then((movies) => {
        if (active) setUpcoming(movies);
      })
      .catch(() => {
        if (active) setUpcoming([]);
      })
      .finally(() => {
        if (active) setUpcomingLoading(false);
      });

    return () => {
      active = false;
    };
  }, [latestLimit]);

  return { nowShowing, upcoming, nowShowingLoading, upcomingLoading };
}

export const formatRuntime = (minutes?: number | null) => {
  if (!minutes) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m.toString().padStart(2, "0")}m` : `${m}m`;
};

export const daysUntil = (date?: string | null) => {
  if (!date) return null;
  const diff = new Date(date).getTime() - Date.now();
  if (Number.isNaN(diff)) return null;
  return Math.max(0, Math.ceil(diff / 86_400_000));
};
