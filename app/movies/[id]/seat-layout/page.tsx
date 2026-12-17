"use client";

import { useEffect, useState } from "react";
import SeatsQuickAction from "./components/SeatsQuickAction";
import ScreenIndicator from "./components/ScreenIndicator";
import Seats from "./components/Seats";
import seatStyles from "./components/seats.module.css";
import NotifyMeButton from "@/components/alerts/NotifyMeButton";
import { Seat } from "@/types/Seat";
import PageTransition from "@/app/components/PageTransition";
import { useRouter, useParams } from "next/navigation";
import { useBookingStore } from "@/store/bookingStore";
import { useSeatLayout } from "@/hooks/useSeatLayout";
import { useSeatActions } from "@/hooks/useSeatActions";
import { useShowSeatRealtime } from "@/hooks/useShowSeatRealtime";
import { toast } from "@/lib/toast";
import { useAuth } from "@/context/AuthContext";
import { getTicketLimit } from "@/lib/proPerks";
import { useThemeStore } from "@/store/themeStore";
import { SectionBookingGuard } from "@/components/section/SectionBookingGate";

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
  const [hoverSeat, setHoverSeat] = useState<Seat | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const setSelectedSeats = useBookingStore((state) => state.setSeats);
  const { user } = useAuth();
  const isPro = user?.membership === "pro";
  const ticketLimit = getTicketLimit(user?.membership);
  const preferredMovieSeat = user?.preferences?.seat?.movieSeat ?? "middle";

  const booking = useBookingStore();
  const { seats, setSeats } = useSeatLayout(booking);
  const { toggleSeat } = useSeatActions(seats, setSeats, booking);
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
    router.push(`/movies/${booking.item?._id}/review`);
  };

  return (
    <PageTransition>

      <div className={`${seatStyles.hall} relative min-h-screen bg-background pb-24 pt-18 select-none`}>
        {/* What is being booked */}
        {seats.length > 0 && booking.item && (
          <div className="mb-2 px-4 text-center">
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
  <div className="h-135 flex flex-col items-center justify-center py-16 ">
    <div className="h-12 w-12 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin" />

    <p
      className={`mt-4 text-base font-semibold ${
        mode === "dark" ? "text-zinc-100" : "text-slate-900"
      }`}
    >
      Please wait
    </p>

    <p
      className={`mt-1 text-sm ${
        mode === "dark" ? "text-zinc-400" : "text-slate-500"
      }`}
    >
      Loading seat layout...
    </p>
  </div>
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
