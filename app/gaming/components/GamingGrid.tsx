import type { Gaming } from "@/types/Gaming";
import GamingCard from "./GamingCard";
import {
  CategoryEmptyState,
  CategoryGrid,
  CategoryPosterSkeleton,
} from "@/app/components/category/CategoryCard";

interface GamingGridProps {
  items: Gaming[];
  loading: boolean;
  emptyMessage?: string;
}

export default function GamingGrid({ items, loading, emptyMessage }: GamingGridProps) {
  return (
    <CategoryGrid>
      {loading ? (
        Array.from({ length: 5 }).map((_, i) => <CategoryPosterSkeleton key={i} />)
      ) : items.length > 0 ? (
        items.map((item, index) => (
          <GamingCard key={item._id} item={item} priority={index === 0} />
        ))
      ) : (
        <CategoryEmptyState
          title="No Gaming Events Found"
          message={
            emptyMessage ??
            "There are currently no gaming events scheduled. Please check back soon!"
          }
        />
      )}
    </CategoryGrid>
  );
}
