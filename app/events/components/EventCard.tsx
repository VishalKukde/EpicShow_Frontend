"use client";

import Image from "next/image";
import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import type { Event } from "@/types/Event";
import {
  EVENT_CATEGORY_LABELS,
  eventImage,
  formatEventDate,
  formatEventTime,
  isPastEvent,
  isRemoteImage,
} from "../data";

/** Poster tile with the details underneath, the same layout as the movie list. */
export default function EventCard({ event, priority = false }: { event: Event; priority?: boolean }) {
  const image = eventImage(event);
  const past = isPastEvent(event);
  const soldOut = !past && event.availableSeats === 0;
  const label = event.isFeatured ? "Featured" : (EVENT_CATEGORY_LABELS[event.category] ?? "Event");

  const card = (
    <div
      className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.07)] transition-all duration-300 ease-out dark:border-zinc-800/80 dark:bg-zinc-900/90 ${
        past ? "opacity-70 grayscale-[0.35]" : "sm:hover:-translate-y-1 sm:hover:shadow-[0_22px_45px_rgba(15,23,42,0.12)]"
      }`}
    >
      <div className="relative aspect-[3/4] overflow-hidden">
        <Image
          src={image}
          alt={event.title}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          priority={priority}
          unoptimized={isRemoteImage(image)}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

        <span
          className={`absolute left-2 top-2 max-w-[75%] truncate rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] backdrop-blur-md ${
            past
              ? "border border-white/30 bg-black/40 text-white"
              : event.isFeatured
                ? "border border-amber-400/50 bg-amber-500/40 text-amber-100"
                : "border border-white/30 bg-black/30 text-white"
          }`}
        >
          {past ? "Closed" : label}
        </span>

        {!past && (
          <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-bold text-amber-300 backdrop-blur-md">
            {soldOut ? "Sold out" : `₹${event.price.toLocaleString("en-IN")}`}
          </span>
        )}
      </div>

      <div className="space-y-0.5 px-2.5 pb-3 pt-2.5">
        <h3 className="line-clamp-1 text-sm font-bold leading-snug text-slate-900 dark:text-zinc-100">{event.title}</h3>
        <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
          <CalendarDays size={11} className="shrink-0" />
          <span className="line-clamp-1">
            {formatEventDate(event.startDateTime)} · {formatEventTime(event.startDateTime)}
          </span>
        </p>
        <p className="flex items-center gap-1 text-[11px] text-slate-400 dark:text-zinc-500">
          <MapPin size={11} className="shrink-0" />
          <span className="line-clamp-1">
            {event.venue}, {event.city}
          </span>
        </p>
      </div>
    </div>
  );

  if (past) {
    return (
      <div aria-disabled="true" title="This event is over" className="block min-w-0 cursor-not-allowed">
        {card}
      </div>
    );
  }

  return (
    <Link href={`/events/${event._id}`} className="group block min-w-0 transition-transform active:scale-[0.98]">
      {card}
    </Link>
  );
}

/** Loading placeholder matching the event card. */
export function EventCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-slate-200/70 dark:border-zinc-800">
      <div className="aspect-[3/4] bg-gray-200 dark:bg-zinc-800" />
      <div className="space-y-1.5 p-2.5">
        <div className="h-3.5 w-3/4 rounded bg-gray-200 dark:bg-zinc-800" />
        <div className="h-3 w-1/2 rounded bg-gray-200 dark:bg-zinc-800" />
      </div>
    </div>
  );
}
