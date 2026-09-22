"use client";

import { useEffect, useMemo, useState } from "react";
import { SectionBookingBanner, useSectionBooking } from "@/components/section/SectionBookingGate";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { CalendarClock, CheckCircle2, Filter, Sparkles, Users2 } from "lucide-react";
import PageTransition from "../components/PageTransition";
import CategoryHero from "../components/CategoryHero";
import {
  CategoryActionBar,
  CategoryActionGroup,
  CategoryBackButton,
  CategoryChip,
  CategoryChipRow,
  CategoryFilterButton,
  CategoryFilterModal,
  CategoryFilterSection,
  CategoryOptionChip,
} from "../components/category/CategoryControls";
import {
  CategoryCardSkeleton,
  CategoryEmptyState,
  CategoryGrid,
} from "../components/category/CategoryCard";
import SportMatchCard from "./components/SportMatchCard";
import { fetchSports } from "@/lib/sportsApi";
import { isMatchCompleted, type SportMatch } from "@/app/sports/data";

type StatusFilter = "ALL" | "UPCOMING" | "COMPLETED";

export default function SportsPage() {
  const sportsBooking = useSectionBooking("sports");
  const router = useRouter();

  const [matches, setMatches] = useState<SportMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("UPCOMING");
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetchSports()
      .then((data) => {
        if (!active) return;
        setMatches(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load sports");
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const teamOptions = useMemo(() => {
    const uniqueTeams = new Set<string>();
    matches.forEach((match) => {
      uniqueTeams.add(match.teamA);
      uniqueTeams.add(match.teamB);
    });
    return Array.from(uniqueTeams).sort((a, b) =>
      a.localeCompare(b, "en", { sensitivity: "base" })
    );
  }, [matches]);

  const filteredMatches = useMemo(() => {
    return matches.filter((match) => {
      const upcoming = !isMatchCompleted(match.date);
      if (statusFilter === "UPCOMING" && !upcoming) return false;
      if (statusFilter === "COMPLETED" && upcoming) return false;

      if (selectedTeams.length > 0) {
        if (!selectedTeams.includes(match.teamA) && !selectedTeams.includes(match.teamB)) {
          return false;
        }
      }

      return true;
    });
  }, [matches, statusFilter, selectedTeams]);

  const activeFilterCount = selectedTeams.length;

  const toggleTeam = (team: string) => {
    setSelectedTeams((prev) =>
      prev.includes(team) ? prev.filter((t) => t !== team) : [...prev, team]
    );
  };

  return (
    <PageTransition>
      <div className="bg-background min-h-screen select-none pb-12">
        <CategoryHero
          title="Sports"
          subtitle="Live cricket action with premium stadium seating"
        />

        {error && (
          <div className="max-w-7xl mx-auto px-5 mb-6">
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          </div>
        )}

        {!sportsBooking.enabled && (
          <div className="max-w-7xl mx-auto px-5 mb-6">
            <SectionBookingBanner message={sportsBooking.message} />
          </div>
        )}

        {/* Top Action Bar: Back Button, Status Chips & Filter Button */}
        <CategoryActionBar>
          <CategoryActionGroup>
            <CategoryBackButton onClick={() => router.replace("/")} />

            <CategoryChipRow>
              <CategoryChip
                active={statusFilter === "ALL"}
                accent="indigo"
                icon={<Sparkles size={14} />}
                label="All Matches"
                onClick={() => setStatusFilter("ALL")}
              />
              <CategoryChip
                active={statusFilter === "UPCOMING"}
                accent="emerald"
                icon={<CalendarClock size={14} />}
                label="Upcoming"
                onClick={() => setStatusFilter("UPCOMING")}
              />
              <CategoryChip
                active={statusFilter === "COMPLETED"}
                accent="amber"
                icon={<CheckCircle2 size={14} />}
                label="Completed"
                onClick={() => setStatusFilter("COMPLETED")}
              />
            </CategoryChipRow>
          </CategoryActionGroup>

          <CategoryFilterButton
            label="Team Filter"
            count={activeFilterCount}
            icon={<Filter size={16} />}
            onClick={() => setIsFilterModalOpen(true)}
          />
        </CategoryActionBar>

        {/* 🏏 MATCH GRID */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
        >
          <CategoryGrid columns="compact">
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <CategoryCardSkeleton key={i} className="h-[120px]" />
              ))
            ) : filteredMatches.length > 0 ? (
              filteredMatches.map((match, index) => (
                <motion.div
                  key={match._id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: index * 0.05 }}
                >
                  <SportMatchCard match={match} />
                </motion.div>
              ))
            ) : (
              <CategoryEmptyState
                title="No Matches Found"
                message="No fixtures match the selected filters. Try a different team or status."
              />
            )}
          </CategoryGrid>
        </motion.div>

        {/* 🎛️ FILTER MODAL (Teams Only) */}
        <CategoryFilterModal
          open={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          title="Filter by Team"
          icon={<Users2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />}
          onReset={() => setSelectedTeams([])}
          resetLabel="Reset Teams"
          applyLabel={`Apply Filters (${filteredMatches.length})`}
        >
          {teamOptions.length > 0 ? (
            <CategoryFilterSection
              title="Select Teams"
              hint={
                selectedTeams.length > 0 ? (
                  <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    {selectedTeams.length} selected
                  </span>
                ) : undefined
              }
            >
              <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                {teamOptions.map((team) => (
                  <CategoryOptionChip
                    key={team}
                    label={team}
                    selected={selectedTeams.includes(team)}
                    onClick={() => toggleTeam(team)}
                  />
                ))}
              </div>
            </CategoryFilterSection>
          ) : (
            <p className="text-xs text-gray-400 text-center py-4">No teams available to filter.</p>
          )}
        </CategoryFilterModal>
      </div>
    </PageTransition>
  );
}
