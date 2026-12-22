"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  onlyReleased,
  toLandingMovies,
  type LandingInitialData,
  type LandingMovie,
} from "./landingMovies";

export type { LandingMovie };

const fetchMovies = async (path: string) => {
  const data = await apiFetch(path, {
    method: "GET",
    notifyOnError: false,
    publicRequest: true,
  });
  return toLandingMovies(data);
};

/**
 * Loads the movie data every landing version works with:
 * released titles (`/movies/latest`) and upcoming titles (`/movies/upcoming`).
 */
export function useLandingMovies({
  latestLimit = 10,
  initial,
}: { latestLimit?: number; initial?: LandingInitialData } = {}) {
  // With server-loaded data the first render already has the movies, and the browser fetch is skipped.
  const [nowShowing, setNowShowing] = useState<LandingMovie[]>(initial?.nowShowing ?? []);
  const [upcoming, setUpcoming] = useState<LandingMovie[]>(initial?.upcoming ?? []);
  const [nowShowingLoading, setNowShowingLoading] = useState(!initial);
  const [upcomingLoading, setUpcomingLoading] = useState(!initial);

  useEffect(() => {
    if (initial) return;
    let active = true;

    fetchMovies(`/movies/latest?limit=${latestLimit}`)
      .then((movies) => {
        if (active) setNowShowing(onlyReleased(movies));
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the server data is only a starting value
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
