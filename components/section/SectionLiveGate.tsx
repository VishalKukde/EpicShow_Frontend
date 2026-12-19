"use client";

import type { SectionKey } from "@/store/sectionStore";
import { useSectionBooking } from "./SectionBookingGate";
import SectionComingSoon from "./SectionComingSoon";

/**
 * Wrap a whole section (list page, detail pages and booking steps) in its layout.
 * While an admin has the section hidden, customers see the coming-soon page instead.
 * Stays optimistic until the settings load, so a live section never flickers.
 */
export function SectionLiveGate({ section, children }: { section: Exclude<SectionKey, "sports">; children: React.ReactNode }) {
  const { live, loaded } = useSectionBooking(section);
  if (!loaded || live) return <>{children}</>;
  return <SectionComingSoon section={section} />;
}
