// Plain module (no "use client"): shared by the server page, which pre-loads the movies,
// and by the client hook, which falls back to fetching in the browser.
import type { MovieRowItem } from "@/app/components/MovieRow";
import { fetchPublic } from "@/lib/seo";

export type LandingMovie = MovieRowItem & {
  id: string;
  backdropUrl?: string | null;
  language?: string | null;
  runtimeMinutes?: number | null;
};

export type ApiMovie = {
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

export type LandingInitialData = { nowShowing: LandingMovie[]; upcoming: LandingMovie[] };

export const toLandingMovie = (movie: ApiMovie): LandingMovie => ({
  id: String(movie._id || movie.name || movie.title || ""),
  title: movie.name || movie.title || "Untitled",
  imageUrl: movie.imageUrl || null,
  backdropUrl: movie.backdropUrl || null,
  description: movie.description || null,
  genre: Array.isArray(movie.genre) ? movie.genre.filter(Boolean) : movie.genre ? [String(movie.genre)] : [],
  rating: typeof movie.rating === "number" && movie.rating > 0 ? movie.rating : null,
  releaseDate: movie.releaseDate || null,
  language: movie.language || null,
  runtimeMinutes: typeof movie.runtimeMinutes === "number" && movie.runtimeMinutes > 0 ? movie.runtimeMinutes : null,
});

export const toLandingMovies = (data: unknown): LandingMovie[] => {
  const items: ApiMovie[] = Array.isArray(data) ? data : (data as { movies?: ApiMovie[] } | null)?.movies ?? [];
  return items.map(toLandingMovie).filter((m) => m.id);
};

export const onlyReleased = (movies: LandingMovie[]) => {
  const now = Date.now();
  return movies.filter((m) => !m.releaseDate || new Date(m.releaseDate).getTime() <= now);
};

/** Server-side load, so the first HTML already lists the movies for search engines. */
export async function loadLandingMovies(latestLimit = 12): Promise<LandingInitialData | undefined> {
  const [latest, upcoming] = await Promise.all([
    fetchPublic<unknown>(`/movies/latest?limit=${latestLimit}`, 300),
    fetchPublic<unknown>("/movies/upcoming", 300),
  ]);
  if (!latest && !upcoming) return undefined; // API unreachable: let the browser fetch instead
  return { nowShowing: onlyReleased(toLandingMovies(latest)), upcoming: toLandingMovies(upcoming) };
}
