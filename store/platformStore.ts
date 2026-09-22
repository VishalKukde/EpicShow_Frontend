"use client";

import { create } from "zustand";
import { apiFetch } from "@/lib/api";
import { setTicketLimits } from "@/lib/proPerks";
import { platformSocket } from "@/lib/platformSocket";

export type AnnouncementTone = "info" | "warning" | "success";

export type PlatformSettings = {
    ticketLimits: { free: number; pro: number };
    seatHoldSeconds: { free: number; pro: number };
    rewards: { earnRate: number; proMultiplier: number };
    announcement: { enabled: boolean; message: string; tone: AnnouncementTone };
    registrationEnabled: boolean;
    updatedAt?: string | null;
};

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
    ticketLimits: { free: 2, pro: 5 },
    seatHoldSeconds: { free: 300, pro: 600 },
    rewards: { earnRate: 0.1, proMultiplier: 2 },
    announcement: { enabled: false, message: "", tone: "info" },
    registrationEnabled: true,
};

type PlatformState = {
    settings: PlatformSettings;
    loaded: boolean;
    loading: boolean;
    fetchSettings: (force?: boolean) => Promise<void>;
    setSettings: (settings: PlatformSettings) => void;
    /** Opens the live feed; returns a cleanup that closes it. */
    subscribe: () => () => void;
};

/** Fills in anything a payload omits, so a partial push can't blank a field. */
const merge = (payload: Partial<PlatformSettings> | null | undefined): PlatformSettings => ({
    ...DEFAULT_PLATFORM_SETTINGS,
    ...(payload ?? {}),
    ticketLimits: { ...DEFAULT_PLATFORM_SETTINGS.ticketLimits, ...(payload?.ticketLimits ?? {}) },
    seatHoldSeconds: { ...DEFAULT_PLATFORM_SETTINGS.seatHoldSeconds, ...(payload?.seatHoldSeconds ?? {}) },
    rewards: { ...DEFAULT_PLATFORM_SETTINGS.rewards, ...(payload?.rewards ?? {}) },
    announcement: { ...DEFAULT_PLATFORM_SETTINGS.announcement, ...(payload?.announcement ?? {}) },
});

let inFlight: Promise<void> | null = null;

export const usePlatformStore = create<PlatformState>((set, get) => ({
    settings: DEFAULT_PLATFORM_SETTINGS,
    loaded: false,
    loading: false,

    setSettings: (settings) => {
        // Keep the non-React seat-limit helper in step with the store.
        setTicketLimits(settings.ticketLimits);
        set({ settings, loaded: true });
    },

    fetchSettings: async (force = false) => {
        if (!force && (get().loaded || get().loading)) {
            if (inFlight) await inFlight;
            return;
        }

        set({ loading: true });
        inFlight = (async () => {
            try {
                const data = await apiFetch("/platform-settings", { publicRequest: true });
                get().setSettings(merge(data?.settings));
            } catch {
                // Never block the storefront because settings could not be read.
                set({ loaded: true });
            } finally {
                set({ loading: false });
                inFlight = null;
            }
        })();

        await inFlight;
    },

    subscribe: () => {
        const apply = (payload: Partial<PlatformSettings>) => {
            get().setSettings(merge(payload));
        };

        platformSocket.on("platform:settings", apply);
        if (!platformSocket.connected) platformSocket.connect();

        return () => {
            platformSocket.off("platform:settings", apply);
        };
    },
}));
