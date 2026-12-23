"use client";

import Image from "next/image";
import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import type { Gaming } from "@/types/Gaming";
import { EVENT_COMPLETED_MESSAGE, isEventCompleted } from "../data";

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "2-digit", month: "short" }).format(date);
};

const formatTime = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
};

/** Poster tile with the details underneath, the same layout as the movie list. */
export default function GamingCard({ item, priority = false }: { item: Gaming; priority?: boolean }) {
  const rawImageUrl = item.imageUrl?.trim() || "";
  const normalizedImageUrl = rawImageUrl.startsWith("/public/") ? rawImageUrl.replace("/public", "") : rawImageUrl;
  const imageSrc = normalizedImageUrl || "/assets/category/Gaming.png";
  const completed = isEventCompleted(item.startDateTime);

  const card = (
    <div
      className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.07)] transition-all duration-300 ease-out dark:border-zinc-800/80 dark:bg-zinc-900/90 ${
        completed ? "opacity-70 grayscale-[0.35]" : "sm:hover:-translate-y-1 sm:hover:shadow-[0_22px_45px_rgba(15,23,42,0.12)]"
      }`}
    >
      <div className="relative aspect-[3/4] overflow-hidden">
        <Image
          src={imageSrc}
          alt={item.title}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          priority={priority}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

        <span
          className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] backdrop-blur-md ${
            completed
              ? "border border-white/30 bg-black/40 text-white"
              : "border border-amber-400/50 bg-amber-500/40 text-amber-100"
          }`}
        >
          {completed ? "Closed" : "Upcoming"}
        </span>

        {!completed && typeof item.price === "number" && (
          <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-bold text-amber-300 backdrop-blur-md">
            ₹{item.price.toLocaleString("en-IN")}
          </span>
        )}
      </div>

      <div className="space-y-0.5 px-2.5 pb-3 pt-2.5">
        <h3 className="line-clamp-1 text-sm font-bold leading-snug text-slate-900 dark:text-zinc-100">{item.title}</h3>
        <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
          <CalendarDays size={11} className="shrink-0" />
          <span className="line-clamp-1">
            {formatDate(item.startDateTime)}
            {item.startDateTime ? ` · ${formatTime(item.startDateTime)}` : ""}
          </span>
        </p>
        <p className="flex items-center gap-1 text-[11px] text-slate-400 dark:text-zinc-500">
          <MapPin size={11} className="shrink-0" />
          <span className="line-clamp-1">
            {item.venue}, {item.city}
          </span>
        </p>
      </div>
    </div>
  );

  if (completed) {
    return (
      <div aria-disabled="true" title={EVENT_COMPLETED_MESSAGE} className="block min-w-0 cursor-not-allowed">
        {card}
      </div>
    );
  }

  return (
    <Link href={`/gaming/${item._id}`} className="group block min-w-0 transition-transform active:scale-[0.98]">
      {card}
    </Link>
  );
}
