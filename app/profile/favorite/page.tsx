"use client";

import ProfilePageHeader from "../components/ProfilePageHeader";

import Link from "next/link";
import { ArrowRight, Clock3, Heart, Star, RefreshCcw } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";
import { apiFetch } from "@/lib/api";
import { useEffect, useState } from "react";
import type { Movie } from "@/types/Movie";
import MovieCard from "@/app/components/MovieCard";

export default function ProfileFavoritePage() {
  const [wishlist, setWishlist] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mode = useThemeStore((s) => s.mode);
  const dark = mode === "dark";

  useEffect(() => {
    void fetchWishlist();
  }, []);

  const fetchWishlist = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiFetch("/getwishlist", {
        method: "GET",
        notifyOnError: false,
      });

      setWishlist(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load wishlist");
      setWishlist([]);
    } finally {
      setLoading(false);
    }
  };

  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";

  return (
    <div className="space-y-3 px-3 py-1 pb-4 select-none sm:px-4 lg:px-0">
      <ProfilePageHeader
        icon={Heart}
        title="Your favorites"
        subtitle="Movies you saved to watch later, all in one place."
        actions={
          <>
            <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${dark ? "bg-white/8 text-zinc-200" : "bg-slate-100 text-slate-700"}`}>
              {loading ? "Loading…" : `${wishlist.length} saved`}
            </span>
            <button
              type="button"
              onClick={() => void fetchWishlist()}
              disabled={loading}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition disabled:opacity-60 ${dark ? "bg-white/8 text-zinc-100 hover:bg-white/12" : "bg-slate-100 text-slate-800 hover:bg-slate-200"}`}
            >
              <RefreshCcw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </>
        }
      />
      {/* Hero header */}
      {error ? (
        <section
          className={`rounded-2xl border px-4 py-3 text-sm ${
            dark ? "border-red-700/60 bg-red-500/10 text-red-200" : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {error}
        </section>
      ) : null}

      <section className={`rounded-3xl border p-4 sm:p-6 ${dark ? "border-white/10 bg-zinc-950/60" : "border-slate-200 bg-white"}`}>
        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="space-y-2">
                <div className={`h-52 animate-pulse rounded-2xl sm:h-56 ${dark ? "bg-zinc-800" : "bg-slate-200"}`} />
                <div className={`h-3.5 w-3/4 animate-pulse rounded-full ${dark ? "bg-zinc-800" : "bg-slate-200"}`} />
                <div className={`h-3 w-1/2 animate-pulse rounded-full ${dark ? "bg-zinc-800" : "bg-slate-200"}`} />
              </div>
            ))}
          </div>
        ) : wishlist.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {wishlist.map((movie) => (
              <Link
                key={movie._id}
                href={`/movies/${movie._id}`}
                className="group block transition-transform duration-300 hover:-translate-y-1"
              >
                <div className="relative overflow-hidden rounded-2xl ring-1 ring-black/5 transition group-hover:shadow-[0_18px_40px_-16px_rgba(79,70,229,0.55)]">
                  <MovieCard
                    title={movie.name}
                    imageUrl={movie.imageUrl}
                    releaseDate={movie.releaseDate}
                    showTitle={false}
                    showReleaseDate
                    heightClass="h-52 sm:h-56"
                  />
                  {typeof movie.rating === "number" ? (
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[11px] font-bold text-amber-300 backdrop-blur">
                      <Star className="h-3 w-3 fill-current" />
                      {movie.rating}
                    </span>
                  ) : null}
                </div>

                <div className="mt-2.5 space-y-1 px-0.5">
                  <p className={`line-clamp-1 text-[13px] font-semibold transition group-hover:text-indigo-500 ${strong}`}>
                    {movie.name}
                  </p>
                  <div className={`flex flex-wrap items-center gap-1.5 text-[11px] font-medium ${muted}`}>
                    {movie.runtimeMinutes ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3 w-3" />
                        {movie.runtimeMinutes}m
                      </span>
                    ) : null}
                    {movie.language ? (
                      <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${dark ? "bg-white/8 text-zinc-300" : "bg-slate-100 text-slate-600"}`}>
                        {movie.language}
                      </span>
                    ) : null}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center py-14 text-center">
            <span className={`grid h-16 w-16 place-items-center rounded-3xl ${dark ? "bg-rose-500/10 text-rose-300" : "bg-rose-50 text-rose-500"}`}>
              <Heart className="h-7 w-7" />
            </span>
            <h2 className={`mt-5 text-lg font-semibold ${strong}`}>No favorites yet</h2>
            <p className={`mt-1.5 max-w-sm text-sm ${muted}`}>
              Tap the heart on any movie to save it here and find it again in one click.
            </p>
            <Link
              href="/movies"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Explore movies
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {wishlist.length > 0 && !loading ? (
          <div className="mt-6 flex justify-center">
            <Link
              href="/movies"
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition ${
                dark ? "bg-white/8 text-zinc-100 hover:bg-white/12" : "bg-slate-900 text-white hover:bg-black"
              }`}
            >
              Explore more movies
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : null}
      </section>
    </div>
  );
}
