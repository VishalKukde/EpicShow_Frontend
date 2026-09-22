"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Calendar, Clock, MapPin, ScrollText, Ticket } from "lucide-react";
import { motion } from "framer-motion";
import PageTransition from "@/app/components/PageTransition";
import {
  isMatchCompleted,
  MATCH_COMPLETED_MESSAGE,
  toSportBookingItem,
  type SportMatch,
} from "@/app/sports/data";
import { getTeamVisual, type TeamVisual } from "@/app/sports/components/teamTheme";
import { CATEGORY_PANEL } from "@/app/components/category/CategoryCard";
import { CategoryBackButton } from "@/app/components/category/CategoryControls";
import {
  CategoryLabel,
  CategorySection,
  CategoryTerms,
  type TermsGroup,
} from "@/app/components/category/CategorySection";
import { fetchSportById } from "@/lib/sportsApi";
import { useSportBookingStore } from "@/store/sportBookingStore";
import {
  SECTION_DISABLED_TITLE,
  SectionBookingBanner,
  useSectionBooking,
} from "@/components/section/SectionBookingGate";
import { toast } from "@/lib/toast";

type StandTier = "vip" | "premium" | "standard";

const STANDS: { code: string; label: string; tier: StandTier }[] = [
  { code: "A", label: "Stand A", tier: "premium" },
  { code: "B", label: "Stand B", tier: "vip" },
  { code: "C", label: "Stand C", tier: "standard" },
  { code: "D", label: "Stand D", tier: "standard" },
  { code: "E", label: "Stand E", tier: "premium" },
  { code: "F", label: "Stand F", tier: "vip" },
  { code: "G", label: "Stand G", tier: "standard" },
  { code: "H", label: "Stand H", tier: "standard" },
];

const STAND_ROWS = ["A", "B", "C", "D"];
const SEATS_PER_ROW = 20;

const TIER_ACCENT: Record<StandTier, string> = {
  vip: "text-amber-600 dark:text-amber-400",
  premium: "text-indigo-600 dark:text-indigo-400",
  standard: "text-gray-500 dark:text-zinc-400",
};

const TIER_DOT: Record<StandTier, string> = {
  vip: "bg-amber-500",
  premium: "bg-indigo-500",
  standard: "bg-gray-300 dark:bg-zinc-600",
};

const TERMS: TermsGroup[] = [
  {
    heading: "Entry",
    points: [
      "Gates open 90 minutes before the scheduled start time.",
      "Carry a valid government photo ID matching the name on the booking.",
      "Each ticket admits one person; children aged 5 and above need their own ticket.",
      "Outside food, beverages, bottles and professional cameras are not permitted.",
    ],
  },
  {
    heading: "Tickets & refunds",
    points: [
      "Tickets once booked cannot be cancelled, exchanged or transferred.",
      "Seat allocation is final once the booking is confirmed.",
      "If a match is abandoned or rescheduled, refunds follow the organiser's policy.",
    ],
  },
  {
    heading: "At the venue",
    points: [
      "Start times may change due to weather or broadcast requirements.",
      "The venue reserves the right to refuse entry or conduct security checks.",
    ],
  },
];

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));

function TeamChip({ team, teamName }: { team: TeamVisual; teamName: string }) {
  return (
    <span
      className="inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-black tracking-[0.1em]"
      style={{ backgroundColor: team.backgroundColor, color: team.color }}
    >
      {team.shortName}
      <span className="sr-only">{teamName}</span>
    </span>
  );
}

