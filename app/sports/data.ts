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

export const MATCH_COMPLETED_MESSAGE =
  "This match has already been played. Booking is closed.";
