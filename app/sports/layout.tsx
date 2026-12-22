import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Book Sports Tickets – IPL, Football & Live Matches",
  description:
    "Book tickets for live sports matches. Choose your stand and seats, and pay securely online with Epic Show.",
  alternates: { canonical: "/sports" },
  openGraph: {
    title: "Book Sports Tickets – IPL, Football & Live Matches",
    description: "Book tickets for live sports matches. Choose your stand and seats, and pay securely online with Epic Show.",
    url: "/sports",
  },
};

export default function SportsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
