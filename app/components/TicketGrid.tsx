import { Movie } from "@/types/Movie";
import TicketCard from "./TicketCard";
import TicketSkeleton from "./TicketSkeleton";

interface TicketGridProps {
    items: Movie[];
    loading: boolean;
}

export default function TicketGrid({ items, loading }: TicketGridProps) {
    return (
        <section className="max-w-7xl mx-auto px-4 sm:px-5 pb-24">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6 xl:grid-cols-5">

                {loading
                    ? Array.from({ length: 10 }).map((_, i) => (
                        <TicketSkeleton key={i} />
                    ))
                    : items.map((item, index) => (
                        <TicketCard key={item._id} movie={item} priority={index === 0} />
                    ))}
            </div>
        </section>
    );
}
