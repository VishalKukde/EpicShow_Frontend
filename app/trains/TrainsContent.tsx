"use client";

import { useEffect,useState,useMemo } from "react";
import { motion } from "framer-motion";
import { useRouter,useSearchParams } from "next/navigation";
import PageTransition from "../components/PageTransition";
import CategoryHero from "../components/CategoryHero";
import TrainGrid from "./components/TrainGrid";
import TrainFilters,{ TrainFilterOptions } from "./components/TrainFilters";
import PnrStatusModal from "./components/PnrStatusModal";
import { SearchCheck } from "lucide-react";
import { Train } from "@/types/Train";
import { apiFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import { SectionBookingBanner, useSectionBooking } from "@/components/section/SectionBookingGate";
import {
  CategoryActionBar,
  CategoryActionGroup,
  CategoryBackButton,
  IDLE_CONTROL,
} from "../components/category/CategoryControls";

function getTomorrowDateString() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function TrainsContent() {
  const sectionBooking = useSectionBooking("trains");

  const searchParams = useSearchParams();
  const [trains, setTrains] = useState<Train[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(getTomorrowDateString());
  const [isPnrModalOpen, setIsPnrModalOpen] = useState(false);

  useEffect(() => {
    const queryDate = searchParams.get("date");

    if (queryDate && queryDate >= getTomorrowDateString()) {
      setSelectedDate(queryDate);
    }
  }, [searchParams]);

  const [filters, setFilters] = useState<TrainFilterOptions>({
    search: "",
    priceRange: [0, 10000],
    sortBy: "price-low",
  });
  const router = useRouter();

  useEffect(() => {
    async function loadTrains() {
      try {
        setLoading(true);
        const data = await apiFetch(`/trains?date=${selectedDate}`, { publicRequest: true });
        setTrains(data);
      } catch (err) {
        console.error(err);
        toast.error("Failed to load trains");
        setTrains([]);
      } finally {
        setLoading(false);
      }
    }

    loadTrains();
  }, [selectedDate]);

  // Trains that run on the journey date's weekday. No listed days means unknown, so keep them.
  const runningTrains = useMemo(() => {
    const weekday = new Date(`${selectedDate}T00:00:00`).toLocaleDateString("en-US", {
      weekday: "short",
    });
    return trains.filter(
      (train) => !train.operatingDays?.length || train.operatingDays.includes(weekday)
    );
  }, [trains, selectedDate]);
  const notRunningCount = trains.length - runningTrains.length;

  // Filter and sort trains
  const filteredTrains = useMemo(() => {
    let result = [...runningTrains];

    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      result = result.filter(
        (train) =>
          train.trainName.toLowerCase().includes(searchLower) ||
          train.trainNumber.toLowerCase().includes(searchLower) ||
          train.fromStation.toLowerCase().includes(searchLower) ||
          train.toStation.toLowerCase().includes(searchLower)
      );
    }

    // Train type filter
    if (filters.trainType) {
      result = result.filter((train) => train.trainType === filters.trainType);
    }

    // Price filter
    result = result.filter(
      (train) =>
        train.price >= filters.priceRange[0] &&
        train.price <= filters.priceRange[1]
    );

    // Rating filter
    if (filters.minRating) {
      result = result.filter((train) => train.rating >= filters.minRating!);
    }

    // Sorting
    if (filters.sortBy === "price-low") {
      result.sort((a, b) => a.price - b.price);
    } else if (filters.sortBy === "price-high") {
      result.sort((a, b) => b.price - a.price);
    } else if (filters.sortBy === "rating") {
      result.sort((a, b) => b.rating - a.rating);
    } else if (filters.sortBy === "duration") {
      result.sort((a, b) => parseDuration(a.duration) - parseDuration(b.duration));
    }

    return result;
  }, [runningTrains, filters]);

  // Get unique train types for filter options
  const trainTypes = useMemo(() => {
    return Array.from(new Set(trains.map((t) => t.trainType))).sort();
  }, [trains]);

  return (
    <PageTransition>
      <div className="bg-background min-h-screen select-none pb-12">
        <CategoryHero
          title="Trains"
          subtitle="Fast routes, premium seats, and simple railway booking"
        />

        {!sectionBooking.enabled && (
          <div className="max-w-7xl mx-auto px-5 mb-6">
            <SectionBookingBanner message={sectionBooking.message} />
          </div>
        )}

        {/* Top Action Bar: Back Button, Search, PNR Status & Filters */}
        <CategoryActionBar>
          <CategoryActionGroup>
            <CategoryBackButton onClick={() => router.replace("/")} />
          </CategoryActionGroup>

          <TrainFilters
            onFilterChange={setFilters}
            trainTypes={trainTypes}
            resultCount={filteredTrains.length}
            pnrButton={
              <button
                type="button"
                onClick={() => setIsPnrModalOpen(true)}
                className={`cursor-pointer inline-flex items-center gap-2 px-5 py-2 rounded-full border text-sm font-semibold shadow-sm transition-all duration-200 ${IDLE_CONTROL}`}
              >
                <SearchCheck size={16} className="text-indigo-600 dark:text-indigo-400" />
                <span>PNR Status</span>
              </button>
            }
          />
        </CategoryActionBar>

        {/* 📊 Results Count Row with Journey Date Selector on the Right */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.3 }}
          className="max-w-7xl mx-auto px-5 mb-6 flex flex-wrap items-center justify-between gap-4"
        >
          <p className="text-sm text-gray-500 dark:text-zinc-400">
            Showing{" "}
            <span className="font-semibold text-gray-900 dark:text-gray-50">
              {filteredTrains.length}
            </span>{" "}
            curated routes
            {!loading && notRunningCount > 0
              ? ` · ${notRunningCount} not running on this day`
              : ""}
          </p>

          <label
            className={`cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-medium shadow-sm transition-all duration-200 ${IDLE_CONTROL}`}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-zinc-500">
              Journey Date
            </span>
            <input
              type="date"
              min={getTomorrowDateString()}
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value || getTomorrowDateString())}
              className="cursor-pointer bg-transparent text-xs font-bold outline-none"
            />
          </label>
        </motion.div>

        {/* 🚆 TRAIN GRID */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
        >
          <TrainGrid
            loading={loading}
            items={filteredTrains}
            selectedDate={selectedDate}
          />
        </motion.div>
      </div>

      {/* 🎟️ PNR Status Modal */}
      <PnrStatusModal
        isOpen={isPnrModalOpen}
        onClose={() => setIsPnrModalOpen(false)}
      />
    </PageTransition>
  );
}

// Helper function to parse duration string
function parseDuration(duration: string): number {
  const match = duration.match(/(\d+)h\s*(\d+)?m?/);
  if (!match) return 0;
  const hours = parseInt(match[1], 10);
  const minutes = match[2] ? parseInt(match[2], 10) : 0;
  return hours * 60 + minutes;
}
