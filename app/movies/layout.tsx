import type { Metadata } from "next";
import { SectionLiveGate } from "@/components/section/SectionLiveGate";

export const metadata: Metadata = {
  title: "Book Movie Tickets Online – Now Showing & Upcoming",
  description: "Browse now-showing and upcoming movies, choose your cinema and seats in real time, and book movie tickets online with Epic Show.",
  alternates: { canonical: "/movies" },
  openGraph: { title: "Book Movie Tickets Online – Now Showing & Upcoming", description: "Browse now-showing and upcoming movies, choose your cinema and seats in real time, and book movie tickets online with Epic Show.", url: "/movies" },
};

export default function MoviesLayout({ children }: { children: React.ReactNode }) {
  return <SectionLiveGate section="movies">{children}</SectionLiveGate>;
}
