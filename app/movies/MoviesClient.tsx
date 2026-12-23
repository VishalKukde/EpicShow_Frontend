"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import PageTransition from "../components/PageTransition";
import CategoryShowcaseHero, { isShowcaseHeroStyle } from "../components/category/CategoryShowcaseHero";
import { useSectionStore } from "@/store/sectionStore";
import TicketGrid from "../components/TicketGrid";
import { Clock, Film, Filter, Sparkles } from "lucide-react";
import { Movie } from "@/types/Movie";
import { apiFetch } from "@/lib/api";
import { SectionBookingBanner, useSectionBooking } from "@/components/section/SectionBookingGate";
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

type StatusFilter = "ALL" | "NOW" | "UPCOMING";

export default function MoviesClient({ initial }: { initial?: Movie[] }) {
    const sectionBooking = useSectionBooking("movies");

    // With server-loaded data the first render already lists the movies, and the browser fetch is skipped.
    const [movies, setMovies] = useState<Movie[]>(initial ?? []);
    const [loading, setLoading] = useState(!initial);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("NOW");
    const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
    const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
    const router = useRouter();

    useEffect(() => {
        if (initial) return;
        async function loadMovies() {
            try {
                setLoading(true);
                const data = await apiFetch("/movies", { publicRequest: true });
                const sorted = [...(Array.isArray(data) ? data : [])].sort((a, b) => {
                    const aTime = new Date(a.createdAt ?? a.updatedAt ?? 0).getTime();
                    const bTime = new Date(b.createdAt ?? b.updatedAt ?? 0).getTime();
                    return bTime - aTime;
                });
                setMovies(sorted);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }

        loadMovies();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- the server data is only a starting value
    }, []);

    // Extract unique genres dynamically from fetched movies
    const availableGenres = useMemo(() => {
        const genreSet = new Set<string>();
        movies.forEach((m) => {
            if (Array.isArray(m.genre)) {
                m.genre.forEach((g) => genreSet.add(g));
            }
        });
        return Array.from(genreSet).sort();
    }, [movies]);

    // Filter movies by release status and multi-selected genres
    const filteredMovies = useMemo(() => {
        const nowTime = Date.now();
        return movies.filter((movie) => {
            const isUpcoming = movie.releaseDate
                ? new Date(movie.releaseDate).getTime() > nowTime
                : false;

            if (statusFilter === "NOW" && isUpcoming) return false;
            if (statusFilter === "UPCOMING" && !isUpcoming) return false;

            if (selectedGenres.length > 0) {
                if (!movie.genre || !movie.genre.some((g) => selectedGenres.includes(g))) {
                    return false;
                }
            }

            return true;
        });
    }, [movies, statusFilter, selectedGenres]);

    const activeFilterCount = selectedGenres.length;

    const sectionsLoaded = useSectionStore((st) => st.loaded);
    const heroSetting = useSectionStore((st) => st.sections.movies.heroStyle);
    const heroStyle = isShowcaseHeroStyle(heroSetting) ? heroSetting : "beams";
    const heroStats = useMemo(() => {
        const nowTime = Date.now();
        const upcoming = movies.filter((m) => m.releaseDate && new Date(m.releaseDate).getTime() > nowTime).length;
        return [
            { label: "Now showing", value: movies.length - upcoming },
            { label: "Coming soon", value: upcoming },
            { label: "Genres", value: availableGenres.length },
        ];
    }, [movies, availableGenres]);

    const toggleGenre = (genre: string) => {
        setSelectedGenres((prev) =>
            prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
        );
    };

    // Wait for the admin-chosen hero so the page does not jump when it arrives.
    // With server-loaded movies the page draws straight away, so search engines get the real list.
    if (!sectionsLoaded && !initial) {
        return <div className="bg-background min-h-screen" aria-busy="true" />;
    }

    return (
        <PageTransition>
            <div className="bg-background min-h-screen select-none pb-12">
                {/* 🎬 HERO */}
                <CategoryShowcaseHero variant="movies" style={sectionsLoaded ? heroStyle : undefined} stats={heroStats} loading={loading} />

                {!sectionBooking.enabled && (
                    <div className="max-w-7xl mx-auto px-5 mb-6">
                        <SectionBookingBanner message={sectionBooking.message} />
                    </div>
                )}

                {/* ⬅ Top Action Bar: Back Button, Status Chips & Filter Button */}
                <CategoryActionBar>
                    <CategoryActionGroup>
                        <CategoryBackButton compact onClick={() => router.replace("/")} />

                        <CategoryChipRow>
                            <CategoryChip
                                active={statusFilter === "ALL"}
                                accent="indigo"
                                icon={<Sparkles size={14} />}
                                label="All Movies"
                                onClick={() => setStatusFilter("ALL")}
                            />
                            <CategoryChip
                                active={statusFilter === "NOW"}
                                accent="emerald"
                                icon={<Film size={14} />}
                                label="Now Showing"
                                onClick={() => setStatusFilter("NOW")}
                            />
                            <CategoryChip
                                active={statusFilter === "UPCOMING"}
                                accent="amber"
                                icon={<Clock size={14} />}
                                label="Upcoming"
                                onClick={() => setStatusFilter("UPCOMING")}
                            />
                        </CategoryChipRow>
                    </CategoryActionGroup>

                    <CategoryFilterButton
                        label="Genre Filter"
                        count={activeFilterCount}
                        icon={<Filter size={16} />}
                        onClick={() => setIsFilterModalOpen(true)}
                    />
                </CategoryActionBar>

                {/* 🎞 MOVIE GRID */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2, duration: 0.4 }}
                >
                    <TicketGrid
                        loading={loading}
                        items={filteredMovies as Movie[]}
                    />
                </motion.div>

                {/* 🎛️ FILTER MODAL (Genre Only) */}
                <CategoryFilterModal
                    open={isFilterModalOpen}
                    onClose={() => setIsFilterModalOpen(false)}
                    title="Filter by Genre"
                    icon={<Filter className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />}
                    onReset={() => setSelectedGenres([])}
                    resetLabel="Reset Genre"
                    applyLabel={`Apply Filters (${filteredMovies.length})`}
                >
                    {availableGenres.length > 0 ? (
                        <CategoryFilterSection
                            title="Select Genres"
                            hint={
                                selectedGenres.length > 0 ? (
                                    <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                                        {selectedGenres.length} selected
                                    </span>
                                ) : undefined
                            }
                        >
                            <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                                {availableGenres.map((genre) => (
                                    <CategoryOptionChip
                                        key={genre}
                                        label={genre}
                                        selected={selectedGenres.includes(genre)}
                                        onClick={() => toggleGenre(genre)}
                                    />
                                ))}
                            </div>
                        </CategoryFilterSection>
                    ) : (
                        <p className="text-xs text-gray-400 text-center py-4">No genres available to filter.</p>
                    )}
                </CategoryFilterModal>
            </div>
        </PageTransition>
    );
}
