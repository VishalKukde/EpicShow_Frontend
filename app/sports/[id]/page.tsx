"use client";

import { DetailSkeleton } from "@/components/ui/Skeleton";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Calendar, ChevronDown, Clock, Crown, MapPin, ScrollText, ShieldCheck, Sparkles, Ticket, Users } from "lucide-react";
import { motion } from "framer-motion";
import PageTransition from "@/app/components/PageTransition";
import { useThemeStore } from "@/store/themeStore";
import {
  isMatchCompleted,
  MATCH_COMPLETED_MESSAGE,
  toSportBookingItem,
  type SportMatch,
} from "@/app/sports/data";
import { getTeamVisual, type TeamVisual } from "@/app/sports/components/teamTheme";
import { fetchSportById } from "@/lib/sportsApi";
import { useSportBookingStore } from "@/store/sportBookingStore";
import {
  SECTION_DISABLED_TITLE,
  SectionBookingBanner,
  useSectionBooking,
} from "@/components/section/SectionBookingGate";
import { toast } from "@/lib/toast";
import SportsComingSoon from "@/components/sports/SportsComingSoon";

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

const TIERS: {
  tier: StandTier;
  label: string;
  blurb: string;
  accent: string;
  ring: string;
  chip: string;
  icon: typeof Crown;
}[] = [
  {
    tier: "vip",
    label: "VIP",
    blurb: "Closest to the action, premium lounge access",
    accent: "from-amber-400 to-orange-500",
    ring: "border-amber-300/60 dark:border-amber-500/30",
    chip: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    icon: Crown,
  },
  {
    tier: "premium",
    label: "Premium",
    blurb: "Elevated views with comfortable seating",
    accent: "from-indigo-500 to-violet-500",
    ring: "border-indigo-200 dark:border-indigo-500/30",
    chip: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300",
    icon: Sparkles,
  },
  {
    tier: "standard",
    label: "Standard",
    blurb: "Great atmosphere at the best value",
    accent: "from-slate-400 to-slate-500",
    ring: "border-gray-200 dark:border-zinc-700",
    chip: "bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-zinc-300",
    icon: Users,
  },
];

/** "2026-12-20" + "07:30 PM" -> Date (local time), or null when unreadable. */
function parseKickoff(date: string, time: string) {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(time.trim());
  if (!match) return null;
  let hours = Number(match[1]) % 12;
  if (/pm/i.test(match[3] || "")) hours += 12;
  if (!match[3]) hours = Number(match[1]);
  const kickoff = new Date(`${date}T00:00:00`);
  kickoff.setHours(hours, Number(match[2]), 0, 0);
  return Number.isNaN(kickoff.getTime()) ? null : kickoff;
}

function useCountdown(target: Date | null) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!target) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => window.clearInterval(timer);
  }, [target]);
  if (!target || now === null) return null;
  const ms = target.getTime() - now;
  if (ms <= 0) return null;
  const minutes = Math.floor(ms / 60_000);
  return { days: Math.floor(minutes / 1440), hours: Math.floor((minutes % 1440) / 60), minutes: minutes % 60 };
}

type TermsGroup = { heading: string; points: string[] };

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

