import { Navigation } from "lucide-react";
import { directionsUrl } from "@/lib/directions";

export default function DirectionsButton({ venue, className }: { venue?: string | null; className?: string }) {
  if (!venue) return null;
  return (
    <a
      href={directionsUrl(venue)}
      target="_blank"
      rel="noreferrer"
      className={className || "inline-flex items-center gap-2 rounded-xl border border-gray-300 px-6 py-2.5 text-sm font-semibold text-gray-900 transition-all duration-200 hover:-translate-y-0.5 hover:bg-gray-100 hover:shadow-md"}
    >
      <Navigation size={16} />
      Directions
    </a>
  );
}
