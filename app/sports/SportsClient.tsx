"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Calendar,
  Filter,
  MapPin,
  Ticket,
  Trophy,
  Users2,
} from "lucide-react";
import PageTransition from "../components/PageTransition";
import { useThemeStore } from "@/store/themeStore";
import { useSectionStore } from "@/store/sectionStore";
import SportsComingSoon from "@/components/sports/SportsComingSoon";
import SportsHero, { isSportsHeroStyle } from "./components/SportsHero";
import { SectionBookingBanner, useSectionBooking } from "@/components/section/SectionBookingGate";
import {
  CategoryFilterModal,
  CategoryFilterSection,
  CategoryOptionChip,
} from "../components/category/CategoryControls";
import DateFilterSection from "../components/category/DateFilterSection";
import { getTeamVisual } from "./components/teamTheme";
import { fetchSports } from "@/lib/sportsApi";
import { hasMatchStarted, isMatchCompleted, type SportMatch } from "@/app/sports/data";

const GLASS = "rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 backdrop-blur-md dark:bg-white/[0.06] dark:shadow-none dark:ring-white/10";

const kickoffOf = (match: SportMatch) => {
  const parts = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(match.time.trim());
  const date = new Date(`${match.date}T00:00:00`);
  if (parts) {
    let hours = Number(parts[1]) % 12;
    if (/pm/i.test(parts[3] || "")) hours += 12;
    if (!parts[3]) hours = Number(parts[1]);
    date.setHours(hours, Number(parts[2]), 0, 0);
  }
  return Number.isNaN(date.getTime()) ? null : date;
};

const byKickoff = (a: SportMatch, b: SportMatch) =>
  (kickoffOf(a)?.getTime() ?? 0) - (kickoffOf(b)?.getTime() ?? 0);

const dayLabel = (date: string) =>
  new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "2-digit", month: "short" }).format(
    new Date(`${date}T00:00:00`)
  );

const monthLabel = (date: string) =>
  new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(`${date}T00:00:00`));

const startingPrice = (match: SportMatch) => Math.min(...Object.values(match.prices));

function TeamTile({ team, size = "md" }: { team: string; size?: "md" | "lg" }) {
  const visual = getTeamVisual(team);
  return (
    <span
      className={`flex shrink-0 items-center justify-center font-black tracking-wider shadow-[0_10px_24px_rgba(0,0,0,0.4)] ring-2 ring-slate-200 dark:ring-white/15 ${
        size === "lg" ? "h-20 w-20 rounded-[1.5rem] text-xl sm:h-24 sm:w-24 sm:text-2xl" : "h-10 w-10 rounded-xl text-[11px] sm:h-12 sm:w-12 sm:rounded-2xl sm:text-xs"
      }`}
      style={{ backgroundColor: visual.backgroundColor, color: visual.color }}
      title={team}
    >
      {visual.shortName}
    </span>
  );
}

