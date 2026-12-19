import { AnimatePresence, motion } from "framer-motion";
import BookingCard from "./BookingCard";
import type { Booking } from "@/types/Booking";
import { CalendarFold } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";

type BookingListItem = Booking & {
  show: {
    name: string;
    imageUrl: string;
  };
};

type BookingListProps = {
  type: string;
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  filteredBookings: BookingListItem[];
};

export default function BookingList({
  type,
  loading,
  loadingMore,
  hasMore,
  onLoadMore,
  filteredBookings,
}: BookingListProps) {
  const mode = useThemeStore((state) => state.mode);
  const dark = mode === "dark";

  return (
    <div className="pb-6">
      {loading ? (
        <SkeletonList />
      ) : filteredBookings.length === 0 ? (
        <EmptyState dark={dark} />
      ) : (
        <motion.div
          layout
          className="grid grid-cols-1 gap-3.5 xl:grid-cols-2"
        >
          <AnimatePresence mode="popLayout">
            {filteredBookings.map((booking, index) => (
              <motion.div
                key={booking._id}
                layout
                initial={{ opacity: 0, y: 20, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.96 }}
                transition={{
                  duration: 0.28,
                  ease: [0.22, 1, 0.36, 1],
                  delay: index * 0.03,
                }}
                whileHover={{
                  y: 0,
                  transition: { duration: 0.18 },
                }}
                className="group h-full"
              >
                <BookingCard
                  type={type}
                  booking={booking}
                  title={booking.show.name}
                  posterUrl={booking.show.imageUrl}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {!loading && filteredBookings.length > 0 && (
        <div className="mt-6 flex w-full flex-col items-center justify-center pb-2">
          {hasMore && !loadingMore ? (
            <button
              type="button"
              onClick={onLoadMore}
              className={`inline-flex cursor-pointer items-center justify-center rounded-full px-6 py-2 text-xs font-semibold transition ${
                dark ? "bg-white/8 text-zinc-100 hover:bg-white/12" : "bg-slate-900 text-white hover:bg-black"
              }`}
            >
              Load More
            </button>
          ) : null}

          {loadingMore ? (
            <div className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium shadow-sm ${
              dark ? "bg-zinc-900/90 text-zinc-200" : "bg-white/90 text-gray-700"
            }`}>
              <span className={`h-4 w-4 animate-spin rounded-full border-2 ${
                dark
                  ? "border-zinc-600 border-t-zinc-200"
                  : "border-gray-300 border-t-gray-700"
              }`} />
              Loading more bookings...
            </div>
          ) : null}

          {!hasMore && !loadingMore ? (
            <p className={`text-xs font-medium ${dark ? "text-zinc-500" : "text-slate-400"}`}>
              You&apos;re all caught up
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

function SkeletonList() {
  return (
    <div className="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex animate-pulse gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-zinc-900/60">
          <div className="h-24 w-[68px] shrink-0 rounded-xl bg-slate-200 dark:bg-zinc-800" />
          <div className="flex-1 space-y-3">
            <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-zinc-800" />
            <div className="h-3 w-1/3 rounded bg-slate-200 dark:bg-zinc-800" />
            <div className="h-8 w-full rounded-lg bg-slate-100 dark:bg-zinc-800/70" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ dark }: { dark: boolean }) {
  return (
    <div className={`flex min-h-[18rem] flex-col items-center justify-center rounded-3xl border border-dashed px-6 text-center ${dark ? "border-white/10" : "border-slate-200 bg-white"}`}>
      <span className={`grid h-14 w-14 place-items-center rounded-2xl ${dark ? "bg-white/5 text-indigo-300" : "bg-indigo-50 text-indigo-600"}`}>
        <CalendarFold className="h-6 w-6" />
      </span>
      <h3 className={`mt-4 text-lg font-semibold ${dark ? "text-zinc-50" : "text-slate-900"}`}>No bookings yet</h3>
      <p className={`mt-1.5 max-w-sm text-sm ${dark ? "text-zinc-400" : "text-slate-500"}`}>
        Tickets you book will show up here with their QR codes, seats and receipts.
      </p>
    </div>
  );
}
