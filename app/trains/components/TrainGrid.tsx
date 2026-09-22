import { Train } from "@/types/Train";
import TrainCard from "./TrainCard";
import {
  CategoryCardSkeleton,
  CategoryEmptyState,
  CategoryGrid,
} from "@/app/components/category/CategoryCard";

interface TrainGridProps {
  items: Train[];
  loading: boolean;
  selectedDate: string;
}

export default function TrainGrid({ items, loading, selectedDate }: TrainGridProps) {
  return (
    <CategoryGrid columns="wide">
      {loading ? (
        Array.from({ length: 6 }).map((_, i) => (
          <CategoryCardSkeleton key={i} className="h-[240px]" />
        ))
      ) : items.length > 0 ? (
        items.map((train) => (
          <TrainCard key={train._id} train={train} selectedDate={selectedDate} />
        ))
      ) : (
        <CategoryEmptyState
          title="No trains found"
          message="Try adjusting your search criteria or pick another journey date."
        />
      )}
    </CategoryGrid>
  );
}
