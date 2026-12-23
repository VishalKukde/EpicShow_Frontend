import type { Event } from "@/types/Event";
import EventCard, { EventCardSkeleton } from "./EventCard";
import { CategoryEmptyState } from "@/app/components/category/CategoryCard";

interface EventGridProps {
  events: Event[];
  loading: boolean;
  emptyMessage: string;
}

/** Same grid as the movie list: two columns on phones, more on wider screens. */
export default function EventGrid({ events, loading, emptyMessage }: EventGridProps) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-5 pb-24">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6 xl:grid-cols-5">
        {loading ? (
          Array.from({ length: 10 }).map((_, i) => <EventCardSkeleton key={i} />)
        ) : events.length > 0 ? (
          events.map((event, index) => <EventCard key={event._id} event={event} priority={index === 0} />)
        ) : (
          <CategoryEmptyState title="No Events Found" message={emptyMessage} />
        )}
      </div>
    </section>
  );
}
