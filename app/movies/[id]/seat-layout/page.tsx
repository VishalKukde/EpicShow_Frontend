"use client";

import { SeatSkeleton } from "@/components/ui/Skeleton";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import SeatsQuickAction from "./components/SeatsQuickAction";
import ScreenIndicator from "./components/ScreenIndicator";
import Seats from "./components/Seats";
import seatStyles from "./components/seats.module.css";
import NotifyMeButton from "@/components/alerts/NotifyMeButton";
import { Seat } from "@/types/Seat";
import type { FoodLine } from "@/types/Food";
import PageTransition from "@/app/components/PageTransition";
import { useRouter, useParams } from "next/navigation";
import { useBookingStore } from "@/store/bookingStore";
import { useSeatLayout } from "@/hooks/useSeatLayout";
import { useSeatActions } from "@/hooks/useSeatActions";
import { useVoiceSeatControls } from "@/hooks/useVoiceSeatControls";
import { useShowSeatRealtime } from "@/hooks/useShowSeatRealtime";
import { toast } from "@/lib/toast";
import { useAuth } from "@/context/AuthContext";
import { getTicketLimit } from "@/lib/proPerks";
import { useThemeStore } from "@/store/themeStore";
import { SectionBookingGuard } from "@/components/section/SectionBookingGate";
import FoodModal from "@/components/food/FoodModal";

export default function SeatLayout() {
  const routeParams = useParams();
  const routeId = String(routeParams?.id ?? "");

  return (
    <SectionBookingGuard section="movies" backHref={`/movies/${routeId}`} backLabel="Back to movie">
      <SeatLayoutContent />
    </SectionBookingGuard>
  );
}

function SeatLayoutContent() {
  const router = useRouter();
  const routeId = String(useParams()?.id ?? "");
  const mode = useThemeStore((s) => s.mode);
  // ✅ FIXED TYPE
  const [scale] = useState(1.9);
  const [foodOpen, setFoodOpen] = useState(false);
  const [hoverSeat, setHoverSeat] = useState<Seat | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const setSelectedSeats = useBookingStore((state) => state.setSeats);
  const { user, loading: authLoading } = useAuth();
  const isPro = user?.membership === "pro";
  const ticketLimit = getTicketLimit(user?.membership);
  const preferredMovieSeat = user?.preferences?.seat?.movieSeat ?? "middle";

  const booking = useBookingStore();
  const { seats, setSeats } = useSeatLayout(booking);
  const { toggleSeat: pickSeat } = useSeatActions(seats, setSeats, booking);
  const toggleSeat: typeof pickSeat = async (rowIndex, seatIndex) => {
    if (authLoading) return;
    if (!user) {
      toast.error("Login required to select seats.");
      return;
    }
    await pickSeat(rowIndex, seatIndex);
  };
  useShowSeatRealtime(booking, setSeats, useBookingStore);

  const selectedSeats: Seat[] = seats
    .flatMap(row => row.seats)
    .filter(seat => seat.status === "selected");

  const totalPrice = selectedSeats.reduce((sum, seat) => sum + seat.price, 0);

  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const isSmall = window.matchMedia("(max-width: 639px)").matches;
      if (isSmall) {
        root.style.setProperty("--app-toast-top", "1rem");
        root.style.setProperty("--app-toast-timer", "3000");
        root.style.removeProperty("--app-toast-bottom");
      } else {
        root.style.removeProperty("--app-toast-top");
        root.style.removeProperty("--app-toast-timer");
      }
    };

    update();
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      root.style.removeProperty("--app-toast-top");
      root.style.removeProperty("--app-toast-timer");
    };
  }, []);

  const goToReviewBooking = () => {
    if (selectedSeats.length === 0) {
      toast.warning("Please select at least one seat before continuing.");
      return;
    }
    if (selectedSeats.length > ticketLimit) {
      toast.warning(`You can select a maximum of ${ticketLimit} seats.`);
      return;
    }

    setSelectedSeats(selectedSeats, totalPrice);
    // Always ask the server: a saved "no menu" answer may be out of date. The modal itself
    // carries on to review when the theatre really has no food.
    setFoodOpen(true);
  };

  const continueToReview = (lines: FoodLine[]) => {
    useBookingStore.setState({ food: lines });
    setFoodOpen(false);
    router.push(`/movies/${booking.item?._id}/review`);
  };

  useVoiceSeatControls(seats, setSeats, goToReviewBooking);

  return (
    <PageTransition>

      <div className={`${seatStyles.hall} relative min-h-screen bg-background pb-24 pt-18 select-none`}>
        {/* Back + what is being booked */}
        <div className="relative mb-2 flex min-h-10 items-center justify-center px-14 text-center">
          <button
            type="button"
            onClick={() => router.push(`/movies/${routeId}`)}
            aria-label="Back to showtimes"
            className="absolute left-3 top-1/2 inline-flex h-9 -translate-y-1/2 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-current/[0.07] px-2.5 text-sm font-medium opacity-80 backdrop-blur-sm transition hover:bg-current/[0.12] hover:opacity-100 active:scale-95 md:px-3.5"
          >
            <ArrowLeft size={17} />
            <span className="hidden md:inline">Back</span>
          </button>

          {seats.length > 0 && booking.item && (
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold">{booking.item.name}</h1>
              <p className="truncate text-xs opacity-65">
                {[
                  booking.venue,
                  booking.date &&
                    new Date(`${booking.date}T00:00:00`).toLocaleDateString("en-IN", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    }),
                  booking.slot,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          )}
        </div>

        {seats.length > 0 && seats.every((row) => row.seats.every((seat) => seat.status === "sold")) && (
          <div className="mb-3 px-4">
            <NotifyMeButton
              type="soldout"
              category="movie"
              itemId={String(booking.item?._id ?? routeId)}
              cinemaId={booking.venueId}
              date={booking.date}
              slot={booking.slot}
            />
          </div>
        )}

        {/* 🎬 Screen */}
        <ScreenIndicator />

{/* Loader */}
{seats.length ===  0 ? (
  <SeatSkeleton />
) : (
  /* 🪑 Seats */
  <Seats
    seats={seats}
    scale={scale}
    recommendedSeatZone={isPro ? preferredMovieSeat : undefined}
    toggleSeat={toggleSeat}
    setHoverSeat={setHoverSeat}
    setMousePos={setMousePos}
  />
)}

        {/* 🧠 Hover tooltip */}
        {hoverSeat && (
          <div
            className="fixed z-50 pointer-events-none hidden md:block"
            style={{
              left: mousePos.x,
              top: mousePos.y
            }}
          >
            <div className="px-2.5 py-1.5 rounded-md bg-black text-white text-[10px] shadow-lg whitespace-nowrap">
              {hoverSeat.id} • ₹{hoverSeat.price}
            </div>
          </div>
        )}

        {foodOpen && (
          <FoodModal
            ticketCount={selectedSeats.length}
            ticketTotal={totalPrice}
            onClose={() => setFoodOpen(false)}
            onSkip={() => continueToReview([])}
            onContinue={continueToReview}
            onUnavailable={() => continueToReview([])}
          />
        )}

        {/* 💳 Checkout bar */}
        <SeatsQuickAction
          selectedSeats={selectedSeats}
          totalPrice={totalPrice}
          goToReviewBooking={goToReviewBooking}
        />

      </div>

    </PageTransition>
  );
}
