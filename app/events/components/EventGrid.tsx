import type { Event } from "@/types/Event";
import EventCard from "./EventCard";
import {
  CategoryEmptyState,
  CategoryGrid,
  CategoryPosterSkeleton,
} from "@/app/components/category/CategoryCard";

interface EventGridProps {
  events: Event[];
  loading: boolean;
  emptyMessage: string;
}

export default function EventGrid({ events, loading, emptyMessage }: EventGridProps) {
  return (
    <CategoryGrid>
      {loading ? (
        Array.from({ length: 5 }).map((_, i) => <CategoryPosterSkeleton key={i} />)
      ) : events.length > 0 ? (
        events.map((event, index) => (
          <EventCard key={event._id} event={event} priority={index === 0} />
        ))
      ) : (
        <CategoryEmptyState title="No Events Found" message={emptyMessage} />
      )}
    </CategoryGrid>
  );
}
