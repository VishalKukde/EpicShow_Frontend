import { cinemas } from "@/app/movies/[id]/components/Cinemas";
import { BOOKING_STATUS, BookingStatus, SHOW_TYPE } from "@/constants/Constants";
import { useThemeStore } from "@/store/themeStore";
import { Booking } from "@/types/Booking";
import { Calendar, CheckCircle2, Clock3, Eye, MapPin, PenSquare, Ticket } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import ReviewModal from "./ReviewModal";

interface BookingCardProps {
  type: string;
  booking: Booking;
  title: string;
  posterUrl?: string;
}

type VisualBookingStatus = BookingStatus | "upcoming";

const statusStyles: Record<VisualBookingStatus, string> = {
  upcoming: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  pending: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
  paid: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300",
  failed: "bg-rose-500/15 text-rose-600 dark:text-rose-300",
  cancelled: "bg-rose-500/15 text-rose-600 dark:text-rose-300",
  refunded: "bg-amber-500/15 text-amber-600 dark:text-amber-300",
  expired: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
};

const formatCreatedAt = (value: string) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Recently";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
};

export default function BookingCard({
  type,
  booking,
  title,
  posterUrl,
}: BookingCardProps) {
  const mode = useThemeStore((state) => state.mode);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [hasSubmittedReview, setHasSubmittedReview] = useState(Boolean(booking.reviewSubmitted));
  const dark = mode === "dark";
  const seatCount = booking.seatIds.length;
  const visualStatus: VisualBookingStatus = getVisualStatus(booking);
  const statusLabel = visualStatus.toUpperCase();
  const amountLabel = `₹${new Intl.NumberFormat("en-IN").format(booking.amount)}`;
  const compactSeatPreview =
    seatCount > 2
      ? `${booking.seatIds.slice(0, 2).join(", ")} +${seatCount - 2}`
      : booking.seatIds.join(", ");
  const seatSummary = compactSeatPreview || "No seats";
  const cinemaName =
    booking.showType === SHOW_TYPE.MOVIE
      ? cinemas.find((cinema) => cinema.id === booking.cinemaId)?.name || "Unknown cinema"
      : booking.cinemaId || "Venue";

  const subtleText = dark ? "text-zinc-400" : "text-slate-500";
  const primaryText = dark ? "text-zinc-50" : "text-slate-900";
  const isMovieBooking = booking.showType === SHOW_TYPE.MOVIE;
  const canWriteReview = isMovieBooking && Boolean(booking.canReview) && !hasSubmittedReview;
  const showReviewedState = isMovieBooking && hasSubmittedReview;

  return (
    <>
      <article
        className={`group relative isolate h-full overflow-hidden rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-20px_rgba(79,70,229,0.45)] select-none ${
          dark ? "border-white/10 bg-gradient-to-b from-zinc-900 to-zinc-950" : "border-slate-200 bg-white"
        }`}
      >
        <div className="flex h-full gap-4 p-4">
          {/* Poster */}
          <div className={`relative h-[104px] w-[72px] shrink-0 overflow-hidden rounded-xl ${dark ? "bg-zinc-800" : "bg-slate-100"}`}>
            {posterUrl ? (
              <Image src={posterUrl} alt="" fill sizes="72px" unoptimized className="object-cover" />
            ) : (
              <span className={`absolute inset-0 grid place-items-center ${dark ? "text-zinc-600" : "text-slate-300"}`}>
                <Ticket className="h-6 w-6" />
              </span>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className={`line-clamp-1 text-[15px] font-semibold tracking-tight ${primaryText}`}>{title}</h3>
                <p className={`mt-1 flex items-center gap-1 text-xs ${subtleText}`}>
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="line-clamp-1">{cinemaName}</span>
                </p>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${statusStyles[visualStatus]}`}>
                {statusLabel}
              </span>
            </div>

            <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-xs ${subtleText}`}>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {booking.showTime ? formatCreatedAt(booking.showTime) : "Recently"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="h-3.5 w-3.5" />
                {booking.slot}
              </span>
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <Ticket className="h-3.5 w-3.5 shrink-0" />
                <span className="line-clamp-1">
                  {booking.tickets?.length ? booking.tickets.map((line) => `${line.quantity} × ${line.name}`).join(", ") : seatSummary}
                </span>
              </span>
            </div>

            <div className={`flex items-center justify-between gap-3 border-t pt-3 ${dark ? "border-white/8" : "border-slate-100"}`}>
              <span className={`text-base font-semibold tabular-nums ${primaryText}`}>{amountLabel}</span>

              <div className="flex flex-wrap items-center justify-end gap-1.5">
                {canWriteReview ? (
                  <button
                    type="button"
                    onClick={() => setReviewModalOpen(true)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      dark ? "bg-amber-400/15 text-amber-200 hover:bg-amber-400/25" : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                    }`}
                  >
                    <PenSquare className="h-3 w-3" />
                    Review
                  </button>
                ) : null}

                {showReviewedState ? (
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${dark ? "bg-emerald-500/15 text-emerald-300" : "bg-emerald-50 text-emerald-700"}`}>
                    <CheckCircle2 className="h-3 w-3" />
                    Reviewed
                  </span>
                ) : null}

                <Link
                  href={`/profile/bookings/${type}/ticket/${booking._id}`}
                  className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700"
                >
                  <Eye className="h-3.5 w-3.5" />
                  View ticket
                </Link>
              </div>
            </div>
          </div>
        </div>
      </article>

      <ReviewModal
        open={reviewModalOpen}
        bookingId={booking._id}
        movieId={booking.itemId}
        movieTitle={title}
        onClose={() => setReviewModalOpen(false)}
        onSubmitted={() => {
          setHasSubmittedReview(true);
          setReviewModalOpen(false);
        }}
      />
    </>
  );
}

function getVisualStatus(booking: Booking): VisualBookingStatus {
  return booking.status === BOOKING_STATUS.UPCOMING ? "upcoming" : booking.status;
}
