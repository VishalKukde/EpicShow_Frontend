import { NextResponse } from "next/server";

const TMDB_BASE = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p/w500";
const BACKDROP_BASE = "https://image.tmdb.org/t/p/w1280";

const getApiBaseUrl = () => {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  // Same rule as lib/api.ts: local development talks to the local backend.
  if (process.env.NODE_ENV !== "production" && (!configured || configured.includes("onrender.com"))) {
    return "http://localhost:5000";
  }
  return configured || "http://localhost:5000";
};

// One call here fans out to about 22 TMDB requests, so only admins may make it.
// The backend checks the token; this returns the status to reject with, or null.
async function rejectNonAdmin(req: Request): Promise<number | null> {
  const authorization = req.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return 401;

  try {
    const res = await fetch(`${getApiBaseUrl()}/profile/me`, {
      headers: { Authorization: authorization },
      cache: "no-store",
    });
    if (res.status === 401 || res.status === 403) return 401;
    if (!res.ok) return 502;
    const data = await res.json();
    return data?.user?.role === "admin" ? null : 403;
  } catch {
    return 502;
  }
}

const mapLanguageToLocale = (lang: string) => {
  if (lang === "hi") return "hi-IN";
  if (lang === "ta") return "ta-IN";
  return "en-US";
};

const parseRuntimeMinutes = (value: unknown) => {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" && !Number.isNaN(value)) return value;
  if (typeof value === "string") {
    const match = value.match(/\d+/);
    if (match) return Number(match[0]);
  }
  return null;
};

type TmdbVideo = {
  key: string;
  site: string;
  type: string;
  official?: boolean;
  iso_639_1?: string;
};

// Official YouTube trailer first, then one in the movie's own language.
const pickTrailerUrl = (videos: TmdbVideo[], language?: string) => {
  const score = (video: TmdbVideo) =>
    (video.official ? 2 : 0) + (video.iso_639_1 === language ? 1 : 0);
  const best = videos
    .filter((video) => video.site === "YouTube" && video.type === "Trailer" && video.key)
    .sort((a, b) => score(b) - score(a))[0];
  return best ? `https://www.youtube.com/watch?v=${best.key}` : null;
};

