"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { usePlatformStore } from "@/store/platformStore";

const TONES = {
    info: {
        icon: Info,
        className:
            "border-indigo-200 bg-indigo-50 text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/60 dark:text-indigo-100",
        iconClass: "text-indigo-600 dark:text-indigo-400",
    },
    warning: {
        icon: AlertTriangle,
        className:
            "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-100",
        iconClass: "text-amber-600 dark:text-amber-400",
    },
    success: {
        icon: CheckCircle2,
        className:
            "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-100",
        iconClass: "text-emerald-600 dark:text-emerald-400",
    },
} as const;

/** How long the banner stays up before closing itself. */
const AUTO_CLOSE_MS = 6000;

/**
 * Site-wide notice an admin publishes from Portal Settings.
 *
 * Also the bootstrap for the platform store, so the live seat limits are in
 * place before anyone reaches a seat map.
 */
export default function PlatformAnnouncement() {
    const settings = usePlatformStore((s) => s.settings);
    const fetchSettings = usePlatformStore((s) => s.fetchSettings);
    // Remembering WHICH message was dismissed means a new notice reappears,
    // without an effect that resets a boolean.
    const [dismissedMessage, setDismissedMessage] = useState<string | null>(null);

    const subscribe = usePlatformStore((s) => s.subscribe);

    useEffect(() => {
        void fetchSettings();
        // Admin saves are pushed over a socket, so the banner changes without a reload.
        return subscribe();
    }, [fetchSettings, subscribe]);

    const { enabled, message, tone } = settings.announcement;
    const showing = enabled && Boolean(message.trim()) && dismissedMessage !== message;

    // Close itself after a read-through. Keyed to the message, so a notice
    // pushed while this one is on screen restarts the countdown.
    useEffect(() => {
        if (!showing) return;
        const timer = window.setTimeout(() => setDismissedMessage(message), AUTO_CLOSE_MS);
        return () => window.clearTimeout(timer);
    }, [showing, message]);

    if (!showing) return null;

    const toneConfig = TONES[tone] ?? TONES.info;
    const Icon = toneConfig.icon;

    // The strip spans the page so the banner can centre, but only the banner
    // itself takes clicks.
    return (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] flex justify-center px-3 pt-3 sm:px-5">
            <div
                role="status"
                className={`pointer-events-auto inline-flex max-w-2xl items-start gap-3 rounded-2xl border px-4 py-2.5 shadow-lg backdrop-blur ${toneConfig.className}`}
            >
                <Icon size={16} className={`mt-0.5 shrink-0 ${toneConfig.iconClass}`} />
                {/* No flex-1: the text sizes the banner, rather than stretching it. */}
                <p className="m-0 text-xs font-semibold leading-relaxed">{message}</p>
                <button
                    type="button"
                    aria-label="Dismiss announcement"
                    onClick={() => setDismissedMessage(message)}
                    className="shrink-0 cursor-pointer rounded-full p-1 opacity-70 transition hover:opacity-100"
                >
                    <X size={14} />
                </button>
            </div>
        </div>
    );
}
