"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { SeatRow } from "@/types/Seat";
import { useAuth } from "@/context/AuthContext";

type BookingForSeatLayout = {
  type?: string | null;
  venueId: string | null;
  item: { _id: string } | null;
  date: string | null;
  slot: string | null;
};

export function useSeatLayout(booking: BookingForSeatLayout) {
  const { user } = useAuth();
  const [seats, setSeats] = useState<SeatRow[]>([]);
  // Callers often build `booking` on every render, so depend on its fields only.
  const type = booking?.type;
  const venueId = booking?.venueId;
  const movieId = booking?.item?._id;
  const date = booking?.date;
  const slot = booking?.slot;
  const userId = user?.id;

  useEffect(() => {
    if (type && !["movie", "event"].includes(type)) return;
    if (!venueId || !movieId || !date || !slot) return;

    let ignore = false;

    const fetchSeats = async () => {
      try {
        const layout = await apiFetch(
          `/seat/${venueId}` +
          `?movieId=${movieId}` +
          `&showDate=${date}` +
          `&showSlot=${encodeURIComponent(slot)}` +
          `&userId=${userId ?? ""}`,
          { publicRequest: true }
        );

        if (!ignore) setSeats(layout);
      } catch (err) {
        console.error("Failed to load seats", err);
      }
    };

    fetchSeats();

    return () => {
      ignore = true;
    };
  }, [type, venueId, movieId, date, slot, userId]);

  return { seats, setSeats };
}