export async function GET(req: Request) {
  const rejected = await rejectNonAdmin(req);
  if (rejected) {
    return NextResponse.json(
      { message: rejected === 502 ? "Unable to verify your session" : "Admin access required" },
      { status: rejected }
    );
  }

  const token = process.env.TMDB_BEARER_TOKEN;
  if (!token) {
    return NextResponse.json(
      { message: "TMDB bearer token is not configured" },
      { status: 500 }
    );
  }

  const { searchParams } = new URL(req.url);
  const lang = (searchParams.get("lang") || "en").toLowerCase();
  const page = searchParams.get("page") || "1";
  const type = (searchParams.get("type") || "released").toLowerCase();
  const recentDaysRaw = searchParams.get("recentDays") || "180";
  const recentDays = Math.min(Math.max(Number(recentDaysRaw) || 180, 1), 365);
  const today = new Date();
  const pastDate = new Date();
  pastDate.setDate(today.getDate() - recentDays);
  const todayStr = today.toISOString().split("T")[0];
  const pastStr = pastDate.toISOString().split("T")[0];

  const textLanguage = lang === "hi" ? "en-US" : mapLanguageToLocale(lang);

  const discoverUrl = new URL(`${TMDB_BASE}/discover/movie`);
  discoverUrl.searchParams.set("include_adult", "false");
  discoverUrl.searchParams.set("include_video", "false");
  discoverUrl.searchParams.set("sort_by", "popularity.desc");
  discoverUrl.searchParams.set("page", page);
  discoverUrl.searchParams.set("language", textLanguage);

  if (type === "upcoming") {
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + 365);
    const futureStr = futureDate.toISOString().split("T")[0];
    discoverUrl.searchParams.set("primary_release_date.gte", todayStr);
    discoverUrl.searchParams.set("primary_release_date.lte", futureStr);
  } else {
    discoverUrl.searchParams.set("primary_release_date.gte", pastStr);
    discoverUrl.searchParams.set("primary_release_date.lte", todayStr);
  }

  if (lang !== "all") {
    discoverUrl.searchParams.set("with_original_language", lang);
  }

  const genreUrl = new URL(`${TMDB_BASE}/genre/movie/list`);
  genreUrl.searchParams.set("language", "en-US");

  const headers = {
    Authorization: `Bearer ${token}`,
    accept: "application/json",
  };

  try {
    const [discoverRes, genreRes] = await Promise.all([
      fetch(discoverUrl.toString(), { headers }),
      fetch(genreUrl.toString(), { headers }),
    ]);

    if (!discoverRes.ok) {
      const error = await discoverRes.text();
      return NextResponse.json(
        { message: "Failed to fetch TMDB movies", detail: error },
        { status: discoverRes.status }
      );
    }

    const discoverData = await discoverRes.json();
    const genreData = genreRes.ok ? await genreRes.json() : { genres: [] };
    const genreMap = new Map<number, string>(
      (genreData.genres || []).map((g: { id: number; name: string }) => [g.id, g.name])
    );

    const results = discoverData.results || [];
    const detailItems = await Promise.all(
      results.map(async (movie: { id?: number; original_language?: string }) => {
        if (!movie?.id) return null;
        try {
          const detailUrl = new URL(`${TMDB_BASE}/movie/${movie.id}`);
          detailUrl.searchParams.set("language", textLanguage);
          // Videos come back with the details, so trailers cost no extra requests.
          detailUrl.searchParams.set("append_to_response", "videos");
          detailUrl.searchParams.set(
            "include_video_language",
            `${movie.original_language || "en"},en,null`
          );
          const detailRes = await fetch(detailUrl.toString(), { headers });
          if (!detailRes.ok) return null;
          const detail = await detailRes.json();
          return {
            id: movie.id,
            runtime: detail?.runtime ?? null,
            trailerUrl: pickTrailerUrl(detail?.videos?.results ?? [], movie.original_language),
          };
        } catch {
          return null;
        }
      })
    );

    const runtimeMap = new Map<number, number | null>();
    const trailerMap = new Map<number, string>();
    detailItems.forEach((item) => {
      if (item?.trailerUrl) trailerMap.set(item.id, item.trailerUrl);
      if (item && typeof item.id === "number") {
        runtimeMap.set(item.id, item.runtime ?? null);
      }
    });

    const items = results.map((movie: {
      title?: string;
      original_title?: string;
      overview?: string;
      genre_ids?: number[];
      poster_path?: string;
      backdrop_path?: string;
      original_language?: string;
      vote_average?: number;
      id: number;
      release_date?: string;
    }) => {
      const genres = Array.isArray(movie.genre_ids)
        ? movie.genre_ids.map((id: number) => genreMap.get(id)).filter((g): g is string => Boolean(g))
        : [];

      return {
        name: movie.title || movie.original_title || "Untitled",
        description: movie.overview || "No description available.",
        genre: genres,
        imageUrl: movie.poster_path ? `${IMAGE_BASE}${movie.poster_path}` : null,
        backdropUrl: movie.backdrop_path ? `${BACKDROP_BASE}${movie.backdrop_path}` : null,
        language: (movie.original_language || lang || "en").toUpperCase(),
        runtimeMinutes: parseRuntimeMinutes(runtimeMap.get(movie.id)),
        trailerUrl: trailerMap.get(movie.id) ?? null,
        rating: typeof movie.vote_average === "number"
          ? Number(movie.vote_average.toFixed(1))
          : null,
        tmdbId: movie.id,
        releaseDate: movie.release_date || null,
      };
    });

    return NextResponse.json({
      items,
      page: discoverData.page,
      totalPages: discoverData.total_pages,
      totalResults: discoverData.total_results,
    });
  } catch {
    return NextResponse.json(
      { message: "Unexpected error while fetching TMDB movies" },
      { status: 500 }
    );
  }
}
