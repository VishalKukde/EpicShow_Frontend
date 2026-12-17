"use client";

import type { Event } from "@/types/Event";
import {
  CategoryPosterBadge,
  CategoryPosterCard,
} from "@/app/components/category/CategoryCard";
import {
  EVENT_CATEGORY_LABELS,
  eventImage,
  formatEventDate,
  formatEventTime,
  isPastEvent,
  isRemoteImage,
} from "../data";

export default function EventCard({ event, priority = false }: { event: Event; priority?: boolean }) {
  const image = eventImage(event);
  const past = isPastEvent(event);
  const soldOut = !past && event.availableSeats === 0;

  return (
    <CategoryPosterCard
      href={`/events/${event._id}`}
      imageUrl={image}
      unoptimized={isRemoteImage(image)}
      alt={event.title}
      priority={priority}
      disabled={past}
      disabledTitle="This event is over"
      topLeft={
        past ? (
          <CategoryPosterBadge>Booking closed</CategoryPosterBadge>
        ) : (
          <CategoryPosterBadge tone={event.isFeatured ? "amber" : "neutral"}>
            {event.isFeatured ? "Featured" : (EVENT_CATEGORY_LABELS[event.category] ?? "Event")}
          </CategoryPosterBadge>
        )
      }
      topRight={
        past ? undefined : (
          <CategoryPosterBadge tone="amber">
            {soldOut ? "Sold out" : `₹${event.price.toLocaleString("en-IN")}`}
          </CategoryPosterBadge>
        )
      }
      caption={
        <>
          <p className="text-sm font-semibold line-clamp-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
            {event.title}
          </p>
          <p className="mt-1 text-[11px] font-medium text-white/85 line-clamp-1">
            {formatEventDate(event.startDateTime)} • {formatEventTime(event.startDateTime)}
          </p>
          <p className="mt-0.5 text-[11px] text-white/70 line-clamp-1">
            {event.venue} • {event.city}
          </p>
        </>
      }
    />
  );
}
