"use client";

import ProfilePageHeader from "../../../components/ProfilePageHeader";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Film, Gamepad2, Ticket, Trophy } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import BookingList from "./BookingList";
import { apiFetch } from "@/lib/api";
import type { Booking } from "@/types/Booking";
import { useThemeStore } from "@/store/themeStore";

const PAGE_SIZE = 6;

type BookingWithShow = Booking & {
  show: { name: string; imageUrl: string };
};

type BookingApiResponse = {
  data?: BookingWithShow[];
  pagination?: {
    hasMore?: boolean;
  };
};

export default function BookingSection({
  apiEndpoint,
  title,
  type,
}: {
  apiEndpoint: string;
  title: string;
  type: string;
}) {
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [bookings, setBookings] = useState<BookingWithShow[]>([]);
  const mode = useThemeStore((state) => state.mode);
  const dark = mode === "dark";

  const fetchBookings = useCallback(
    async (nextPage: number, append: boolean) => {
      try {
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
          setBookings([]);
        }

        const separator = apiEndpoint.includes("?") ? "&" : "?";
        const endpoint = `${apiEndpoint}${separator}page=${nextPage}&limit=${PAGE_SIZE}`;
        const res = (await apiFetch(endpoint, { method: "GET" })) as BookingApiResponse;
        const nextChunk = Array.isArray(res.data) ? res.data : [];

        setBookings((prev) => (append ? [...prev, ...nextChunk] : nextChunk));
        setPage(nextPage);

        if (typeof res.pagination?.hasMore === "boolean") {
          setHasMore(res.pagination.hasMore);
        } else {
          setHasMore(nextChunk.length === PAGE_SIZE);
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Unknown error";
        console.error("Failed to load bookings:", message);
        if (!append) {
          setBookings([]);
        }
        setHasMore(false);
      } finally {
        if (append) {
          setLoadingMore(false);
        } else {
          setLoading(false);
        }
      }
    },
    [apiEndpoint],
  );

  useEffect(() => {
    void fetchBookings(1, false);
  }, [fetchBookings]);

  const handleLoadMore = () => {
    if (loading || loadingMore || !hasMore) {
      return;
    }
    void fetchBookings(page + 1, true);
  };

  const tabs = [
    { key: "movies", label: "Movies", Icon: Film },
    { key: "sports", label: "Sports", Icon: Trophy },
    { key: "gaming", label: "Gaming", Icon: Gamepad2 },
    { key: "events", label: "Events", Icon: CalendarDays },
  ];

  return (
    <AnimatePresence initial={false}>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col gap-3 pt-5 lg:pt-0"
      >
        <ProfilePageHeader
          icon={Ticket}
          title={title}
          subtitle="Your tickets, receipts and past shows."
          actions={
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${
                dark ? "bg-white/8 text-zinc-200" : "bg-slate-100 text-slate-700"
              }`}
            >
              {loading ? "Loading…" : loadingMore ? "Loading more…" : `${bookings.length} ${bookings.length === 1 ? "booking" : "bookings"}`}
            </span>
          }
        />

        <nav
          aria-label="Booking categories"
          className={`inline-flex max-w-full overflow-x-auto rounded-2xl border p-1 ${dark ? "border-white/10 bg-black/30" : "border-slate-200 bg-slate-100/80"}`}
        >
          {tabs.map(({ key, label, Icon }) => {
            const active = key === type;
            return (
              <Link
                key={key}
                href={`/profile/bookings/${key}`}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-600 text-white shadow-md"
                    : dark ? "text-zinc-400 hover:text-zinc-100" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </Link>
            );
          })}
        </nav>

        <BookingList
          type={type}
          loading={loading}
          loadingMore={loadingMore}
          hasMore={hasMore}
          onLoadMore={handleLoadMore}
          filteredBookings={bookings}
        />
      </motion.div>
    </AnimatePresence>
  );
}
