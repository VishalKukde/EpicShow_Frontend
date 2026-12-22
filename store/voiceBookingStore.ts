"use client";

import { create } from "zustand";
import type { SeatWish, TimeWish } from "@/lib/voice/parse";

/** What has been said so far about the booking being built. */
export type Draft = {
  /** The movie, event, match or game. */
  itemId: string;
  date?: string;
  cinema?: string;
  cinemaId?: string;
  cinemaName?: string;
  slot?: string;
  time?: TimeWish;
  seats?: SeatWish;
  /** The sentence that asked for event tickets, read once the ticket types are on screen. */
  tickets?: string;
  at: number;
};

// A half-finished request is forgotten after this long.
const DRAFT_MS = 10 * 60 * 1000;

/** The page on screen lends its own actions while it is open. */
export const pageControls: {
  seats?: {
    choose: (wish: SeatWish) => Promise<string>;
    clear: () => Promise<string>;
    proceed: () => string;
  };
  review?: { proceed: () => string };
  tickets?: {
    /** Whether the sentence names one of the ticket types on screen. */
    mentions: (text: string) => boolean;
    choose: (text: string) => string;
    clear: () => string;
    proceed: () => string;
  };
  pass?: { book: () => string };
} = {};

type VoiceBookingState = {
  draft: Draft | null;
  /** The last thing the assistant said; shown above the field. */
  reply: string;
  setDraft: (draft: Draft) => void;
  activeDraft: () => Draft | null;
  setReply: (reply: string) => void;
};

export const useVoiceBookingStore = create<VoiceBookingState>((set, get) => ({
  draft: null,
  reply: "",
  setDraft: (draft) => set({ draft: { ...draft, at: Date.now() } }),
  activeDraft: () => {
    const draft = get().draft;
    return draft && Date.now() - draft.at < DRAFT_MS ? draft : null;
  },
  setReply: (reply) => set({ reply }),
}));