function MatchCard({ match }: { match: SportMatch }) {
  const a = getTeamVisual(match.teamA);
  const b = getTeamVisual(match.teamB);
  const done = isMatchCompleted(match.date);

  return (
    <Link
      href={`/sports/${match._id}`}
      className="group relative block overflow-hidden rounded-2xl sm:rounded-3xl bg-white dark:bg-white/[0.05] shadow-sm ring-1 ring-slate-200 dark:ring-white/10 transition duration-300 hover:-translate-y-0.5 hover:bg-slate-50 dark:hover:bg-white/[0.09] hover:ring-indigo-200 dark:hover:ring-white/25 hover:shadow-xl dark:shadow-none dark:hover:shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
    >
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-1"
        style={{ backgroundImage: `linear-gradient(90deg, ${a.backgroundColor}, ${b.backgroundColor})` }}
      />
      <div
        aria-hidden
        className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          backgroundImage: `radial-gradient(50% 80% at 0% 0%, ${a.backgroundColor}30 0%, transparent 70%), radial-gradient(50% 80% at 100% 0%, ${b.backgroundColor}30 0%, transparent 70%)`,
        }}
      />

      <div className="relative p-3.5 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-white/50">
            {match.league} · {match.matchNo}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ring-1 ${
              done ? "bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-white/55 ring-slate-200 dark:ring-white/15" : "bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 ring-emerald-500/30 dark:ring-emerald-300/30"
            }`}
          >
            {done ? "Completed" : "Upcoming"}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:mt-4">
          <div className="flex min-w-0 flex-col items-center text-center">
            <TeamTile team={match.teamA} />
            <p className="mt-1.5 w-full truncate text-[11px] font-semibold text-slate-800 dark:text-white/85 sm:mt-2 sm:text-xs">{match.teamA}</p>
          </div>
          <span className="text-[10px] font-black tracking-[0.3em] text-slate-400 dark:text-white/40">VS</span>
          <div className="flex min-w-0 flex-col items-center text-center">
            <TeamTile team={match.teamB} />
            <p className="mt-1.5 w-full truncate text-[11px] font-semibold text-slate-800 dark:text-white/85 sm:mt-2 sm:text-xs">{match.teamB}</p>
          </div>
        </div>

        <div className="mt-3 space-y-1 border-t border-slate-200 dark:border-white/10 pt-3 text-[11px] sm:mt-4 sm:space-y-1.5 sm:pt-4 sm:text-xs text-slate-600 dark:text-white/70">
          <p className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5 text-slate-400 dark:text-white/40" />{dayLabel(match.date)} · {match.time}</p>
          <p className="flex items-center gap-2 truncate"><MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-white/40" /><span className="truncate">{match.venue}, {match.city}</span></p>
        </div>

        <div className="mt-3 flex items-center justify-between sm:mt-4">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400 dark:text-white/40">From</p>
            <p className="text-base font-black leading-tight sm:text-lg">₹{startingPrice(match).toLocaleString("en-IN")}</p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition sm:px-4 sm:py-2 ${
              done
                ? "bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-white/60 group-hover:bg-slate-50 dark:group-hover:bg-white/15"
                : "bg-indigo-600 text-white group-hover:bg-indigo-500 dark:bg-indigo-500 dark:group-hover:bg-indigo-400"
            }`}
          >
            <Ticket className="h-3.5 w-3.5" />
            {done ? "View match" : "Book now"}
          </span>
        </div>
      </div>
    </Link>
  );
}

function CardSkeleton() {
  return <div className="h-[215px] animate-pulse rounded-2xl sm:h-[330px] sm:rounded-3xl bg-white dark:bg-white/[0.06] ring-1 ring-slate-200 dark:ring-white/10" />;
}

