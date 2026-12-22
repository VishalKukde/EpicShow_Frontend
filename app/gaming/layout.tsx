import type { Metadata } from "next";
import { SectionLiveGate } from "@/components/section/SectionLiveGate";

export const metadata: Metadata = {
  title: "Gaming & Esports Tickets – Tournaments and LAN Events",
  description: "Book passes for esports tournaments, LAN clashes and gaming carnivals. Live events with secure online booking on Epic Show.",
  alternates: { canonical: "/gaming" },
  openGraph: { title: "Gaming & Esports Tickets – Tournaments and LAN Events", description: "Book passes for esports tournaments, LAN clashes and gaming carnivals. Live events with secure online booking on Epic Show.", url: "/gaming" },
};

export default function GamingLayout({ children }: { children: React.ReactNode }) {
  return <SectionLiveGate section="gaming">{children}</SectionLiveGate>;
}
