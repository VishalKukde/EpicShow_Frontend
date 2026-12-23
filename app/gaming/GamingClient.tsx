"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import PageTransition from "../components/PageTransition";
import CategoryShowcaseHero, { isShowcaseHeroStyle } from "../components/category/CategoryShowcaseHero";
import { useSectionStore } from "@/store/sectionStore";
import { CalendarClock, CheckCircle2, Filter, MapPin, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { Gaming } from "@/types/Gaming";
import GamingGrid from "./components/GamingGrid";
import DateFilterSection from "../components/category/DateFilterSection";
import { toLocalDateString } from "@/lib/localDate";
import { SectionBookingBanner, useSectionBooking } from "@/components/section/SectionBookingGate";
import { isEventCompleted } from "./data";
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

type StatusFilter = "ALL" | "UPCOMING" | "COMPLETED";

export default function GamingClient({ initial }: { initial?: Gaming[] }) {
  const sectionBooking = useSectionBooking("gaming");
  const sectionsLoaded = useSectionStore((s) => s.loaded);
  const heroSetting = useSectionStore((s) => s.sections.gaming.heroStyle);

  const [items, setItems] = useState<Gaming[]>(initial ?? []);
  const [loading, setLoading] = useState(!initial);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("UPCOMING");
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (initial) return;
    async function loadGaming() {
      try {
        setLoading(true);
        const data = await apiFetch("/gaming");
        setItems(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadGaming();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the server data is only a starting value
  }, []);

  // Cities available across the loaded events, for the filter modal.
  const availableCities = useMemo(() => {
    const cities = new Set<string>();
    items.forEach((item) => {
      if (item.city) cities.add(item.city);
    });
    return Array.from(cities).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const upcoming = !isEventCompleted(item.startDateTime);
      if (statusFilter === "UPCOMING" && !upcoming) return false;
      if (statusFilter === "COMPLETED" && upcoming) return false;

      if (selectedCities.length > 0 && !selectedCities.includes(item.city)) return false;

      if (selectedDate) {
        // A show that runs over several days matches each of them.
        const start = toLocalDateString(new Date(item.startDateTime));
        const end = item.endDateTime ? toLocalDateString(new Date(item.endDateTime)) : start;
        if (selectedDate < start || selectedDate > end) return false;
      }

      return true;
    });
  }, [items, statusFilter, selectedCities, selectedDate]);

  const activeFilterCount = selectedCities.length + (selectedDate ? 1 : 0);

  const toggleCity = (city: string) => {
    setSelectedCities((prev) =>
      prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]
    );
  };

  return (
    <PageTransition>
      <div className="bg-background min-h-screen select-none pb-12">
        <CategoryShowcaseHero
          variant="gaming"
          style={sectionsLoaded ? (isShowcaseHeroStyle(heroSetting) ? heroSetting : "beams") : undefined}
          loading={loading}
          stats={[
            { label: "Shows", value: items.length },
            { label: "Upcoming", value: items.filter((item) => !isEventCompleted(item.startDateTime)).length },
            { label: "Cities", value: availableCities.length },
          ]}
        />

        {!sectionBooking.enabled && (
          <div className="max-w-7xl mx-auto px-5 mb-6">
            <SectionBookingBanner message={sectionBooking.message} />
          </div>
        )}

        {/* Top Action Bar: Back Button, Status Chips & Filter Button */}
        <CategoryActionBar>
          <CategoryActionGroup>
            <CategoryBackButton compact onClick={() => router.replace("/")} />

            <CategoryChipRow>
              <CategoryChip
                active={statusFilter === "ALL"}
                accent="indigo"
                icon={<Sparkles size={14} />}
                label="All Events"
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
            label="Filters"
            count={activeFilterCount}
            icon={<Filter size={16} />}
            onClick={() => setIsFilterModalOpen(true)}
          />
        </CategoryActionBar>

        {/* 🎮 GAMING GRID */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
        >
          <GamingGrid
            loading={loading}
            items={filteredItems}
            emptyMessage={
              statusFilter === "UPCOMING"
                ? "There are no upcoming gaming events. Please check back soon!"
                : "No gaming events match the selected filters."
            }
          />
        </motion.div>

        {/* 🎛️ FILTER MODAL (City Only) */}
        <CategoryFilterModal
          open={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          title="Filter Events"
          icon={<MapPin className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />}
          onReset={() => {
            setSelectedCities([]);
            setSelectedDate("");
          }}
          resetLabel="Reset Filters"
          applyLabel={`Apply Filters (${filteredItems.length})`}
        >
          {availableCities.length > 0 ? (
            <CategoryFilterSection
              title="Select Cities"
              hint={
                selectedCities.length > 0 ? (
                  <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    {selectedCities.length} selected
                  </span>
                ) : undefined
              }
            >
              <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                {availableCities.map((city) => (
                  <CategoryOptionChip
                    key={city}
                    label={city}
                    selected={selectedCities.includes(city)}
                    onClick={() => toggleCity(city)}
                  />
                ))}
              </div>
            </CategoryFilterSection>
          ) : (
            <p className="text-xs text-gray-400 text-center py-4">No cities available to filter.</p>
          )}

          <DateFilterSection value={selectedDate} onChange={setSelectedDate} />
        </CategoryFilterModal>
      </div>
    </PageTransition>
  );
}
