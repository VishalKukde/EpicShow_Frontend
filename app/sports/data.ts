import type { Movie } from "@/types/Movie";

export type SportMatch = {
  _id: string;
  league: string;
  matchNo: string;
  teamA: string;
  teamB: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g. 07:30 PM
  venue: string;
  venueId: string;
  city: string;
  imageUrl: string;
  description: string;
  durationMinutes: number;
  rating: number;
  language: string;
  genres: string[];
  prices: {
    standard: number;
    premium: number;
    vip: number;
  };
};

export const toSportBookingItem = (match: SportMatch): Movie => ({
  _id: match._id,
  name: `${match.teamA} vs ${match.teamB}`,
  description: match.description,
  genre: match.genres,
  imageUrl: match.imageUrl,
  language: match.language,
  runtimeMinutes: match.durationMinutes,
  rating: match.rating,
  releaseDate: match.date,
});

/**
 * A match stops being bookable once its date has passed. Shared by the sports
 * listing, the match page and the seat layout so the rule stays in one place.
 */
export const isMatchCompleted = (date: string) => {
  const matchTime = new Date(`${date}T00:00:00`).getTime();
  if (Number.isNaN(matchTime)) return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return matchTime < startOfToday;
};

/** "07:30 PM" / "19:30" -> hours and minutes, or null. */
const parseClock = (time?: string) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec((time || "").trim());
  if (!m) return null;
  let hours = Number(m[1]) % 12;
  if (/pm/i.test(m[3] || "")) hours += 12;
  if (!m[3]) hours = Number(m[1]);
  return { hours, minutes: Number(m[2]) };
};

/** True once the kick-off time (not just the date) has passed. Used to hide played matches from the public list. */
export const hasMatchStarted = (date: string, time?: string) => {
  const start = new Date(`${date}T00:00:00`);
  if (Number.isNaN(start.getTime())) return false;
  const clock = parseClock(time);
  if (clock) start.setHours(clock.hours, clock.minutes, 0, 0);
  else start.setHours(23, 59, 59, 999); // no usable time: treat as ending at the end of the day
  return start.getTime() <= Date.now();
};

export const MATCH_COMPLETED_MESSAGE =
  "This match has already been played. Booking is closed.";