export default function SportsClient({ initial }: { initial?: SportMatch[] }) {
  const sportsBooking = useSectionBooking("sports");
  const router = useRouter();

  const [matches, setMatches] = useState<SportMatch[]>(() => (initial ? initial.filter((match) => !hasMatchStarted(match.date, match.time)) : []));
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const dark = useThemeStore((st) => st.mode) === "dark";

  // Dark scene: the navbar switches to its light-on-dark look. Light mode keeps the normal navbar.
  useEffect(() => {
    if (!dark) return;
    const root = document.documentElement;
    root.setAttribute("data-over-hero", "");
    return () => root.removeAttribute("data-over-hero");
  }, [dark]);

  useEffect(() => {
    if (initial) return;
    let active = true;
    fetchSports()
      .then((data) => {
        // Matches whose kick-off time has passed stay off the public list; admins reschedule them from the admin panel
        if (active) setMatches(data.filter((match) => !hasMatchStarted(match.date, match.time)));
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load sports");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the server data is only a starting value
  }, []);

  const teamOptions = useMemo(() => {
    const unique = new Set<string>();
    matches.forEach((match) => {
      unique.add(match.teamA);
      unique.add(match.teamB);
    });
    return Array.from(unique).sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
  }, [matches]);

  const cityOptions = useMemo(
    () => Array.from(new Set(matches.map((match) => match.city).filter(Boolean))).sort(),
    [matches]
  );

  const filteredMatches = useMemo(
    () =>
      matches
        .filter((match) => {
          if (selectedTeams.length > 0 && !selectedTeams.includes(match.teamA) && !selectedTeams.includes(match.teamB)) return false;
          if (selectedCities.length > 0 && !selectedCities.includes(match.city)) return false;
          if (selectedDate && match.date !== selectedDate) return false;
          return true;
        })
        .sort(byKickoff),
    [matches, selectedTeams, selectedCities, selectedDate]
  );

  const upcomingMatches = useMemo(() => [...matches].sort(byKickoff), [matches]);
  const featured = upcomingMatches[0] ?? null;
  const activeFilterCount = selectedTeams.length + selectedCities.length + (selectedDate ? 1 : 0);

  // Grouped by month so a long season stays easy to scan
  const groups = useMemo(() => {
    const map = new Map<string, SportMatch[]>();
    filteredMatches.forEach((match) => {
      const key = monthLabel(match.date);
      map.set(key, [...(map.get(key) ?? []), match]);
    });
    return Array.from(map.entries());
  }, [filteredMatches]);

  const sectionsLoaded = useSectionStore((st) => st.loaded);
  const heroSetting = useSectionStore((st) => st.sections.sports.heroStyle);
  const heroStyle = isSportsHeroStyle(heroSetting) ? heroSetting : "stadium";
  const fullBleed = heroStyle === "floodlights" || heroStyle === "scoreboard";

  const leagues = Array.from(new Set(matches.map((m) => m.league))).filter(Boolean);
  const stats = [
    { label: "Matches", value: matches.length },
    { label: "Teams", value: teamOptions.length },
    { label: "Cities", value: cityOptions.length },
    { label: "Upcoming", value: upcomingMatches.length },
  ];

  const toggle = (list: string[], setList: (next: string[]) => void, value: string) =>
    setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

  const resetFilters = () => {
    setSelectedTeams([]);
    setSelectedCities([]);
    setSelectedDate("");
  };

  const heroA = featured ? getTeamVisual(featured.teamA).backgroundColor : "#004BA0";
  const heroB = featured ? getTeamVisual(featured.teamB).backgroundColor : "#F9D423";

  // Wait for the admin-chosen hero before drawing anything. Otherwise the default hero shows first,
  // then the page jumps when the real (full-screen) hero arrives and pushes the matches down.
  if (!sectionsLoaded) {
    return <div className="min-h-screen bg-[#f3f5fb] dark:bg-[#070b17]" aria-busy="true" />;
  }

  if (!sportsBooking.live) return <SportsComingSoon />;

  return (
    <PageTransition>
      <div className="relative min-h-screen select-none overflow-hidden bg-[#f3f5fb] pb-24 text-slate-900 dark:bg-[#070b17] dark:text-white">
        {/* Night-sky scene lit by the next match's team colours */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[900px] opacity-30 dark:opacity-100"
          style={{
            backgroundImage: `radial-gradient(55% 70% at 5% 15%, ${heroA}70 0%, transparent 70%), radial-gradient(55% 70% at 95% 15%, ${heroB}70 0%, transparent 70%), radial-gradient(45% 40% at 50% 0%, rgba(99,102,241,0.28) 0%, transparent 70%)`,
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 hidden h-[900px] opacity-[0.05] dark:block"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, #fff 0 1px, transparent 1px 72px), repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 72px)",
            maskImage: "linear-gradient(to bottom, #000 40%, transparent)",
          }}
        />

        {/* Full-screen hero: fills the viewport, the navbar sits on top of it */}
        {fullBleed && (
          <section className="relative w-full">
            <SportsHero style={heroStyle} league={leagues[0] ?? "IPL"} stats={stats} loading={loading} fullScreen />
          </section>
        )}

        <div className={`relative mx-auto max-w-6xl px-5 ${fullBleed ? "pt-10" : "pt-24"}`}>
          {!fullBleed && <SportsHero style={heroStyle} league={leagues[0] ?? "IPL"} stats={stats} loading={loading} />}

          {error && (
            <div className="mt-6 rounded-2xl bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-200 ring-1 ring-rose-400/30">{error}</div>
          )}
          {!sportsBooking.enabled && (
            <div className="mt-6">
              <SectionBookingBanner message={sportsBooking.message} />
            </div>
          )}

          {/* ───── Controls ───── */}
          <button
            type="button"
            onClick={() => router.replace("/")}
            aria-label="Home"
            className="mt-5 inline-flex h-9 w-9 cursor-pointer items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold sm:mt-8 sm:h-auto sm:w-auto sm:px-4 sm:py-2 text-slate-800 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 dark:bg-white/10 dark:text-white dark:shadow-none dark:ring-white/15 dark:hover:bg-white/15"
          >
            <span aria-hidden>←</span>
            <span className="hidden sm:inline">Home</span>
          </button>

          <div className="sticky top-16 z-30 mt-3 -mx-5 bg-[#f3f5fb]/85 px-5 py-4 dark:bg-[#070b17]/80 backdrop-blur-xl sm:top-[4.5rem]">
            {/* Team quick filters and the Filters button share one line */}
            <div className="flex items-center gap-3">
              {teamOptions.length > 0 && (
                <div className="flex min-w-0 flex-1 gap-2.5 overflow-x-auto px-0.5 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {teamOptions.map((team) => {
                    const visual = getTeamVisual(team);
                    const active = selectedTeams.includes(team);
                    return (
                      <button
                        key={team}
                        type="button"
                        onClick={() => toggle(selectedTeams, setSelectedTeams, team)}
                        title={team}
                        className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full py-1 pl-1 pr-3 text-xs font-bold ring-1 transition ${
                          active ? "bg-indigo-600 text-white ring-indigo-600 dark:bg-white dark:text-slate-900 dark:ring-white" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50 dark:bg-white/[0.06] dark:text-white/80 dark:ring-white/10 dark:hover:bg-slate-50 dark:hover:bg-white/10"
                        }`}
                      >
                        <span
                          className="flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[9px] font-black"
                          style={{ backgroundColor: visual.backgroundColor, color: visual.color }}
                        >
                          {visual.shortName}
                        </span>
                        {visual.shortName}
                      </button>
                    );
                  })}
                  {activeFilterCount > 0 && (
                    <button type="button" onClick={resetFilters} className="shrink-0 cursor-pointer px-3 text-xs font-bold text-indigo-600 dark:text-indigo-300 hover:text-indigo-700 dark:hover:text-indigo-200">
                      Clear all
                    </button>
                  )}
                </div>
              )}
              {teamOptions.length === 0 && <span className="flex-1" />}
                  <button
                    type="button"
                    onClick={() => setIsFilterModalOpen(true)}
                    aria-label="Filters"
                    className="relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-white dark:bg-white/[0.07] text-xs font-bold ring-1 sm:h-auto sm:w-auto sm:rounded-2xl sm:px-4 sm:py-2.5 ring-slate-200 dark:ring-white/10 transition hover:bg-slate-50 dark:hover:bg-white/[0.12]"
                  >
                    <Filter className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Filters</span>
                    {activeFilterCount > 0 && (
                      <span className="absolute -right-1 -top-1 rounded-full bg-indigo-500 px-1.5 py-0.5 text-[10px] leading-none text-white sm:static sm:text-inherit">{activeFilterCount}</span>
                    )}
                  </button>
            </div>
          </div>

          {/* ───── Matches ───── */}
          <div className="mt-4 space-y-9">
            {loading ? (
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <CardSkeleton key={i} />
                ))}
              </div>
            ) : groups.length > 0 ? (
              groups.map(([month, items]) => (
                <section key={month}>
                  <div className="mb-3 flex items-center gap-3 sm:mb-4">
                    <h2 className="text-lg font-black sm:text-xl">{month}</h2>
                    <span className="rounded-full bg-slate-100 dark:bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-slate-500 dark:text-white/60">
                      {items.length} {items.length === 1 ? "match" : "matches"}
                    </span>
                    <span className="h-px flex-1 bg-gradient-to-r from-slate-300 dark:from-white/20 to-transparent" />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                    {items.map((match, index) => (
                      <motion.div
                        key={match._id}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: Math.min(index, 8) * 0.05 }}
                      >
                        <MatchCard match={match} />
                      </motion.div>
                    ))}
                  </div>
                </section>
              ))
            ) : (
              <div className={`${GLASS} flex flex-col items-center px-6 py-14 text-center`}>
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-white/10">
                  <Trophy className="h-6 w-6 text-amber-500 dark:text-amber-300" />
                </span>
                <h3 className="mt-4 text-lg font-black">No matches found</h3>
                <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-white/55">
                  No fixtures match the selected filters. Try a different team, city or date.
                </p>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      resetFilters();
                    }}
                    className="mt-5 cursor-pointer rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white dark:bg-white dark:text-slate-900"
                  >
                    Show all matches
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <CategoryFilterModal
          open={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          title="Filter Matches"
          icon={<Users2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />}
          onReset={resetFilters}
          resetLabel="Reset Filters"
          applyLabel={`Apply Filters (${filteredMatches.length})`}
        >
          {cityOptions.length > 0 && (
            <CategoryFilterSection title="Select Cities">
              <div className="custom-scrollbar flex max-h-40 flex-wrap gap-2 overflow-y-auto pr-1">
                {cityOptions.map((city) => (
                  <CategoryOptionChip
                    key={city}
                    label={city}
                    selected={selectedCities.includes(city)}
                    onClick={() => toggle(selectedCities, setSelectedCities, city)}
                  />
                ))}
              </div>
            </CategoryFilterSection>
          )}

          <DateFilterSection value={selectedDate} onChange={setSelectedDate} />
        </CategoryFilterModal>
      </div>
    </PageTransition>
  );
}
