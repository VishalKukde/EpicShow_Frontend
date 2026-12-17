"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type ThemeMode = "light" | "dark";

type ThemeState = {
  mode: ThemeMode;
  activeUserId: string | null;
  lastUserId: string | null;
  userThemes: Record<string, ThemeMode>;
  initializeForUser: (userId: string | null, fallback?: ThemeMode) => void;
  setTheme: (mode: ThemeMode) => void;
  setThemeForUser: (userId: string | null, mode: ThemeMode) => void;
  toggleTheme: () => void;
};

const guestKey = "guest";

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      // Always light at first. React hydrates with this initial state, matching
      // the server, then re-renders with the saved choice restored by persist.
      mode: "light",
      activeUserId: null,
      lastUserId: null,
      userThemes: {},

      // Guests are always light. A signed-in user gets the choice saved in this
      // browser, or `fallback` (their account preference) if there is none.
      initializeForUser: (userId, fallback = "light") => {
        set({
          activeUserId: userId,
          lastUserId: userId ?? get().lastUserId,
          mode: userId ? get().userThemes[userId] || fallback : "light",
        });
      },

      setTheme: (mode) => {
        const key = get().activeUserId || guestKey;
        set((state) => ({
          mode,
          userThemes: {
            ...state.userThemes,
            [key]: mode,
          },
        }));
      },
      setThemeForUser: (userId, mode) => {
        const key = userId || guestKey;
        set((state) => ({
          userThemes: {
            ...state.userThemes,
            [key]: mode,
          },
        }));
      },

      toggleTheme: () => {
        const next: ThemeMode = get().mode === "dark" ? "light" : "dark";
        get().setTheme(next);
      },
    }),
    {
      name: "user-theme-preferences-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        userThemes: state.userThemes,
        mode: state.mode,
        lastUserId: state.lastUserId,
      }),
    }
  )
);
