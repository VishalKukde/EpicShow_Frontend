"use client";

import { create } from "zustand";
import { apiFetch } from "@/lib/api";

export type SectionKey = "movies" | "sports" | "trains" | "gaming" | "events";

export const SECTION_KEYS: SectionKey[] = ["movies", "sports", "trains", "gaming", "events"];

export const SECTION_LABELS: Record<SectionKey, string> = {
  movies: "Movies",
  sports: "Sports",
  trains: "Trains",
  gaming: "Gaming",
  events: "Events",
};

export const DEFAULT_DISABLED_MESSAGE =
  "Booking for this section isn't open right now. Please check back soon.";

export type SectionSetting = {
  key: SectionKey;
  label?: string;
  /** False while an admin has hidden the section behind a "coming soon" page (sports only). */
  live?: boolean;
  bookingEnabled: boolean;
  message?: string;
  /** Hero design chosen in Admin > Settings (sports only for now). */
  heroStyle?: string;
  updatedAt?: string | null;
};

type SectionState = {
  sections: Record<SectionKey, SectionSetting>;
  loaded: boolean;
  loading: boolean;
  fetchSections: (force?: boolean) => Promise<void>;
  setSection: (section: SectionSetting) => void;
};

const defaults = () =>
  SECTION_KEYS.reduce((acc, key) => {
    acc[key] = { key, label: SECTION_LABELS[key], live: true, bookingEnabled: true, message: "" };
    return acc;
  }, {} as Record<SectionKey, SectionSetting>);

let inFlight: Promise<void> | null = null;

export const useSectionStore = create<SectionState>((set, get) => ({
  sections: defaults(),
  loaded: false,
  loading: false,

  setSection: (section) => {
    set((state) => ({ sections: { ...state.sections, [section.key]: section } }));
  },

  fetchSections: async (force = false) => {
    if (!force && (get().loaded || get().loading)) {
      if (inFlight) await inFlight;
      return;
    }

    set({ loading: true });
    inFlight = (async () => {
      try {
        const data = await apiFetch("/sections", {
          method: "GET",
          notifyOnError: false,
          publicRequest: true,
        });
        const list: SectionSetting[] = Array.isArray(data?.sections) ? data.sections : [];
        const next = defaults();
        list.forEach((section) => {
          if (SECTION_KEYS.includes(section.key)) {
            next[section.key] = {
              ...section,
              live: section.live !== false,
              bookingEnabled: section.bookingEnabled !== false,
            };
          }
        });
        set({ sections: next, loaded: true });
      } catch {
        // Keep the defaults (everything open) if settings can't be read.
        set({ loaded: true });
      } finally {
        set({ loading: false });
        inFlight = null;
      }
    })();

    await inFlight;
  },
}));
