"use client";

import { Dispatch, SetStateAction, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { getTicketLimit } from "@/lib/proPerks";
import { speakReply } from "@/hooks/useVoiceInput";
import { pickSeats } from "@/lib/voice/plan";
import type { SeatWish } from "@/lib/voice/parse";
import { useBookingStore } from "@/store/bookingStore";
import { pageControls, useVoiceBookingStore } from "@/store/voiceBookingStore";
import type { SeatRow } from "@/types/Seat";

/** Lets the assistant choose seats on the seat page, holding them exactly as a tap would. */
export function useVoiceSeatControls(seats: SeatRow[], setSeats: Dispatch<SetStateAction<SeatRow[]>>, proceed: () => void) {
  const { user } = useAuth();

  // Refreshed on every render so the actions always see the seats on screen.
  useEffect(() => {
    if (!seats.length || !user) return;

    const selected = () => seats.flatMap((row) => row.seats).filter((seat) => seat.status === "selected");

    const show = () => {
      const booking = useBookingStore.getState();
      return { movieId: booking.item?._id, cinemaId: booking.venueId, showDate: booking.date, showSlot: booking.slot, userId: user.id };
    };
    const mark = (ids: string[], status: "selected" | "available") =>
      setSeats((rows) => rows.map((row) => ({ ...row, seats: row.seats.map((seat) => (ids.includes(seat.id) ? { ...seat, status } : seat)) })));
    const release = async (ids: string[]) => {
      if (!ids.length) return;
      await apiFetch("/seat/unlock", { method: "POST", notifyOnError: false, body: JSON.stringify({ ...show(), seatId: ids }) });
      mark(ids, "available");
    };

    const choose = async (wish: SeatWish) => {
      const current = selected();
      const count = wish.ids?.length ?? wish.count ?? (current.length || 0);
      if (!count) return "How many seats would you like?";
      const limit = getTicketLimit(user.membership);
      if (count > limit) return `Your plan allows ${limit} seats in one booking. How many would you like?`;

      const picked = pickSeats(seats, { ...wish, count }, user.preferences?.seat?.movieSeat ?? "middle");
      if (!picked) {
        return wish.ids?.length
          ? `${wish.ids.join(" and ")} can't all be booked. Try other seats.`
          : `I couldn't find ${count} seats together${wish.maxTotal || wish.maxEach ? " within that price" : ""}. Try fewer seats or another part of the hall.`;
      }

      const wanted = picked.map((seat) => seat.id);
      const held: string[] = [];
      try {
        await release(current.map((seat) => seat.id).filter((id) => !wanted.includes(id)));
        for (const id of wanted) {
          if (current.some((seat) => seat.id === id)) {
            held.push(id);
            continue;
          }
          const res = await apiFetch("/seat/lock", { method: "POST", notifyOnError: false, body: JSON.stringify({ ...show(), seatId: id }) });
          if (res.expireAt) useBookingStore.getState().setExpireAt(res.expireAt);
          held.push(id);
          mark([id], "selected");
        }
      } catch {
        await release(held).catch(() => {});
        return "Someone else just took one of those seats. Say it again and I'll look for others.";
      }

      const total = picked.reduce((sum, seat) => sum + seat.price, 0);
      return `I've held ${wanted.join(", ")} for ₹${total}. Say “continue” to check out, or ask for different seats.`;
    };

    pageControls.seats = {
      choose,
      clear: async () => {
        await release(selected().map((seat) => seat.id)).catch(() => {});
        return "Seats cleared.";
      },
      proceed: () => {
        if (!selected().length) return "Choose your seats first, for example “two in the middle”.";
        proceed();
        return "Here is your summary. Check it, then say “continue” to go to payment.";
      },
    };
    return () => {
      pageControls.seats = undefined;
    };
  });

  // Seats asked for before this page was open.
  const ready = seats.length > 0 && Boolean(user);
  useEffect(() => {
    if (!ready) return;
    const store = useVoiceBookingStore.getState();
    const draft = store.activeDraft();
    const booking = useBookingStore.getState();
    if (!draft?.seats || draft.itemId !== booking.item?._id || !pageControls.seats) return;
    const wish = draft.seats;
    store.setDraft({ ...draft, seats: undefined });
    void pageControls.seats.choose(wish).then((reply) => {
      store.setReply(reply);
      speakReply(reply);
    });
  }, [ready]);
}
