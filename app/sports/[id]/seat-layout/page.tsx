"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, Check, X } from "lucide-react";
import PageTransition from "@/app/components/PageTransition";
import { Seat, SeatRow } from "@/types/Seat";
import { toast } from "@/lib/toast";
import { useSportBookingStore } from "@/store/sportBookingStore";
import { useAuth } from "@/context/AuthContext";
import {
  isMatchCompleted,
  MATCH_COMPLETED_MESSAGE,
  toSportBookingItem,
  type SportMatch,
} from "@/app/sports/data";
import { fetchSportById } from "@/lib/sportsApi";
import { getTicketLimit } from "@/lib/proPerks";
import { SectionBookingGuard } from "@/components/section/SectionBookingGate";
import { CATEGORY_PANEL } from "@/app/components/category/CategoryCard";
import { CategoryBackButton } from "@/app/components/category/CategoryControls";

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

const TIERS: { tier: StandTier; label: string; swatch: string; text: string }[] = [
  { tier: "vip", label: "VIP", swatch: "bg-amber-400", text: "text-amber-600 dark:text-amber-400" },
  { tier: "premium", label: "Premium", swatch: "bg-indigo-500", text: "text-indigo-600 dark:text-indigo-400" },
  { tier: "standard", label: "Standard", swatch: "bg-slate-400", text: "text-gray-500 dark:text-zinc-400" },
];

/** Stand band fills, keyed by tier. Tailwind classes so both themes are handled in CSS. */
const TIER_BAND: Record<StandTier, string> = {
  vip: "stroke-amber-300 dark:stroke-amber-500/70",
  premium: "stroke-indigo-300 dark:stroke-indigo-500/70",
  standard: "stroke-slate-300 dark:stroke-zinc-600",
};

/** Deterministic base layout — which seats are already gone. */
const buildStandLayout = (stand: Stand, prices: typeof DEFAULT_PRICES): SeatRow[] => {
  const rows = Array.from({ length: stand.rows }, (_, index) => String.fromCharCode(65 + index));

  return rows.map((row, rowIndex) => {
    const seats: Seat[] = Array.from({ length: stand.seatsPerRow }, (_, seatIndex) => {
      const number = seatIndex + 1;
      const seed = stand.code.charCodeAt(0) * 17 + rowIndex * 11 + seatIndex * 7;
      let status: Seat["status"] = "available";

      if (seed % 9 === 0) status = "sold";
      else if (seed % 13 === 0) status = "locked";

      return { id: `${stand.code}${row}${number}`, number, price: prices[stand.tier], status };
    });

    return { row, seats };
  });
};

const buildStandLayouts = (prices: typeof DEFAULT_PRICES) =>
  STANDS.reduce<Record<string, SeatRow[]>>((acc, stand) => {
    acc[stand.id] = buildStandLayout(stand, prices);
    return acc;
  }, {});

/* ───────────────────────── geometry ───────────────────────── */

const ellipsePoint = (cx: number, cy: number, rx: number, ry: number, angleDeg: number) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + rx * Math.cos(rad), y: cy + ry * Math.sin(rad) };
};