function TeamBadge({ team, teamName }: { team: TeamVisual; teamName: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center text-center">
      <div
        className="flex h-20 w-20 items-center justify-center rounded-[1.6rem] text-xl font-black tracking-wider shadow-[0_18px_40px_rgba(0,0,0,0.45)] ring-4 ring-slate-200 dark:ring-white/15 sm:h-28 sm:w-28 sm:text-3xl"
        style={{ backgroundColor: team.backgroundColor, color: team.color }}
      >
        {team.shortName}
      </div>
      <p className="mt-3 max-w-[9rem] text-sm font-bold leading-tight text-slate-900 dark:text-white sm:max-w-[13rem] sm:text-base">
        {teamName}
      </p>
    </div>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => (
  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-white/45">{children}</span>
);

const GLASS = "rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 backdrop-blur-md dark:bg-white/[0.06] dark:shadow-none dark:ring-white/10";

export default function SportDetailPage() {
  const sportsBooking = useSectionBooking("sports");

  const { id } = useParams();
  const router = useRouter();
  const [match, setMatch] = useState<SportMatch | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [matchLoading, setMatchLoading] = useState(true);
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

  const dark = useThemeStore((st) => st.mode) === "dark";

  // Dark scene: the navbar switches to its light-on-dark look. Light mode keeps the normal navbar.
  useEffect(() => {
    if (!dark) return;
    const root = document.documentElement;
    root.setAttribute("data-over-hero", "");
    return () => root.removeAttribute("data-over-hero");
  }, [dark]);

  const kickoff = useMemo(() => (match ? parseKickoff(match.date, match.time) : null), [match]);
  const countdown = useCountdown(kickoff);

  if (sportsBooking.loaded && !sportsBooking.live) return <SportsComingSoon />;

  if (!match && matchLoading) return <DetailSkeleton />;

  if (!match) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f5fb] px-5 dark:bg-[#070b17]">
        <p className="text-sm text-slate-500 dark:text-white/60">
          {matchError || "Match not found"}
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

  const ctaClasses = `inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold transition-all ${
    canBook
      ? "cursor-pointer bg-indigo-500 text-white hover:bg-indigo-400 active:scale-[0.99]"
      : "cursor-not-allowed bg-slate-200 text-slate-400 dark:bg-white/10 dark:text-white/40"
  }`;

  const meta = [
    { icon: <Calendar className="h-4 w-4" />, label: "Date", value: formatDate(match.date) },
    { icon: <Clock className="h-4 w-4" />, label: "Kick-off", value: match.time },
    { icon: <MapPin className="h-4 w-4" />, label: "Venue", value: `${match.venue}, ${match.city}` },
  ];

  const standsByTier = (tier: StandTier) => STANDS.filter((stand) => stand.tier === tier).map((stand) => stand.code);

  return (
    <PageTransition>
      <div className="relative min-h-screen select-none overflow-hidden bg-[#f3f5fb] pb-28 text-slate-900 dark:bg-[#070b17] dark:text-white sm:pb-16">
        {/* Full-screen scene: team colours as floodlights over a night-sky base */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[820px] opacity-30 dark:opacity-100"
          style={{
            backgroundImage: `radial-gradient(55% 75% at 8% 18%, ${teamA.backgroundColor}7a 0%, transparent 70%), radial-gradient(55% 75% at 92% 18%, ${teamB.backgroundColor}7a 0%, transparent 70%), radial-gradient(40% 40% at 50% 0%, rgba(99,102,241,0.25) 0%, transparent 70%)`,
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 hidden h-[820px] opacity-[0.05] dark:block"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, #fff 0 1px, transparent 1px 72px), repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 72px)",
            maskImage: "linear-gradient(to bottom, #000 40%, transparent)",
          }}
        />

        <div className="relative mx-auto max-w-6xl px-5 pt-24">
          <button
            type="button"
            onClick={() => router.push("/sports")}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-slate-100 dark:bg-white/10 px-4 py-2 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 dark:ring-white/15 backdrop-blur transition hover:bg-slate-50 dark:hover:bg-white/15 dark:text-white"
          >
            ← Back to fixtures
          </button>

          {/* ───── Hero ───── */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="pt-8 sm:pt-12"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="truncate rounded-full bg-slate-100 dark:bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.25em] ring-1 ring-slate-200 dark:ring-white/15 backdrop-blur">
                {match.league} · {match.matchNo}
              </span>
              <span
                className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ring-1 ${
                  matchCompleted ? "bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-white/70 ring-slate-200 dark:ring-white/15" : "bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 ring-emerald-500/30 dark:ring-emerald-300/30"
                }`}
              >
                {matchCompleted ? "Completed" : "● Upcoming"}
              </span>
            </div>

            <div className="mt-9 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:mt-12 sm:gap-10">
              <TeamBadge team={teamA} teamName={match.teamA} />
              <div className="flex flex-col items-center gap-2">
                <span className="text-xs font-black uppercase tracking-[0.4em] text-slate-500 dark:text-white/60">vs</span>
                <span className="h-12 w-px bg-gradient-to-b from-slate-400 dark:from-white/50 to-transparent sm:h-20" />
              </div>
              <TeamBadge team={teamB} teamName={match.teamB} />
            </div>

            {countdown && !matchCompleted && (
              <div className="mt-9 flex flex-col items-center gap-3 sm:mt-12">
                <Label>Kick-off in</Label>
                <div className="flex items-center gap-2 sm:gap-3">
                  {[
                    { value: countdown.days, unit: "Days" },
                    { value: countdown.hours, unit: "Hrs" },
                    { value: countdown.minutes, unit: "Min" },
                  ].map((cell) => (
                    <div key={cell.unit} className="min-w-[4.6rem] rounded-2xl bg-slate-100 dark:bg-white/10 px-3 py-2.5 text-center ring-1 ring-slate-200 dark:ring-white/15 backdrop-blur sm:min-w-[5.6rem]">
                      <p className="text-2xl font-black tabular-nums sm:text-3xl">{String(cell.value).padStart(2, "0")}</p>
                      <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-white/55">{cell.unit}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-9 grid gap-3 sm:mt-12 sm:grid-cols-3">
              {meta.map((cell) => (
                <div key={cell.label} className={`${GLASS} flex items-center gap-3 px-4 py-3.5`}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-white/80">{cell.icon}</span>
                  <div className="min-w-0">
                    <Label>{cell.label}</Label>
                    <p className="truncate text-sm font-semibold">{cell.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.section>

          <div className="mt-5 space-y-3">
            {matchCompleted && (
              <div className="rounded-2xl bg-slate-100 dark:bg-white/10 px-4 py-3 text-sm font-medium text-slate-700 dark:text-white/80 ring-1 ring-slate-200 dark:ring-white/15">{MATCH_COMPLETED_MESSAGE}</div>
            )}
            {!sportsBooking.enabled && <SectionBookingBanner message={sportsBooking.message} />}
          </div>

          <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
            <div className="min-w-0 space-y-6">
              {match.description && (
                <section className={`${GLASS} p-5 sm:p-6`}>
                  <Label>About the match</Label>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-white/75">{match.description}</p>
                </section>
              )}

              {/* ───── Seating & pricing ───── */}
              <section className={`${GLASS} p-5 sm:p-6`}>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 dark:bg-white/10"><Ticket className="h-4 w-4" /></span>
                  <div>
                    <h2 className="text-sm font-bold">Seating &amp; Pricing</h2>
                    <p className="text-[11px] text-slate-500 dark:text-white/50">{STANDS.length} stands · {STAND_ROWS.length} rows · {SEATS_PER_ROW} seats per row</p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {TIERS.map((tier) => {
                    const Icon = tier.icon;
                    return (
                      <div key={tier.tier} className="relative overflow-hidden rounded-2xl bg-white dark:bg-white/[0.06] p-4 ring-1 ring-slate-200 dark:ring-white/10">
                        <span className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${tier.accent}`} />
                        <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg ${tier.accent}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <p className="mt-3 text-sm font-bold">{tier.label}</p>
                        <p className="text-2xl font-black">₹{match.prices[tier.tier].toLocaleString("en-IN")}</p>
                        <p className="mt-1 min-h-[2.2rem] text-[11px] leading-snug text-slate-500 dark:text-white/55">{tier.blurb}</p>
                        <p className="mt-2 flex flex-wrap gap-1">
                          {standsByTier(tier.tier).map((code) => (
                            <span key={code} className="rounded-md bg-slate-100 dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:text-white/80">Stand {code}</span>
                          ))}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <p className="mt-3 text-[11px] text-slate-500 dark:text-white/45">
                  Seat IDs follow {STANDS[0].code}
                  {STAND_ROWS[0]}1. Free users can book 2 seats, Pro members up to 5.
                </p>
              </section>

              {/* ───── Terms ───── */}
              <section className={GLASS}>
                <button
                  type="button"
                  onClick={() => setShowTerms((prev) => !prev)}
                  aria-expanded={showTerms}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left sm:px-6"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 dark:bg-white/10"><ScrollText className="h-4 w-4" /></span>
                    <span>
                      <span className="block text-sm font-bold">Terms &amp; Conditions</span>
                      <span className="block text-[11px] text-slate-500 dark:text-white/50">Entry rules, refunds and venue policy</span>
                    </span>
                  </span>
                  <ChevronDown className={`h-4 w-4 text-slate-500 dark:text-white/50 transition-transform ${showTerms ? "rotate-180" : ""}`} />
                </button>
                {showTerms && (
                  <div className="space-y-4 border-t border-slate-200 dark:border-white/10 px-5 py-4 sm:px-6">
                    {TERMS.map((group) => (
                      <div key={group.heading}>
                        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-300">{group.heading}</p>
                        <ul className="mt-2 space-y-1.5 text-[13px] text-slate-600 dark:text-white/70">
                          {group.points.map((point) => (
                            <li key={point} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400 dark:bg-white/40" />{point}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* ───── Booking card ───── */}
            <aside className={`${GLASS} hidden overflow-hidden lg:sticky lg:top-24 lg:block`}>
              <div className="h-1 bg-gradient-to-r from-indigo-400 via-violet-400 to-fuchsia-400" />
              <div className="p-6">
                <Label>Tickets from</Label>
                <p className="mt-0.5 text-4xl font-black">₹{fromPrice.toLocaleString("en-IN")}</p>
                <p className="text-[11px] text-slate-500 dark:text-white/50">per seat, taxes included</p>

                <ul className="mt-5 space-y-2.5 border-t border-slate-200 dark:border-white/10 pt-4">
                  {TIERS.map((tier) => (
                    <li key={tier.tier} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-slate-600 dark:text-white/70">
                        <span className={`h-2 w-2 rounded-full bg-gradient-to-br ${tier.accent}`} />
                        {tier.label}
                      </span>
                      <span className="font-bold">₹{match.prices[tier.tier].toLocaleString("en-IN")}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={handleProceed}
                  disabled={!canBook}
                  title={matchCompleted ? MATCH_COMPLETED_MESSAGE : sportsBooking.enabled ? undefined : SECTION_DISABLED_TITLE}
                  className={`mt-6 ${ctaClasses}`}
                >
                  <Ticket className="h-4 w-4" />
                  {ctaLabel}
                </button>

                <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-white/50">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  Secure checkout · Pay with wallet, UPI or card
                </p>
              </div>
            </aside>
          </div>

        </div>

        {/* Mobile booking bar */}
        <div className="fixed inset-x-0 bottom-16 z-20 flex items-center gap-4 border-t border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#070b17]/95 px-5 py-3 backdrop-blur lg:hidden">
          <div className="shrink-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-white/45">From</p>
            <p className="text-lg font-black leading-none">₹{fromPrice.toLocaleString("en-IN")}</p>
          </div>
          <button type="button" onClick={handleProceed} disabled={!canBook} className={ctaClasses}>
            {ctaLabel}
          </button>
        </div>
      </div>
    </PageTransition>
  );
}
