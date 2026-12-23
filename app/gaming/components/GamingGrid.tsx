import type { Gaming } from "@/types/Gaming";
import GamingCard from "./GamingCard";
import { EventCardSkeleton } from "@/app/events/components/EventCard";
import { CategoryEmptyState } from "@/app/components/category/CategoryCard";

interface GamingGridProps {
  items: Gaming[];
  loading: boolean;
  emptyMessage?: string;
}

/** Same grid as the movie list: two columns on phones, more on wider screens. */
export default function GamingGrid({ items, loading, emptyMessage }: GamingGridProps) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-5 pb-24">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6 xl:grid-cols-5">
        {loading ? (
          Array.from({ length: 10 }).map((_, i) => <EventCardSkeleton key={i} />)
        ) : items.length > 0 ? (
          items.map((item, index) => <GamingCard key={item._id} item={item} priority={index === 0} />)
        ) : (
          <CategoryEmptyState
            title="No Gaming Events Found"
            message={emptyMessage ?? "There are currently no gaming events scheduled. Please check back soon!"}
          />
        )}
      </div>
    </section>
  );
}
