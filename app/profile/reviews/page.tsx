"use client";

import ProfilePageHeader from "../components/ProfilePageHeader";

import { useEffect, useState } from "react";
import Image from "next/image";
import { CalendarDays, Clapperboard, MapPin, ReceiptText, Ticket, Star } from "lucide-react";
import RatingStars from "@/components/reviews/RatingStars";
import { apiFetch } from "@/lib/api";
import { useThemeStore } from "@/store/themeStore";
import type { UserReview, UserReviewListResponse } from "@/types/Review";

const PAGE_SIZE = 10;

export default function ReviewPage() {
  const dark = useThemeStore((state) => state.mode === "dark");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalReviews, setTotalReviews] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    apiFetch(`/reviews/me?page=1&limit=${PAGE_SIZE}`, { method: "GET", notifyOnError: false })
      .then((payload: UserReviewListResponse) => {
        if (!active) return;
        setReviews(payload.data || []);
        setPage(payload.pagination?.page || 1);
        setHasMore(Boolean(payload.pagination?.hasMore));
        setTotalReviews(payload.summary?.total_reviews || payload.pagination?.total || 0);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load your reviews");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;

    try {
      setLoadingMore(true);
      const nextPage = page + 1;
      const payload = (await apiFetch(`/reviews/me?page=${nextPage}&limit=${PAGE_SIZE}`, {
        method: "GET",
        notifyOnError: false,
      })) as UserReviewListResponse;

      setReviews((current) => [...current, ...(payload.data || [])]);
      setPage(payload.pagination?.page || nextPage);
      setHasMore(Boolean(payload.pagination?.hasMore));
      setTotalReviews(payload.summary?.total_reviews || payload.pagination?.total || totalReviews);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load more reviews");
    } finally {
      setLoadingMore(false);
    }
  };

  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";

  return (
    <div className="select-none space-y-3 px-3 py-1 pb-4 sm:px-4 lg:px-0">
      <ProfilePageHeader
        icon={Star}
        title="Your reviews"
        subtitle="Ratings and thoughts you shared for movies you watched."
        actions={
          <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${dark ? "bg-white/8 text-zinc-200" : "bg-slate-100 text-slate-700"}`}>
            {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
          </span>
        }
      />
      {loading ? (
        <div className="grid gap-3.5">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className={`h-36 animate-pulse rounded-2xl border ${dark ? "border-white/10 bg-zinc-900/60" : "border-slate-200 bg-white"}`} />
          ))}
        </div>
      ) : error ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-semibold text-red-600 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">{error}</p>
      ) : reviews.length === 0 ? (
        <div className={`flex flex-col items-center rounded-3xl border border-dashed px-6 py-16 text-center ${dark ? "border-white/10" : "border-slate-200 bg-white"}`}>
          <span className={`grid h-14 w-14 place-items-center rounded-2xl ${dark ? "bg-amber-400/10 text-amber-300" : "bg-amber-50 text-amber-500"}`}>
            <Clapperboard className="h-6 w-6" />
          </span>
          <p className={`mt-4 text-sm font-semibold ${strong}`}>No reviews yet</p>
          <p className={`mt-1 max-w-sm text-xs ${muted}`}>After a movie, use the Review button on your booking to rate it.</p>
        </div>
      ) : (
        <>
          <div className="grid gap-3.5">
            {reviews.map((review) => (
              <ReviewCard key={review._id} dark={dark} review={review} />
            ))}
          </div>
          {hasMore ? (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={loadMore}
                disabled={loadingMore}
                className={`cursor-pointer rounded-full px-6 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  dark ? "bg-white/8 text-zinc-100 hover:bg-white/12" : "bg-slate-900 text-white hover:bg-black"
                }`}
              >
                {loadingMore ? "Loading…" : "Load more reviews"}
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function ReviewCard({ dark, review }: { dark: boolean; review: UserReview }) {
  const movie = review.movie;
  const booking = review.booking;
  const seats = booking?.seatIds?.length ? booking.seatIds.join(", ") : "No seats";
  const strong = dark ? "text-zinc-50" : "text-slate-900";
  const muted = dark ? "text-zinc-400" : "text-slate-500";

  return (
    <article
      className={`flex gap-4 overflow-hidden rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-22px_rgba(79,70,229,0.4)] ${
        dark ? "border-white/10 bg-gradient-to-b from-zinc-900 to-zinc-950" : "border-slate-200 bg-white"
      }`}
    >
      <div className={`relative h-[120px] w-[84px] shrink-0 overflow-hidden rounded-xl ${dark ? "bg-zinc-800" : "bg-slate-100"}`}>
        {movie?.imageUrl ? (
          <Image src={movie.imageUrl} alt={movie.name || "Movie poster"} fill sizes="84px" className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Clapperboard className={dark ? "text-zinc-600" : "text-slate-300"} />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className={`line-clamp-1 text-[15px] font-semibold ${strong}`}>{movie?.name || "Movie unavailable"}</p>
            <p className={`mt-0.5 text-[11px] ${muted}`}>
              {[movie?.language, movie?.genre?.slice(0, 2).join(", "), formatDate(review.created_at)].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <RatingStars value={review.rating} readOnly />
            <span className={`text-sm font-semibold ${strong}`}>{review.rating}/5</span>
          </div>
        </div>

        <p className={`mt-2.5 text-[13px] leading-relaxed ${dark ? "text-zinc-300" : "text-slate-600"}`}>
          {review.comment?.trim() || "No written comment shared."}
        </p>

        <div className={`mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-3 text-[11px] ${dark ? "border-white/8 text-zinc-400" : "border-slate-100 text-slate-500"}`}>
          <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{booking?.cinemaId || "Venue"}</span>
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{formatShow(booking?.date, booking?.slot)}</span>
          <span className="inline-flex items-center gap-1.5"><Ticket className="h-3.5 w-3.5" />{seats}</span>
          <span className="inline-flex items-center gap-1.5"><ReceiptText className="h-3.5 w-3.5" />{formatCurrency(booking?.amount || 0)}</span>
        </div>
      </div>
    </article>
  );
}

function formatDate(value?: string) {
  if (!value) return "Recently";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatShow(date?: string, slot?: string) {
  const showDate = formatDate(date);
  return slot ? `${showDate} • ${slot}` : showDate;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}
