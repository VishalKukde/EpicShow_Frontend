"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PetId } from "@/components/pet/sprites";

type PetState = {
  pet: PetId;
  /** Whether the pet is shown on the logo at all. Turning it off keeps the chosen pet. */
  enabled: boolean;
  setPet: (pet: PetId) => void;
  setEnabled: (enabled: boolean) => void;
};

/** Which pet lives on the logo, and whether it is out. Kept on this device; read once the page is up so server and browser agree. */
export const usePetStore = create<PetState>()(
  persist(
    (set) => ({
      pet: "poppy",
      enabled: true,
      // Choosing a pet also brings it back if it was hidden.
      setPet: (pet) => set({ pet, enabled: true }),
      setEnabled: (enabled) => set({ enabled }),
    }),
    {
      name: "epicshow-pet",
      version: 1,
      skipHydration: true,
      // Version 0 stored "off" as a pet.
      migrate: (stored) => {
        const old = (stored ?? {}) as { pet?: string };
        return old.pet === "off" ? { pet: "poppy", enabled: false } : { pet: old.pet ?? "poppy", enabled: true };
      },
    }
  )
);