const describeEllipticalArc = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startAngle: number,
  endAngle: number
) => {
  const start = ellipsePoint(cx, cy, rx, ry, startAngle);
  const end = ellipsePoint(cx, cy, rx, ry, endAngle);
  const largeArc = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${rx} ${ry} 0 ${largeArc} 1 ${end.x} ${end.y}`;
};

/* ───────────────────────── stadium bowl ───────────────────────── */

const BOWL = { cx: 500, cy: 390, rx: 430, ry: 330 };
const SEGMENT = 360 / STANDS.length;
const BAND_GAP = 2.5;

function StadiumMap({
  occupancyByStand,
  activeStandId,
  onSelectStand,
}: {
  occupancyByStand: Record<string, { available: number; total: number }>;
  activeStandId: string | null;
  onSelectStand: (standId: string) => void;
}) {
  const { cx, cy, rx, ry } = BOWL;

  return (
    <svg
      viewBox="0 0 1000 780"
      className="mx-auto w-full max-w-[340px] sm:max-w-[420px]"
      role="img"
      aria-label="Stadium map"
    >
      <defs>
        <radialGradient id="turf" cx="42%" cy="34%" r="78%">
          <stop offset="0%" stopColor="#4a9e52" />
          <stop offset="100%" stopColor="#2c6b34" />
        </radialGradient>
        <clipPath id="outfield-clip">
          <ellipse cx={cx} cy={cy} rx={rx - 130} ry={ry - 100} />
        </clipPath>
      </defs>

      {/* Concourse, so the bowl reads as one structure */}
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx * 1.02}
        ry={ry * 1.02}
        className="fill-gray-100 dark:fill-zinc-800/60"
      />

      {/* ── Stands ── */}
      {STANDS.map((stand) => {
        const start = stand.angle - SEGMENT / 2 + BAND_GAP / 2;
        const end = stand.angle + SEGMENT / 2 - BAND_GAP / 2;
        const isActive = activeStandId === stand.id;
        const occupancy = occupancyByStand[stand.id];
        const soldOut = occupancy && occupancy.available === 0;

        // Three concentric bands read as upper / middle / lower tiers.
        const bands = [
          { r: 1, width: 26, opacity: 0.55 },
          { r: 0.93, width: 26, opacity: 0.75 },
          { r: 0.86, width: 26, opacity: 1 },
        ];

        const labelPoint = ellipsePoint(cx, cy, rx * 1.08, ry * 1.08, stand.angle);

        return (
          <g
            key={stand.id}
            onClick={() => !soldOut && onSelectStand(stand.id)}
            className={soldOut ? "cursor-not-allowed" : "cursor-pointer"}
            style={{ opacity: soldOut ? 0.4 : isActive ? 1 : 0.92 }}
          >
            {bands.map((band, index) => (
              <path
                key={index}
                d={describeEllipticalArc(cx, cy, rx * band.r, ry * band.r, start, end)}
                fill="none"
                strokeWidth={band.width}
                strokeOpacity={band.opacity}
                className={TIER_BAND[stand.tier]}
              />
            ))}

            {/* Seat texture across the middle band. */}
            <path
              d={describeEllipticalArc(cx, cy, rx * 0.93, ry * 0.93, start + 1, end - 1)}
              fill="none"
              strokeWidth={18}
              strokeDasharray="3 6"
              className="stroke-white/50 dark:stroke-white/15"
              pointerEvents="none"
            />

            {/* Highlight ring on the open stand. */}
            {isActive && (
              <path
                d={describeEllipticalArc(cx, cy, rx * 1.04, ry * 1.04, start, end)}
                fill="none"
                strokeWidth={4}
                className="stroke-indigo-500"
                pointerEvents="none"
              />
            )}

            <text
              x={labelPoint.x}
              y={labelPoint.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-gray-500 text-[26px] font-black dark:fill-zinc-400"
              pointerEvents="none"
            >
              {stand.shortLabel}
            </text>
          </g>
        );
      })}

      {/* ── Playing surface ── */}
      <ellipse cx={cx} cy={cy} rx={rx - 130} ry={ry - 100} fill="url(#turf)" />

      {/* Mown stripes */}
      <g clipPath="url(#outfield-clip)" pointerEvents="none">
        {Array.from({ length: 12 }).map((_, index) => (
          <rect
            key={index}
            x={cx - rx}
            y={cy - ry + index * 44}
            width={rx * 2}
            height={22}
            fill="#ffffff"
            opacity={0.05}
          />
        ))}
      </g>

      {/* Boundary rope and 30-yard circle */}
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx - 136}
        ry={ry - 106}
        fill="none"
        stroke="#ffffff"
        strokeOpacity={0.75}
        strokeWidth={3}
        pointerEvents="none"
      />
      <ellipse
        cx={cx}
        cy={cy}
        rx={(rx - 130) * 0.56}
        ry={(ry - 100) * 0.56}
        fill="none"
        stroke="#ffffff"
        strokeOpacity={0.45}
        strokeWidth={2}
        strokeDasharray="10 10"
        pointerEvents="none"
      />

      {/* Pitch strip with creases and stumps */}
      <g pointerEvents="none">
        <rect x={cx - 26} y={cy - 96} width={52} height={192} rx={3} fill="#cbb387" />
        <rect x={cx - 26} y={cy - 96} width={52} height={192} rx={3} fill="#ffffff" opacity={0.06} />
        {[cy - 70, cy + 70].map((y) => (
          <line
            key={y}
            x1={cx - 22}
            x2={cx + 22}
            y1={y}
            y2={y}
            stroke="#ffffff"
            strokeOpacity={0.85}
            strokeWidth={2}
          />
        ))}
        {[cy - 82, cy + 82].map((y) =>
          [-6, 0, 6].map((dx) => (
            <line
              key={`${y}-${dx}`}
              x1={cx + dx}
              x2={cx + dx}
              y1={y - 7}
              y2={y + 7}
              stroke="#ffffff"
              strokeOpacity={0.9}
              strokeWidth={2}
            />
          ))
        )}
      </g>
    </svg>
  );
}

/* ───────────────────────── stand seat map ───────────────────────── */

/** Seats fan along an arc so a stand reads the way it is shaped in the bowl. */
const FAN = { cx: 450, cy: 1520, baseRadius: 1430, rowGap: 58, spread: 32 };

function seatTransform(rowIndex: number, seatIndex: number, seatCount: number) {
  const radius = FAN.baseRadius - rowIndex * FAN.rowGap;
  const step = seatCount > 1 ? FAN.spread / (seatCount - 1) : 0;
  const angle = -FAN.spread / 2 + seatIndex * step;
  return { radius, angle };
}

function StandSeatModal({
  stand,
  layout,
  price,
  selectedCount,
  ticketLimit,
  totalPrice,
  onClose,
  onToggle,
  onProceed,
}: {
  stand: Stand;
  layout: SeatRow[];
  price: number;
  selectedCount: number;
  ticketLimit: number;
  totalPrice: number;
  onClose: () => void;
  onToggle: (rowIndex: number, seatIndex: number) => void;
  onProceed: () => void;
}) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const tier = TIERS.find((t) => t.tier === stand.tier);
  const seatWidth = 34;
  const seatHeight = 30;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-gray-200 bg-white shadow-2xl sm:rounded-3xl dark:border-zinc-800 dark:bg-zinc-900">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4 dark:border-zinc-800">
          <div className="min-w-0">
            <span className={`text-[10px] font-bold uppercase tracking-[0.22em] ${tier?.text}`}>
              {tier?.label} · ₹{price.toLocaleString()} per seat
            </span>
            <h3 className="mt-1 text-base font-black text-gray-900 dark:text-gray-50">
              {stand.label}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-zinc-800 dark:hover:text-gray-200"
          >
            <X size={16} />
          </button>
        </div>

        {/* Curved seat map */}
        <div className="flex-1 overflow-y-auto px-4 py-5">
          <svg viewBox="0 0 900 360" className="w-full min-w-[520px]">
            {/* Sight line towards the pitch */}
            <text
              x={450}
              y={22}
              textAnchor="middle"
              className="fill-gray-400 text-[13px] font-bold uppercase tracking-[0.3em] dark:fill-zinc-500"
            >
              Pitch
            </text>
            <path
              d="M 300 36 Q 450 8 600 36"
              fill="none"
              strokeWidth={2}
              strokeDasharray="6 8"
              className="stroke-gray-300 dark:stroke-zinc-700"
            />

            {layout.map((row, rowIndex) => {
              const { radius } = seatTransform(rowIndex, 0, row.seats.length);
              const halfSpread = (FAN.spread / 2) * (Math.PI / 180);
              const endX = radius * Math.sin(halfSpread);
              const endY = FAN.cy - radius * Math.cos(halfSpread);

              return (
                <g key={row.row}>
                  {/* Row letter level with each row's end seats */}
                  {[FAN.cx - endX - 24, FAN.cx + endX + 24].map((x, index) => (
                    <text
                      key={index}
                      x={x}
                      y={endY + 5}
                      textAnchor="middle"
                      className="fill-gray-400 text-[15px] font-bold dark:fill-zinc-500"
                    >
                      {row.row}
                    </text>
                  ))}

                  {row.seats.map((seat, seatIndex) => {
                    const { angle } = seatTransform(rowIndex, seatIndex, row.seats.length);
                    const unavailable = seat.status === "sold" || seat.status === "locked";

                    const seatClass =
                      seat.status === "selected"
                        ? "fill-indigo-600 stroke-indigo-600"
                        : seat.status === "sold"
                          ? "fill-gray-200 stroke-gray-300 dark:fill-zinc-800 dark:stroke-zinc-700"
                          : seat.status === "locked"
                            ? "fill-amber-100 stroke-amber-300 dark:fill-amber-950/50 dark:stroke-amber-900"
                            : "fill-white stroke-gray-300 hover:fill-indigo-50 hover:stroke-indigo-400 dark:fill-zinc-800 dark:stroke-zinc-600 dark:hover:fill-zinc-700";

                    const labelClass =
                      seat.status === "selected"
                        ? "fill-white"
                        : unavailable
                          ? "fill-gray-400 dark:fill-zinc-600"
                          : "fill-gray-500 dark:fill-zinc-300";

                    return (
                      <g
                        key={seat.id}
                        transform={`rotate(${angle} ${FAN.cx} ${FAN.cy})`}
                        onClick={() => !unavailable && onToggle(rowIndex, seatIndex)}
                        className={unavailable ? "cursor-not-allowed" : "cursor-pointer"}
                        role="button"
                        aria-label={`Seat ${seat.id}, ${seat.status}`}
                      >
                        {/* Backrest, then the seat pad — reads as a stadium seat. */}
                        <rect
                          x={FAN.cx - seatWidth / 2}
                          y={FAN.cy - radius - seatHeight / 2}
                          width={seatWidth}
                          height={6}
                          rx={3}
                          className={seatClass}
                          strokeWidth={1.5}
                        />
                        <rect
                          x={FAN.cx - seatWidth / 2}
                          y={FAN.cy - radius - seatHeight / 2 + 7}
                          width={seatWidth}
                          height={seatHeight - 7}
                          rx={5}
                          className={seatClass}
                          strokeWidth={1.5}
                        />
                        <text
                          x={FAN.cx}
                          y={FAN.cy - radius + 5}
                          textAnchor="middle"
                          className={`pointer-events-none text-[13px] font-bold ${labelClass}`}
                        >
                          {seat.status === "sold" ? "×" : seat.number}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 px-5 py-4 dark:border-zinc-800">
          <SeatLegend />

          <div className="mt-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400 dark:text-zinc-500">
                {selectedCount} of {ticketLimit} seats
              </p>
              <p className="text-lg font-black text-gray-900 dark:text-gray-50">
                ₹{totalPrice.toLocaleString()}
              </p>
            </div>

            <button
              type="button"
              onClick={onProceed}
              disabled={selectedCount === 0}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-6 py-2.5 text-xs font-bold transition-all ${
                selectedCount > 0
                  ? "cursor-pointer bg-indigo-600 text-white shadow-md hover:bg-indigo-700"
                  : "cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-zinc-800 dark:text-zinc-500"
              }`}
            >
              Review booking
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SeatLegend() {
  const items = [
    { label: "Available", className: "border-gray-300 bg-white dark:border-zinc-600 dark:bg-zinc-800" },
    { label: "Selected", className: "border-indigo-600 bg-indigo-600" },
    { label: "Blocked", className: "border-amber-300 bg-amber-100 dark:border-amber-900 dark:bg-amber-950/50" },
    { label: "Sold", className: "border-gray-300 bg-gray-200 dark:border-zinc-700 dark:bg-zinc-800" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {items.map((item) => (
        <span
          key={item.label}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-500 dark:text-zinc-400"
        >
          <span className={`h-3 w-3 rounded-[3px] border ${item.className}`} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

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

  const booking = useSportBookingStore();
  const setItem = useSportBookingStore((s) => s.setItem);
  const setShow = useSportBookingStore((s) => s.setShow);
  const setSelectedSeats = useSportBookingStore((s) => s.setSeats);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeStandId, setActiveStandId] = useState<string | null>(null);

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

  // Base availability is deterministic; selection is the only mutable state.
  const standLayouts = useMemo(() => {
    const base = buildStandLayouts(match?.prices ?? DEFAULT_PRICES);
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
  }, [match, selectedIds]);

  const selectedSeats = useMemo(
    () =>
      Object.values(standLayouts)
        .flatMap((rows) => rows.flatMap((row) => row.seats))
        .filter((seat) => seat.status === "selected"),
    [standLayouts]
  );

  const occupancyByStand = useMemo(() => {
    return Object.fromEntries(
      Object.entries(standLayouts).map(([standId, rows]) => {
        const seats = rows.flatMap((row) => row.seats);
        return [
          standId,
          {
            total: seats.length,
            available: seats.filter((seat) => seat.status === "available").length,
          },
        ];
      })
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

  if (!match) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center px-5">
        <p className="text-sm text-gray-500 dark:text-zinc-400">
          {matchLoading ? "Loading match..." : matchError || "Match not found"}
        </p>
      </div>
    );
  }

  const activeStand = STANDS.find((stand) => stand.id === activeStandId) ?? null;
  const activeLayout = activeStand ? standLayouts[activeStand.id] : null;

  return (
    <PageTransition>
      <div className="bg-background min-h-screen select-none pb-32 pt-24">
        <div className="mx-auto max-w-4xl space-y-4 px-5">
          <CategoryBackButton onClick={() => router.push(`/sports/${match._id}`)} />

          {/* Header */}
          <div className="text-center">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-indigo-600 dark:text-indigo-400">
              Stadium Map
            </p>
            <h1 className="mt-1.5 text-xl font-black text-gray-900 sm:text-2xl dark:text-gray-50">
              {match.teamA} <span className="font-medium text-gray-400 dark:text-zinc-500">vs</span>{" "}
              {match.teamB}
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
              {match.venue}, {match.city} · Select a stand to choose seats
            </p>
          </div>

          {/* Bowl */}
          <section className={`${CATEGORY_PANEL} p-3 sm:p-5`}>
            <StadiumMap
              occupancyByStand={occupancyByStand}
              activeStandId={activeStandId}
              onSelectStand={setActiveStandId}
            />

            {/* Tier key with prices */}
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-gray-100 pt-4 dark:border-zinc-800">
              {TIERS.map((tier) => (
                <span key={tier.tier} className="inline-flex items-center gap-1.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${tier.swatch}`} />
                  <span className="text-[11px] font-bold text-gray-700 dark:text-zinc-300">
                    {tier.label}
                  </span>
                  <span className="text-[11px] text-gray-500 dark:text-zinc-400">
                    ₹{match.prices[tier.tier].toLocaleString()}
                  </span>
                </span>
              ))}
            </div>
          </section>

          {/* Stand list — a tappable alternative to the map */}
          <section className={`${CATEGORY_PANEL} p-4`}>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400 dark:text-zinc-500">
              Stands
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STANDS.map((stand) => {
                const occupancy = occupancyByStand[stand.id];
                const soldOut = occupancy?.available === 0;
                const tier = TIERS.find((t) => t.tier === stand.tier);
                const picked = selectedSeats.filter((seat) => seat.id.startsWith(stand.code)).length;

                return (
                  <button
                    key={stand.id}
                    type="button"
                    disabled={soldOut}
                    onClick={() => setActiveStandId(stand.id)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                      soldOut
                        ? "cursor-not-allowed border-gray-100 bg-gray-50 opacity-60 dark:border-zinc-800 dark:bg-zinc-800/50"
                        : "cursor-pointer border-gray-200 bg-white hover:border-indigo-400 hover:shadow-sm dark:border-zinc-700 dark:bg-zinc-800/50 dark:hover:border-indigo-500"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-gray-900 dark:text-gray-50">
                        {stand.label}
                      </span>
                      {picked > 0 && (
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[9px] font-bold text-white">
                          {picked}
                        </span>
                      )}
                    </span>
                    <span className={`mt-0.5 block text-[10px] font-bold uppercase tracking-wider ${tier?.text}`}>
                      {tier?.label} · ₹{match.prices[stand.tier].toLocaleString()}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-gray-500 dark:text-zinc-400">
                      {soldOut ? "Sold out" : `${occupancy?.available ?? 0} seats left`}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Sticky summary — lets you proceed after closing a stand */}
        {selectedSeats.length > 0 && (
          <div className="fixed inset-x-0 bottom-16 z-30 border-t border-gray-100 bg-white/95 px-5 py-3 backdrop-blur sm:bottom-0 dark:border-zinc-800 dark:bg-zinc-950/95">
            <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-gray-500 dark:text-zinc-400">
                  {selectedSeats.map((seat) => seat.id).join(", ")}
                </p>
                <p className="text-base font-black text-gray-900 dark:text-gray-50">
                  ₹{totalPrice.toLocaleString()}
                  <span className="ml-1.5 text-[11px] font-medium text-gray-500 dark:text-zinc-400">
                    {selectedSeats.length} of {ticketLimit} seats
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={goToReviewBooking}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:bg-indigo-700"
              >
                <Check size={14} />
                Review booking
              </button>
            </div>
          </div>
        )}

        {activeStand && activeLayout && (
          <StandSeatModal
            stand={activeStand}
            layout={activeLayout}
            price={match.prices[activeStand.tier]}
            selectedCount={selectedSeats.length}
            ticketLimit={ticketLimit}
            totalPrice={totalPrice}
            onClose={() => setActiveStandId(null)}
            onToggle={(rowIndex, seatIndex) => toggleSeat(activeStand.id, rowIndex, seatIndex)}
            onProceed={goToReviewBooking}
          />
        )}
      </div>
    </PageTransition>
  );
}
