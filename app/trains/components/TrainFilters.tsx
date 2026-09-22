"use client";

import { useState, useCallback, useEffect } from "react";
import { ArrowDownUp, Check, Filter, Search, X } from "lucide-react";
import {
  CategoryFilterButton,
  CategoryFilterModal,
  CategoryFilterSection,
  IDLE_CONTROL,
} from "@/app/components/category/CategoryControls";

interface TrainFiltersProps {
  onFilterChange: (filters: TrainFilterOptions) => void;
  trainTypes: string[];
  pnrButton?: React.ReactNode;
  resultCount: number;
}

export interface TrainFilterOptions {
  search: string;
  trainType?: string;
  priceRange: [number, number];
  minRating?: number;
  sortBy?: "price-low" | "price-high" | "rating" | "duration";
}

const SORT_OPTIONS = [
  { label: "Price: Low to High", value: "price-low" },
  { label: "Price: High to Low", value: "price-high" },
  { label: "Top Rated", value: "rating" },
  { label: "Fastest Duration", value: "duration" },
] as const;

export default function TrainFilters({
  onFilterChange,
  trainTypes,
  pnrButton,
  resultCount,
}: TrainFiltersProps) {
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState<string | undefined>();
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000]);
  const [minRating, setMinRating] = useState<number | undefined>();
  const [sortBy, setSortBy] = useState<"price-low" | "price-high" | "rating" | "duration">("price-low");
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const activeFiltersCount =
    (selectedType ? 1 : 0) +
    (minRating ? 1 : 0) +
    (priceRange[0] > 0 || priceRange[1] < 10000 ? 1 : 0) +
    (sortBy !== "price-low" ? 1 : 0);

  const handleFilterChange = useCallback(() => {
    onFilterChange({
      search,
      trainType: selectedType,
      priceRange,
      minRating,
      sortBy,
    });
  }, [search, selectedType, priceRange, minRating, sortBy, onFilterChange]);

  const clearFilters = () => {
    setSelectedType(undefined);
    setPriceRange([0, 10000]);
    setMinRating(undefined);
    setSortBy("price-low");
  };

  useEffect(() => {
    const timer = setTimeout(handleFilterChange, 300);
    return () => clearTimeout(timer);
  }, [search, selectedType, priceRange, minRating, sortBy, handleFilterChange]);

  return (
    <div className="flex flex-wrap items-center justify-end gap-3 ml-auto">
      {/* Search pill */}
      <div className="relative flex-1 min-w-45 max-w-xs">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
        <input
          type="text"
          placeholder="Search train, station..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`h-10 w-full rounded-full border pl-9 pr-8 text-sm font-medium shadow-sm outline-none transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-zinc-500 ${IDLE_CONTROL}`}
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {pnrButton}

      <CategoryFilterButton
        label="Filters"
        count={activeFiltersCount}
        icon={<Filter size={16} />}
        onClick={() => setIsFilterModalOpen(true)}
      />

      {/* Filter Modal */}
      <CategoryFilterModal
        open={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        title="Train Search Filters"
        icon={<Filter className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />}
        onReset={clearFilters}
        resetLabel="Reset all"
        applyLabel={`Apply Filters (${resultCount})`}
        size="xl"
      >
        <div className="max-h-[60vh] space-y-6 overflow-y-auto pr-1 custom-scrollbar">
          {/* Sorting */}
          <CategoryFilterSection title="Sort Options">
            <div className="grid grid-cols-2 gap-2">
              {SORT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setSortBy(option.value)}
                  className={`cursor-pointer flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-all ${sortBy === option.value
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                    : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100 dark:bg-zinc-800 dark:border-zinc-700 dark:text-gray-300"
                    }`}
                >
                  <span className="flex items-center gap-1.5">
                    <ArrowDownUp size={13} />
                    {option.label}
                  </span>
                  {sortBy === option.value && <Check size={14} />}
                </button>
              ))}
            </div>
          </CategoryFilterSection>

          {/* Train type */}
          {trainTypes.length > 0 && (
            <CategoryFilterSection title="Train Type & Class">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedType(undefined)}
                  className={`cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all ${!selectedType
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                    : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100 dark:bg-zinc-800 dark:border-zinc-700 dark:text-gray-300"
                    }`}
                >
                  All Types
                </button>
                {trainTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSelectedType(selectedType === type ? undefined : type)}
                    className={`cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all ${selectedType === type
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                      : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100 dark:bg-zinc-800 dark:border-zinc-700 dark:text-gray-300"
                      }`}
                  >
                    <span>{type}</span>
                    {selectedType === type && <Check size={13} />}
                  </button>
                ))}
              </div>
            </CategoryFilterSection>
          )}

          {/* Price range */}
          <CategoryFilterSection
            title="Price Range"
            hint={
              <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                ₹{priceRange[0]} - ₹{priceRange[1]}
              </span>
            }
          >
            <div className="flex gap-3">
              <input
                type="range"
                min="0"
                max="10000"
                step="100"
                value={priceRange[0]}
                onChange={(e) =>
                  setPriceRange([Math.min(Number(e.target.value), priceRange[1]), priceRange[1]])
                }
                className="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-gray-200 accent-indigo-600 dark:bg-zinc-800"
              />
              <input
                type="range"
                min="0"
                max="10000"
                step="100"
                value={priceRange[1]}
                onChange={(e) =>
                  setPriceRange([priceRange[0], Math.max(Number(e.target.value), priceRange[0])])
                }
                className="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-gray-200 accent-indigo-600 dark:bg-zinc-800"
              />
            </div>
          </CategoryFilterSection>

          {/* Minimum rating */}
          <CategoryFilterSection title="Minimum Rating">
            <div className="flex gap-2">
              {[3, 3.5, 4, 4.5, 5].map((rating) => (
                <button
                  key={rating}
                  type="button"
                  onClick={() => setMinRating(minRating === rating ? undefined : rating)}
                  className={`cursor-pointer flex-1 rounded-xl border py-2 text-xs font-semibold transition-all ${minRating === rating
                    ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                    : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100 dark:bg-zinc-800 dark:border-zinc-700 dark:text-gray-300"
                    }`}
                >
                  ⭐ {rating}+
                </button>
              ))}
            </div>
          </CategoryFilterSection>
        </div>
      </CategoryFilterModal>
    </div>
  );
}