export default function SportDetailPage() {
  const sportsBooking = useSectionBooking("sports");

  const { id } = useParams();
  const router = useRouter();
  const [match, setMatch] = useState<SportMatch | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [matchLoading, setMatchLoading] = useState(true);
  const [showDetails, setShowDetails] = useState(true);
  const [showTerms, setShowTerms] = useState(false);
  const setItem = useSportBookingStore((s) => s.setItem);
  const setShow = useSportBookingStore((s) => s.setShow);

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

  if (!match) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center px-5">
        <p className="text-sm text-gray-500 dark:text-zinc-400">
          {matchLoading ? "Loading match..." : matchError || "Match not found"}
        </p>
      </div>
    );
  }

  const teamA = getTeamVisual(match.teamA);
  const teamB = getTeamVisual(match.teamB);
  const matchCompleted = isMatchCompleted(match.date);
  const canBook = sportsBooking.enabled && !matchCompleted;
  const fromPrice = Math.min(...STANDS.map((stand) => match.prices[stand.tier]));

  const ctaLabel = matchCompleted
    ? "Booking closed"
    : sportsBooking.enabled
      ? "Proceed to Seats"
      : "Booking opens soon";

  const handleProceed = () => {
    if (matchCompleted) {
      toast.warning(MATCH_COMPLETED_MESSAGE, "Booking closed");
      return;
    }

    if (!sportsBooking.enabled) {
      toast.warning(sportsBooking.message, SECTION_DISABLED_TITLE);
      return;
    }

    setItem("sport", toSportBookingItem(match));
    setShow(match.venueId, match.venue, match.date, match.time);
    router.push(`/sports/${match._id}/seat-layout`);
  };

  const ctaClasses = `inline-flex items-center justify-center rounded-xl px-6 py-2.5 text-xs font-bold transition-all ${
    canBook
      ? "cursor-pointer bg-indigo-600 text-white shadow-md hover:bg-indigo-700"
      : "cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-zinc-800 dark:text-zinc-500"
  }`;

  const meta = [
    { icon: <Calendar className="h-3.5 w-3.5" />, label: "Date", value: formatDate(match.date) },
    { icon: <Clock className="h-3.5 w-3.5" />, label: "Time", value: match.time },
    {
      icon: <MapPin className="h-3.5 w-3.5" />,
      label: "Venue",
      value: `${match.venue}, ${match.city}`,
    },
  ];

  return (
    <PageTransition>
      <div className="bg-background min-h-screen select-none pb-28 pt-24 sm:pb-16">
        <div className="mx-auto max-w-4xl space-y-4 px-5">
          <CategoryBackButton onClick={() => router.push("/sports")} />

          {/* ───── Fixture header ───── */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className={`${CATEGORY_PANEL} overflow-hidden`}
          >
            {/* A single hairline of the two team colours — the only colour flourish. */}
            <div
              className="h-1"
              style={{
                backgroundImage: `linear-gradient(90deg, ${teamA.backgroundColor} 0%, ${teamB.backgroundColor} 100%)`,
              }}
            />

            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-[10px] font-bold uppercase tracking-[0.22em] text-indigo-600 dark:text-indigo-400">
                  {match.league} · {match.matchNo}
                </span>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    matchCompleted
                      ? "border-gray-200 bg-gray-50 text-gray-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400"
                      : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                  }`}
                >
                  {matchCompleted ? "Completed" : "Upcoming"}
                </span>
              </div>

              <div className="mt-3.5 flex items-center gap-2">
                <TeamChip team={teamA} teamName={match.teamA} />
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400 dark:text-zinc-500">
                  vs
                </span>
                <TeamChip team={teamB} teamName={match.teamB} />
              </div>

              <h1 className="mt-2.5 text-xl font-black leading-tight text-gray-900 sm:text-2xl dark:text-gray-50">
                {match.teamA}{" "}
                <span className="font-medium text-gray-400 dark:text-zinc-500">vs</span>{" "}
                {match.teamB}
              </h1>

              {match.description && (
                <p className="mt-2 line-clamp-2 text-sm text-gray-500 dark:text-zinc-400">
                  {match.description}
                </p>
              )}

              {/* Meta strip */}
              <div className="mt-5 grid gap-px overflow-hidden rounded-2xl border border-gray-100 bg-gray-100 sm:grid-cols-3 dark:border-zinc-800 dark:bg-zinc-800">
                {meta.map((cell) => (
                  <div key={cell.label} className="bg-white px-4 py-3 dark:bg-zinc-900">
                    <div className="flex items-center gap-1.5 text-gray-400 dark:text-zinc-500">
                      {cell.icon}
                      <CategoryLabel>{cell.label}</CategoryLabel>
                    </div>
                    <p className="mt-1 truncate text-sm font-bold text-gray-900 dark:text-gray-50">
                      {cell.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Booking bar */}
            <div className="flex items-center justify-between gap-4 border-t border-gray-100 px-5 py-4 sm:px-6 dark:border-zinc-800">
              <div className="min-w-0">
                <CategoryLabel>Tickets from</CategoryLabel>
                <p className="text-lg font-black text-gray-900 dark:text-gray-50">
                  ₹{fromPrice.toLocaleString()}
                </p>
              </div>

              <button
                type="button"
                onClick={handleProceed}
                disabled={!canBook}
                title={
                  matchCompleted
                    ? MATCH_COMPLETED_MESSAGE
                    : sportsBooking.enabled
                      ? undefined
                      : SECTION_DISABLED_TITLE
                }
                className={`hidden sm:inline-flex ${ctaClasses}`}
              >
                {ctaLabel}
              </button>
            </div>
          </motion.section>

          {matchCompleted && (
            <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-medium text-gray-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              {MATCH_COMPLETED_MESSAGE}
            </div>
          )}

          {!sportsBooking.enabled && <SectionBookingBanner message={sportsBooking.message} />}

          {/* ───── Stand pricing ───── */}
          <CategorySection
            icon={<Ticket className="h-4 w-4" />}
            title="Seating & Pricing"
            caption={`${STANDS.length} stands · ${STAND_ROWS.length} rows · ${SEATS_PER_ROW} seats per row`}
            open={showDetails}
            onToggle={() => setShowDetails((prev) => !prev)}
          >
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {STANDS.map((stand) => (
                <div
                  key={stand.code}
                  className="rounded-xl border border-gray-100 bg-gray-50 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-800/50"
                >
                  <div className="flex items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${TIER_DOT[stand.tier]}`} />
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${TIER_ACCENT[stand.tier]}`}
                    >
                      {stand.tier}
                    </span>
                  </div>
                  <p className="mt-1 text-base font-black text-gray-900 dark:text-gray-50">
                    ₹{match.prices[stand.tier].toLocaleString()}
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-zinc-400">{stand.label}</p>
                </div>
              ))}
            </div>

            <p className="mt-3 text-[11px] text-gray-500 dark:text-zinc-400">
              Seat IDs follow {STANDS[0].code}
              {STAND_ROWS[0]}1. Free users can book 2 seats, Pro members up to 5.
            </p>
          </CategorySection>

          {/* ───── Terms & conditions ───── */}
          <CategorySection
            icon={<ScrollText className="h-4 w-4" />}
            title="Terms & Conditions"
            caption="Entry rules, refunds and venue policy"
            open={showTerms}
            onToggle={() => setShowTerms((prev) => !prev)}
          >
            <CategoryTerms groups={TERMS} />
          </CategorySection>
        </div>

        {/* Mobile booking bar */}
        <div className="fixed inset-x-0 bottom-16 z-20 border-t border-gray-100 bg-white/95 px-5 py-3 backdrop-blur sm:hidden dark:border-zinc-800 dark:bg-zinc-950/95">
          <button
            type="button"
            onClick={handleProceed}
            disabled={!canBook}
            className={`w-full ${ctaClasses}`}
          >
            {ctaLabel}
          </button>
        </div>
      </div>
    </PageTransition>
  );
}
