"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";
import StadiumView, { type StadiumStand } from "@/app/sports/components/StadiumView";
import { Seat, SeatRow } from "@/types/Seat";
import { toast } from "@/lib/toast";
import { useSportBookingStore } from "@/store/sportBookingStore";
import { useVoiceStandControls } from "@/hooks/useVoiceStandControls";
import { useAuth } from "@/context/AuthContext";
import {
  isMatchCompleted,
  MATCH_COMPLETED_MESSAGE,
  toSportBookingItem,
  type SportMatch,
} from "@/app/sports/data";
import { fetchSportById } from "@/lib/sportsApi";
import { apiFetch } from "@/lib/api";
import { getTicketLimit } from "@/lib/proPerks";
import { SectionBookingGuard } from "@/components/section/SectionBookingGate";
import NotifyMeButton from "@/components/alerts/NotifyMeButton";

const DEFAULT_PRICES = {
  standard: 320,
  premium: 420,
  vip: 520,
};

type StandTier = keyof typeof DEFAULT_PRICES;

type Stand = {
  id: string;
  label: string;
  shortLabel: string;
  tier: StandTier;
  code: string;
  rows: number;
  seatsPerRow: number;
  /** Bearing of the stand's centre around the bowl, clockwise from the top. */
  angle: number;
};

const STAND_ROWS = 4;
const STAND_SEATS = 20;

const STANDS: Stand[] = [
  { id: "stand-a", label: "Stand A", shortLabel: "A", tier: "premium", code: "A", rows: STAND_ROWS, seatsPerRow: STAND_SEATS, angle: 0 },
  { id: "stand-b", label: "Stand B", shortLabel: "B", tier: "vip", code: "B", rows: STAND_ROWS, seatsPerRow: STAND_SEATS, angle: 45 },
  { id: "stand-c", label: "Stand C", shortLabel: "C", tier: "standard", code: "C", rows: STAND_ROWS, seatsPerRow: STAND_SEATS, angle: 90 },
  { id: "stand-d", label: "Stand D", shortLabel: "D", tier: "standard", code: "D", rows: STAND_ROWS, seatsPerRow: STAND_SEATS, angle: 135 },
  { id: "stand-e", label: "Stand E", shortLabel: "E", tier: "premium", code: "E", rows: STAND_ROWS, seatsPerRow: STAND_SEATS, angle: 180 },
  { id: "stand-f", label: "Stand F", shortLabel: "F", tier: "vip", code: "F", rows: STAND_ROWS, seatsPerRow: STAND_SEATS, angle: 225 },
  { id: "stand-g", label: "Stand G", shortLabel: "G", tier: "standard", code: "G", rows: STAND_ROWS, seatsPerRow: STAND_SEATS, angle: 270 },
  { id: "stand-h", label: "Stand H", shortLabel: "H", tier: "standard", code: "H", rows: STAND_ROWS, seatsPerRow: STAND_SEATS, angle: 315 },
];

const TIERS: { tier: StandTier; label: string; color: string }[] = [
  { tier: "vip", label: "VIP", color: "#fbbf24" },
  { tier: "premium", label: "Premium", color: "#818cf8" },
  { tier: "standard", label: "Standard", color: "#cbd5e1" },
];

type TakenSeats = { sold: Set<string>; locked: Set<string> };

const NO_TAKEN_SEATS: TakenSeats = { sold: new Set(), locked: new Set() };

/** Sold and held seats come from the server. */
const buildStandLayout = (
  stand: Stand,
  prices: typeof DEFAULT_PRICES,
  taken: TakenSeats
): SeatRow[] => {
  const rows = Array.from({ length: stand.rows }, (_, index) => String.fromCharCode(65 + index));

  return rows.map((row) => {
    const seats: Seat[] = Array.from({ length: stand.seatsPerRow }, (_, seatIndex) => {
      const number = seatIndex + 1;
      const id = `${stand.code}${row}${number}`;
      const status: Seat["status"] = taken.sold.has(id)
        ? "sold"
        : taken.locked.has(id)
          ? "locked"
          : "available";

      return { id, number, price: prices[stand.tier], status };
    });

    return { row, seats };
  });
};

