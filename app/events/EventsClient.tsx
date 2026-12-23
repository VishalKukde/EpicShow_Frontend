"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, CheckCircle2, Filter, MapPin, Sparkles } from "lucide-react";
import PageTransition from "../components/PageTransition";
import CategoryShowcaseHero, { isShowcaseHeroStyle } from "../components/category/CategoryShowcaseHero";
import { useSectionStore } from "@/store/sectionStore";
import DateFilterSection from "../components/category/DateFilterSection";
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
import { SectionBookingBanner, useSectionBooking } from "@/components/section/SectionBookingGate";
import { apiFetch } from "@/lib/api";
import { toLocalDateString } from "@/lib/localDate";
import type { Event } from "@/types/Event";
import EventGrid from "./components/EventGrid";
import { EVENT_CATEGORY_LABELS, isPastEvent } from "./data";

type StatusFilter = "ALL" | "UPCOMING" | "COMPLETED";

const toggle = (list: string[], value: string) =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

export default function EventsClient({ initial }: { initial?: Event[] }) {
  const router = useRouter();
  const sectionBooking = useSectionBooking("events");
  const sectionsLoaded = useSectionStore((s) => s.loaded);
  const heroSetting = useSectionStore((s) => s.sections.events.heroStyle);

  const [events, setEvents] = useState<Event[]>(initial ?? []);
  const [loading, setLoading] = useState(!initial);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("UPCOMING");
  const [categories, setCategories] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [date, setDate] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    if (initial) return;
    apiFetch("/events")
      .then((data) => setEvents(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the server data is only a starting value
  }, []);

  const availableCities = useMemo(
    () => Array.from(new Set(events.map((e) => e.city).filter(Boolean))).sort(),
    [events]
  );
  const availableCategories = useMemo(
    () => Array.from(new Set(events.map((e) => e.category).filter(Boolean))).sort(),
    [events]
  );

  const filtered = useMemo(() => {
    const matches = events.filter((event) => {
      const past = isPastEvent(event);
      if (statusFilter === "UPCOMING" && past) return false;
      if (statusFilter === "COMPLETED" && !past) return false;
      if (categories.length && !categories.includes(event.category)) return false;
      if (cities.length && !cities.includes(event.city)) return false;
      if (date) {
        // An event that runs over several days matches each of them.
        const start = toLocalDateString(new Date(event.startDateTime));
        const end = toLocalDateString(new Date(event.endDateTime || event.startDateTime));
        if (date < start || date > end) return false;
      }
      return true;
    });

    // Upcoming first (featured ahead, then soonest), finished ones after them.
    return matches.sort((a, b) => {
      const past = Number(isPastEvent(a)) - Number(isPastEvent(b));
      if (past) return past;
      const featured = Number(b.isFeatured) - Number(a.isFeatured);
      if (featured) return featured;
      return new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime();
    });
  }, [events, statusFilter, categories, cities, date]);

  return (
    <PageTransition>
      <div className="bg-background min-h-screen select-none pb-12">
        <CategoryShowcaseHero
          variant="events"
          style={sectionsLoaded ? (isShowcaseHeroStyle(heroSetting) ? heroSetting : "beams") : undefined}
          loading={loading}
          stats={[
            { label: "Events", value: events.length },
            { label: "Upcoming", value: events.filter((e) => !isPastEvent(e)).length },
            { label: "Cities", value: availableCities.length },
            { label: "Categories", value: availableCategories.length },
          ]}
        />

        {!sectionBooking.enabled && (
          <div className="max-w-7xl mx-auto px-5 mb-6">
            <SectionBookingBanner message={sectionBooking.message} />
          </div>
        )}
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
            count={categories.length + cities.length + (date ? 1 : 0)}
            icon={<Filter size={16} />}
            onClick={() => setFiltersOpen(true)}
          />
        </CategoryActionBar>

        <EventGrid
          events={filtered}
          loading={loading}
          emptyMessage={
            statusFilter === "UPCOMING"
              ? "There are no upcoming events right now. Please check back soon!"
              : "No events match the selected filters."
          }
        />

        <CategoryFilterModal
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          title="Filter Events"
          icon={<MapPin className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />}
          onReset={() => {
            setCategories([]);
            setCities([]);
            setDate("");
          }}
          resetLabel="Reset Filters"
          applyLabel={`Apply Filters (${filtered.length})`}
        >
          {availableCategories.length > 0 && (
            <CategoryFilterSection title="Category">
              <div className="flex flex-wrap gap-2">
                {availableCategories.map((category) => (
                  <CategoryOptionChip
                    key={category}
                    label={EVENT_CATEGORY_LABELS[category] ?? category}
                    selected={categories.includes(category)}
                    onClick={() => setCategories((prev) => toggle(prev, category))}
                  />
                ))}
              </div>
            </CategoryFilterSection>
          )}

          {availableCities.length > 0 && (
            <CategoryFilterSection title="City">
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                {availableCities.map((city) => (
                  <CategoryOptionChip
                    key={city}
                    label={city}
                    selected={cities.includes(city)}
                    onClick={() => setCities((prev) => toggle(prev, city))}
                  />
                ))}
              </div>
            </CategoryFilterSection>
          )}

          <DateFilterSection value={date} onChange={setDate} />
        </CategoryFilterModal>
      </div>
    </PageTransition>
  );
}
