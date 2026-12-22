"use client";

import { create } from "zustand";

type AskEpicAiState = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  /** The small search bar that opens from the launcher, before the full chat. */
  barOpen: boolean;
  openBar: () => void;
  closeBar: () => void;
  /** Booking by voice: the bar shows only the mic and close until it is ended. */
  voiceMode: boolean;
  startVoice: () => void;
  endVoice: () => void;
  /** A question typed in the bar, waiting for the chat to send it. */
  pendingPrompt: string | null;
  openWith: (prompt: string) => void;
  takePrompt: () => string | null;
};

export const useAskEpicAiStore = create<AskEpicAiState>((set, get) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  toggle: () => set((state) => ({ isOpen: !state.isOpen })),
  barOpen: false,
  openBar: () => set({ barOpen: true }),
  closeBar: () => set({ barOpen: false, voiceMode: false }),
  voiceMode: false,
  startVoice: () => set({ voiceMode: true }),
  endVoice: () => set({ voiceMode: false }),
  pendingPrompt: null,
  openWith: (prompt) => set({ pendingPrompt: prompt, barOpen: false, voiceMode: false, isOpen: true }),
  takePrompt: () => {
    const prompt = get().pendingPrompt;
    if (prompt) set({ pendingPrompt: null });
    return prompt;
  },
}));
