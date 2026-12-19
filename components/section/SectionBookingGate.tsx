"use client";

import { useEffect } from "react";
import Link from "next/link";
import { CalendarClock, Construction } from "lucide-react";
import { useThemeStore } from "@/store/themeStore";
import {
  DEFAULT_DISABLED_MESSAGE,
  useSectionStore,
  type SectionKey,
} from "@/store/sectionStore";

/**
 * Whether booking is open for a section. Admins control this from
 * Admin → System → Settings → Sections.
 */
export function useSectionBooking(key: SectionKey) {
  const fetchSections = useSectionStore((s) => s.fetchSections);
  const section = useSectionStore((s) => s.sections[key]);
  const loaded = useSectionStore((s) => s.loaded);

  useEffect(() => {
    void fetchSections();
  }, [fetchSections]);

  const live = section?.live !== false;

  return {
    /** False while the section is hidden behind a "coming soon" page. */
    live,
    /** Optimistic: stays open until we know otherwise, so nothing flickers. */
    enabled: live && section?.bookingEnabled !== false,
    loaded,
    message: live ? section?.message?.trim() || DEFAULT_DISABLED_MESSAGE : comingSoonMessage(key, section?.label),
    label: section?.label ?? key,
  };
}

const comingSoonMessage = (key: SectionKey, label?: string) =>
  key === "sports" ? "IPL 2027 fixtures will go live soon." : `${label || key} is coming soon.`;

export const SECTION_DISABLED_TITLE = "Booking is currently unavailable";

/** Inline banner for list and detail pages. */
export function SectionBookingBanner({
  message,
  className = "",
}: {
  message?: string;
  className?: string;
}) {
  const dark = useThemeStore((s) => s.mode === "dark");

  return (
    <div
      role="status"
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${
        dark
          ? "border-amber-500/30 bg-amber-500/10 text-amber-200"
          : "border-amber-200 bg-amber-50 text-amber-800"
      } ${className}`}
    >
      <span
        className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl ${
          dark ? "bg-amber-500/20 text-amber-300" : "bg-amber-100 text-amber-700"
        }`}
      >
        <Construction className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-bold">{SECTION_DISABLED_TITLE}</p>
        <p className={`mt-0.5 text-xs leading-relaxed sm:text-[13px] ${dark ? "text-amber-200/80" : "text-amber-700"}`}>
          {message || DEFAULT_DISABLED_MESSAGE}
        </p>
      </div>
    </div>
  );
}

/** Full-page notice shown when a booking URL is opened while the section is off. */
export function SectionBookingScreen({
  message,
  backHref,
  backLabel = "Go back",
}: {
  message?: string;
  backHref: string;
  backLabel?: string;
}) {
  const dark = useThemeStore((s) => s.mode === "dark");

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-24">
      <div
        className={`w-full max-w-md rounded-3xl border p-7 text-center shadow-sm ${
          dark ? "border-zinc-800 bg-zinc-900/80" : "border-slate-200 bg-white"
        }`}
      >
        <span
          className={`mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl ${
            dark ? "bg-amber-500/15 text-amber-300" : "bg-amber-50 text-amber-600"
          }`}
        >
          <CalendarClock className="h-7 w-7" />
        </span>
        <h1 className={`text-xl font-bold ${dark ? "text-zinc-50" : "text-slate-900"}`}>
          {SECTION_DISABLED_TITLE}
        </h1>
        <p className={`mt-2 text-sm leading-relaxed ${dark ? "text-zinc-400" : "text-slate-600"}`}>
          {message || DEFAULT_DISABLED_MESSAGE}
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href={backHref}
            className={`inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition ${
              dark ? "bg-indigo-600 hover:bg-indigo-500" : "bg-gray-900 hover:bg-gray-800"
            }`}
          >
            {backLabel}
          </Link>
          <Link
            href="/explore"
            className={`inline-flex items-center justify-center rounded-xl border px-5 py-2.5 text-sm font-semibold transition ${
              dark
                ? "border-zinc-700 text-zinc-200 hover:bg-zinc-800"
                : "border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            Explore other experiences
          </Link>
        </div>
      </div>
    </div>
  );
}

/**
 * Wraps a booking route (seat layout, review, payment). Renders the notice
 * instead of the page while the section is switched off.
 */
export function SectionBookingGuard({
  section,
  backHref,
  backLabel,
  children,
}: {
  section: SectionKey;
  backHref: string;
  backLabel?: string;
  children: React.ReactNode;
}) {
  const { enabled, loaded, message } = useSectionBooking(section);

  if (loaded && !enabled) {
    return <SectionBookingScreen message={message} backHref={backHref} backLabel={backLabel} />;
  }

  return <>{children}</>;
}
