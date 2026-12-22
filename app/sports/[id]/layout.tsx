import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { SITE_URL, absoluteUrl, clean, fetchPublic } from "@/lib/seo";

type SportDoc = {
  _id: string;
  league?: string;
  teamA?: string;
  teamB?: string;
  date?: string;
  time?: string;
  venue?: string;
  city?: string;
  imageUrl?: string;
  description?: string;
  prices?: { standard?: number; premium?: number; vip?: number };
};

const load = (id: string) => fetchPublic<SportDoc>(`/sports/${encodeURIComponent(id)}`, 60 * 30);

function startsAt(match: SportDoc) {
  if (!match.date) return undefined;
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(match.time || "");
  if (!m) return match.date;
  let hour = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") hour += 12;
  return `${match.date}T${String(hour).padStart(2, "0")}:${m[2]}:00+05:30`;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const match = await load(id);
  if (!match?.teamA || !match?.teamB) return { title: "Sports tickets", alternates: { canonical: `/sports/${id}` } };

  const versus = `${match.teamA} vs ${match.teamB}`;
  const where = [match.venue, match.city].filter(Boolean).join(", ");
  const title = clean(`${versus}${match.league ? ` ${match.league}` : ""} Tickets${match.city ? ` – ${match.city}` : ""}`, "Sports tickets", 70);
  const description = clean(
    `Book ${versus}${match.league ? ` (${match.league})` : ""} tickets${where ? ` at ${where}` : ""}${match.date ? ` on ${match.date}` : ""}. ${match.description || ""}`,
    "Book sports match tickets on Epic Show.",
    160,
  );
  const image = absoluteUrl(match.imageUrl);

  return {
    title,
    description,
    alternates: { canonical: `/sports/${id}` },
    openGraph: { title, description, url: `${SITE_URL}/sports/${id}`, type: "website", ...(image ? { images: [{ url: image }] } : {}) },
    twitter: { card: "summary_large_image", title, description, ...(image ? { images: [image] } : {}) },
  };
}

export default async function SportDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const match = await load(id);
  const prices = Object.values(match?.prices || {}).filter((p): p is number => typeof p === "number");

  return (
    <>
      {match?.teamA && match?.teamB && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "SportsEvent",
            name: `${match.teamA} vs ${match.teamB}`,
            description: clean(match.description, `${match.teamA} vs ${match.teamB}`, 300),
            startDate: startsAt(match),
            eventStatus: "https://schema.org/EventScheduled",
            eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
            image: absoluteUrl(match.imageUrl),
            homeTeam: { "@type": "SportsTeam", name: match.teamA },
            awayTeam: { "@type": "SportsTeam", name: match.teamB },
            location: { "@type": "Place", name: match.venue || match.city, address: match.city },
            offers: prices.length
              ? {
                  "@type": "Offer",
                  url: `${SITE_URL}/sports/${id}`,
                  price: Math.min(...prices),
                  priceCurrency: "INR",
                  availability: "https://schema.org/InStock",
                }
              : undefined,
          }}
        />
      )}
      {children}
    </>
  );
}
