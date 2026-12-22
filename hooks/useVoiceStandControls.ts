"use client";

import { Dispatch, SetStateAction, useEffect } from "react";
import { speakReply } from "@/hooks/useVoiceInput";
import { pickStandSeats, type Stand } from "@/lib/voice/plan";
import type { SeatWish } from "@/lib/voice/parse";
import { pageControls, useVoiceBookingStore } from "@/store/voiceBookingStore";
import type { Seat, SeatRow } from "@/types/Seat";

type Options = {
  /** Set once seat availability has loaded. */
  matchId: string | undefined;
  layouts: Record<string, SeatRow[]>;
  stands: Stand[];
  selected: Seat[];
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  showStand: (standId: string) => void;
  limit: number;
  proceed: () => void;
};

/** Lets the assistant choose stadium seats. */
export function useVoiceStandControls({ matchId, layouts, stands, selected, setSelectedIds, showStand, limit, proceed }: Options) {
  useEffect(() => {
    if (!matchId) return;
    pageControls.seats = {
      choose: async (wish: SeatWish) => {
        const count = wish.ids?.length ?? wish.count ?? selected.length;
        if (!count) return "How many seats would you like? You can also say VIP, premium or standard.";
        if (count > limit) return `Your plan allows ${limit} seats in one booking. How many would you like?`;
        const picked = pickStandSeats(layouts, stands, { ...wish, count });
        if (!picked) return "I couldn't find those seats together. Try another stand, class or budget.";
        setSelectedIds(picked.seats.map((seat) => seat.id));
        showStand(picked.standId);
        const total = picked.seats.reduce((sum, seat) => sum + seat.price, 0);
        const stand = stands.find((item) => item.id === picked.standId);
        return `${picked.seats.map((seat) => seat.id).join(", ")} in ${stand?.label} for ₹${total}. Say “continue” to check out.`;
      },
      clear: async () => {
        setSelectedIds([]);
        return "Seats cleared.";
      },
      proceed: () => {
        if (!selected.length) return "Choose your seats first, for example “two VIP seats”.";
        proceed();
        return "Here is your summary. Check it, then say “continue” to go to payment.";
      },
    };
    return () => {
      pageControls.seats = undefined;
    };
  });

  // Seats asked for before this page was open.
  useEffect(() => {
    if (!matchId) return;
    const store = useVoiceBookingStore.getState();
    const draft = store.activeDraft();
    if (!draft?.seats || draft.itemId !== matchId || !pageControls.seats) return;
    const wish = draft.seats;
    store.setDraft({ ...draft, seats: undefined });
    void pageControls.seats.choose(wish).then((reply) => {
      store.setReply(reply);
      speakReply(reply);
    });
  }, [matchId]);
}
