"use client";

import { Dispatch, SetStateAction, useEffect } from "react";
import { speakReply } from "@/hooks/useVoiceInput";
import { parseCommand } from "@/lib/voice/parse";
import { pickTickets } from "@/lib/voice/plan";
import { pageControls, useVoiceBookingStore } from "@/store/voiceBookingStore";
import type { Event } from "@/types/Event";

/** Lets the assistant set ticket quantities on an event's ticket page. */
export function useVoiceTicketControls(
  event: Event | null,
  quantities: Record<string, number>,
  setQuantities: Dispatch<SetStateAction<Record<string, number>>>,
  proceed: () => void
) {
  useEffect(() => {
    if (!event) return;
    pageControls.tickets = {
      mentions: (text) => {
        const said = text.toLowerCase().replace(/[^a-z0-9]/g, "");
        return event.ticketTypes.some((tier) => said.includes(tier.name.toLowerCase().replace(/[^a-z0-9]/g, "")));
      },
      choose: (text) => {
        const picked = pickTickets(text.toLowerCase(), event.ticketTypes, parseCommand(text).seats);
        if (typeof picked === "string") return picked;
        setQuantities(picked);
        const lines = event.ticketTypes.filter((tier) => picked[tier.key]);
        const total = lines.reduce((sum, tier) => sum + tier.price * picked[tier.key], 0);
        return `${lines.map((tier) => `${picked[tier.key]} × ${tier.name}`).join(", ")} for ₹${total}. Say “continue” to check out.`;
      },
      clear: () => {
        setQuantities({});
        return "Tickets cleared.";
      },
      proceed: () => {
        if (!Object.values(quantities).some(Boolean)) return "Choose your tickets first, for example “two regular”.";
        proceed();
        return "Checking your tickets. Then say “continue” to go to payment.";
      },
    };
    return () => {
      pageControls.tickets = undefined;
    };
  });

  // Tickets asked for before this page was open.
  const eventId = event?._id;
  useEffect(() => {
    if (!eventId) return;
    const store = useVoiceBookingStore.getState();
    const draft = store.activeDraft();
    if (!draft?.tickets || draft.itemId !== eventId || !pageControls.tickets) return;
    const text = draft.tickets;
    store.setDraft({ ...draft, tickets: undefined });
    const reply = pageControls.tickets.choose(text);
    store.setReply(reply);
    speakReply(reply);
  }, [eventId]);
}
