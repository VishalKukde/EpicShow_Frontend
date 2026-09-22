"use client";

import type { Gaming } from "@/types/Gaming";
import {
  CategoryPosterBadge,
  CategoryPosterCard,
} from "@/app/components/category/CategoryCard";
import { EVENT_COMPLETED_MESSAGE, isEventCompleted } from "../data";

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(date);
};

const formatTime = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function GamingCard({ item, priority = false }: { item: Gaming; priority?: boolean }) {
  const rawImageUrl = item.imageUrl?.trim() || "";
  const normalizedImageUrl = rawImageUrl.startsWith("/public/")
    ? rawImageUrl.replace("/public", "")
    : rawImageUrl;
  const imageSrc = normalizedImageUrl || "/assets/category/Gaming.png";
  const completed = isEventCompleted(item.startDateTime);

  return (
    <CategoryPosterCard
      href={`/gaming/${item._id}`}
      imageUrl={imageSrc}
      alt={item.title}
      priority={priority}
      disabled={completed}
      disabledTitle={EVENT_COMPLETED_MESSAGE}
      topLeft={
        completed ? (
          <CategoryPosterBadge>Booking closed</CategoryPosterBadge>
        ) : (
          <CategoryPosterBadge tone="amber">Upcoming</CategoryPosterBadge>
        )
      }
      topRight={
        completed ? undefined : (
          <CategoryPosterBadge tone="amber">
            <span>₹</span>
            <span>{item.price?.toLocaleString() ?? "--"}</span>
          </CategoryPosterBadge>
        )
      }
      caption={
        <>
          <p className="text-sm font-semibold line-clamp-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
            {item.title}
          </p>
          <p className="mt-1 text-[11px] font-medium text-white/85 line-clamp-1">
            {formatDate(item.startDateTime)}
            {item.startDateTime ? ` • ${formatTime(item.startDateTime)}` : ""}
          </p>
          <p className="mt-0.5 text-[11px] text-white/70 line-clamp-1">
            {item.venue} • {item.city}
          </p>
        </>
      }
    />
  );
}