const buildStandLayouts = (prices: typeof DEFAULT_PRICES, taken: TakenSeats) =>
  STANDS.reduce<Record<string, SeatRow[]>>((acc, stand) => {
    acc[stand.id] = buildStandLayout(stand, prices, taken);
    return acc;
  }, {});

/* ───────────────────────── page ───────────────────────── */

export default function SportSeatLayout() {
  const { id } = useParams();

  return (
    <SectionBookingGuard section="sports" backHref={`/sports/${String(id)}`} backLabel="Back to match">
      <SportSeatLayoutContent />
    </SectionBookingGuard>
  );
}

function SportSeatLayoutContent() {
  const router = useRouter();
  const { id } = useParams();
  const [match, setMatch] = useState<SportMatch | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [matchLoading, setMatchLoading] = useState(true);
  const { user, loading } = useAuth();

  const dark = useThemeStore((st) => st.mode) === "dark";
  const booking = useSportBookingStore();
  const setItem = useSportBookingStore((s) => s.setItem);
  const setShow = useSportBookingStore((s) => s.setShow);
  const setSelectedSeats = useSportBookingStore((s) => s.setSeats);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeStandId, setActiveStandId] = useState<string | null>(null);
  const [takenSeats, setTakenSeats] = useState<TakenSeats | null>(null);

  useEffect(() => {
    if (!match?._id || loading) return;
    let active = true;
    const query = user?.id ? `?userId=${encodeURIComponent(user.id)}` : "";

    apiFetch<{ soldSeatIds: string[]; lockedSeatIds: string[] }>(
      `/sports/seats/${match._id}${query}`,
      { publicRequest: true }
    )
      .then((data) => {
        if (!active) return;
        const taken = { sold: new Set(data.soldSeatIds), locked: new Set(data.lockedSeatIds) };
        setTakenSeats(taken);
        setSelectedIds((prev) =>
          prev.filter((seatId) => !taken.sold.has(seatId) && !taken.locked.has(seatId))
        );
      })
      // apiFetch reports the error; seats stay unselectable without real availability.
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [match?._id, user?.id, loading]);

  useEffect(() => {
    let active = true;
    fetchSportById(String(id))
      .then((data) => {
        if (!active) return;
        setMatch(data);
        setMatchError(null);
      })
      .catch((err) => {
        if (!active) return;
        setMatch(null);
        setMatchError(err instanceof Error ? err.message : "Failed to load match");
      })
      .finally(() => {
        if (!active) return;
        setMatchLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  // A played match is not bookable, including via a direct link to this page.
  useEffect(() => {
    if (!match || !isMatchCompleted(match.date)) return;
    toast.warning(MATCH_COMPLETED_MESSAGE, "Booking closed");
    router.replace(`/sports/${match._id}`);
  }, [match, router]);

  useEffect(() => {
    if (!match) return;
    if (
      booking.type !== "sport" ||
      booking.item?._id !== match._id ||
      !booking.venueId ||
      !booking.date ||
      !booking.slot
    ) {
      setItem("sport", toSportBookingItem(match));
      setShow(match.venueId, match.venue, match.date, match.time);
    }
  }, [
    match,
    booking.item?._id,
    booking.type,
    booking.venueId,
    booking.date,
    booking.slot,
    setItem,
    setShow,
  ]);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.setAttribute("data-over-hero", "");
    else root.removeAttribute("data-over-hero");
    return () => root.removeAttribute("data-over-hero");
  }, [dark]);

  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      if (window.matchMedia("(max-width: 639px)").matches) {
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

  const standLayouts = useMemo(() => {
    const base = buildStandLayouts(match?.prices ?? DEFAULT_PRICES, takenSeats ?? NO_TAKEN_SEATS);
    const selected = new Set(selectedIds);

    return Object.fromEntries(
      Object.entries(base).map(([standId, rows]) => [
        standId,
        rows.map((row) => ({
          ...row,
          seats: row.seats.map((seat) =>
            selected.has(seat.id) ? { ...seat, status: "selected" as const } : seat
          ),
        })),
      ])
    );
  }, [match, selectedIds, takenSeats]);

  const selectedSeats = useMemo(
    () =>
      Object.values(standLayouts)
        .flatMap((rows) => rows.flatMap((row) => row.seats))
        .filter((seat) => seat.status === "selected"),
    [standLayouts]
  );

  const occupancyByStand = useMemo(() => {
    return Object.fromEntries(
      Object.entries(standLayouts).map(([standId, rows]) => [
        standId,
        { available: rows.flatMap((row) => row.seats).filter((seat) => seat.status === "available").length },
      ])
    );
  }, [standLayouts]);

  const totalPrice = selectedSeats.reduce((sum, seat) => sum + seat.price, 0);
  const ticketLimit = getTicketLimit(user?.membership);

  useEffect(() => {
    setSelectedSeats(selectedSeats, totalPrice);
  }, [selectedSeats, totalPrice, setSelectedSeats]);

  const toggleSeat = (standId: string, rowIndex: number, seatIndex: number) => {
    if (loading) return;
    if (!user) {
      toast.warning("Login required to select seats.");
      return;
    }

    if (!takenSeats) {
      toast.warning("Seat availability is still loading.");
      return;
    }

    const seat = standLayouts[standId]?.[rowIndex]?.seats[seatIndex];
    if (!seat || seat.status === "sold" || seat.status === "locked") return;

    const isSelected = seat.status === "selected";
    if (!isSelected && selectedIds.length >= ticketLimit) {
      toast.warning(`You can select a maximum of ${ticketLimit} seats.`);
      return;
    }

    setSelectedIds((prev) =>
      isSelected ? prev.filter((seatId) => seatId !== seat.id) : [...prev, seat.id]
    );
  };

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
    router.push(`/sports/${booking.item?._id ?? match?._id}/review`);
  };

  useVoiceStandControls({
    matchId: takenSeats ? match?._id : undefined,
    layouts: standLayouts,
    stands: STANDS,
    selected: selectedSeats,
    setSelectedIds,
    showStand: setActiveStandId,
    limit: ticketLimit,
    proceed: goToReviewBooking,
  });

  if (!match) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center px-5">
        <p className="text-sm text-gray-500 dark:text-zinc-400">
          {matchLoading ? "Loading match..." : matchError || "Match not found"}
        </p>
      </div>
    );
  }

  const stadiumStands: StadiumStand[] = STANDS.map((stand) => {
    const tier = TIERS.find((t) => t.tier === stand.tier)!;
    return {
      id: stand.id,
      label: stand.label,
      shortLabel: stand.shortLabel,
      angle: stand.angle,
      tierLabel: tier.label,
      color: !dark && stand.tier === "standard" ? "#64748b" : tier.color,
      price: match.prices[stand.tier],
    };
  });

  const soldOutAll =
    takenSeats !== null && takenSeats.sold.size >= STANDS.length * STAND_ROWS * STAND_SEATS;

  const subText = dark ? "text-white/65" : "text-slate-600";

  return (
    <div
      className="fixed inset-0 z-0 select-none overflow-hidden"
      style={{ background: dark ? "#060914" : "#e9eef9" }}
    >
      {/* The stadium fills the whole screen */}
      <div className="absolute inset-x-0 bottom-[9.5rem] top-[8.25rem] sm:bottom-[8.25rem]">
        <StadiumView
          dark={dark}
          stands={stadiumStands}
          layouts={standLayouts}
          activeStandId={activeStandId}
          onSelectStand={setActiveStandId}
          onToggle={toggleSeat}
        />
      </div>

      {/* Header: back button and match, top-left under the navbar */}
      <div className="absolute inset-x-0 top-[4.75rem] z-10 px-4 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(`/sports/${match._id}`)}
            aria-label="Back to match"
            className={`grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border transition ${
              dark
                ? "border-white/15 bg-white/10 text-white hover:bg-white/20"
                : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
            }`}
          >
            <ArrowLeft size={17} />
          </button>
          <div className="min-w-0 leading-tight">
            <p className={`truncate text-base font-black sm:text-lg ${dark ? "text-white" : "text-slate-900"}`}>
              {match.teamA} <span className={`font-medium ${subText}`}>vs</span> {match.teamB}
            </p>
            <p className={`truncate text-xs font-semibold ${subText}`}>
              {match.venue}, {match.city}
            </p>
          </div>
        </div>
      </div>

      {soldOutAll && (
        <div className="absolute inset-x-0 top-[8.5rem] z-10 flex justify-center px-4">
          <NotifyMeButton type="soldout" category="sport" itemId={match._id} />
        </div>
      )}

      {/* Bottom dock: stands + summary */}
      <div
        className={`absolute inset-x-0 bottom-0 z-20 border-t backdrop-blur-xl ${
          dark ? "border-white/10 bg-[#070b18]/85" : "border-slate-200 bg-white/90"
        }`}
      >
        <div className="mx-auto max-w-5xl px-4 pb-3 pt-2.5">
          <div className="flex gap-2 overflow-x-auto px-1 pb-2 pt-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {STANDS.map((stand) => {
              const occupancy = occupancyByStand[stand.id];
              const soldOut = occupancy?.available === 0;
              const tier = TIERS.find((t) => t.tier === stand.tier)!;
              const picked = selectedSeats.filter((seat) => seat.id.startsWith(stand.code)).length;
              const active = activeStandId === stand.id;
              const tierColor = !dark && stand.tier === "standard" ? "#64748b" : tier.color;

              return (
                <button
                  key={stand.id}
                  type="button"
                  disabled={soldOut}
                  onClick={() => setActiveStandId(stand.id)}
                  className={`relative flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
                    active
                      ? "border-indigo-500 bg-indigo-500/15 shadow-[0_0_0_1px_rgba(99,102,241,0.5)]"
                      : dark
                        ? "border-white/10 bg-white/5 hover:border-white/25"
                        : "border-slate-200 bg-white hover:border-indigo-300"
                  }`}
                >
                  <span className="h-6 w-1 rounded-full" style={{ background: tierColor }} />
                  <span className="leading-tight">
                    <span className={`block text-[12px] font-black ${dark ? "text-white" : "text-slate-900"}`}>
                      {stand.label}
                    </span>
                    <span className={`block text-[10px] font-semibold ${subText}`}>
                      {soldOut ? "Sold out" : `${tier.label} · ₹${match.prices[stand.tier].toLocaleString()}`}
                    </span>
                  </span>
                  {picked > 0 && (
                    <span className="absolute -right-1 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-indigo-600 px-1 text-[9px] font-bold text-white">
                      {picked}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              {selectedSeats.length > 0 ? (
                <>
                  <div className="flex max-w-full flex-wrap gap-1.5">
                    {selectedSeats.map((seat) => (
                      <span
                        key={seat.id}
                        className="rounded-md bg-indigo-600 px-2 py-0.5 text-[11px] font-black tracking-wide text-white"
                      >
                        {seat.id}
                      </span>
                    ))}
                  </div>
                  <p className={`mt-1 text-base font-black ${dark ? "text-white" : "text-slate-900"}`}>
                    ₹{totalPrice.toLocaleString()}
                    <span className={`ml-1.5 text-[11px] font-medium ${subText}`}>
                      {selectedSeats.length} of {ticketLimit} seats
                    </span>
                  </p>
                </>
              ) : (
                <p className={`text-[12px] font-semibold ${subText}`}>
                  Tap a stand, then pick your seats (up to {ticketLimit}).
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={goToReviewBooking}
              disabled={selectedSeats.length === 0}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Check size={14} />
              Review booking
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
