import type { Metadata } from "next";
import { SectionLiveGate } from "@/components/section/SectionLiveGate";

export const metadata: Metadata = {
  title: "Book Event Tickets – Concerts, Comedy, Festivals & More",
  description: "Find and book tickets for live concerts, stand-up comedy, festivals and workshops near you. Pick your tickets and pay securely on Epic Show.",
  alternates: { canonical: "/events" },
  openGraph: { title: "Book Event Tickets – Concerts, Comedy, Festivals & More", description: "Find and book tickets for live concerts, stand-up comedy, festivals and workshops near you. Pick your tickets and pay securely on Epic Show.", url: "/events" },
};

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  return <SectionLiveGate section="events">{children}</SectionLiveGate>;
}
