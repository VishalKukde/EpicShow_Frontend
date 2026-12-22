import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { SITE_URL, absoluteUrl, clean, fetchPublic, isoDate } from "@/lib/seo";

type GamingDoc = {
  _id: string;
  title?: string;
  description?: string;
  city?: string;
  venue?: string;
  startDateTime?: string;
  endDateTime?: string;
  price?: number;
  imageUrl?: string;
  organizer?: string;
  availableSeats?: number;
};

const load = (id: string) => fetchPublic<GamingDoc>(`/gaming/${encodeURIComponent(id)}`, 60 * 30);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const game = await load(id);
  if (!game?.title) return { title: "Gaming & esports tickets", alternates: { canonical: `/gaming/${id}` } };

  const where = [game.venue, game.city].filter(Boolean).join(", ");
  const title = clean(`${game.title}${game.city ? ` in ${game.city}` : ""} – Passes & Tickets`, "Gaming tickets", 70);
  const description = clean(
    `${game.title}${where ? ` at ${where}` : ""}. ${game.description || "Book gaming and esports passes on Epic Show."}`,
    "Book gaming and esports passes on Epic Show.",
    160,
  );
  const image = absoluteUrl(game.imageUrl);

  return {
    title,
    description,
    alternates: { canonical: `/gaming/${id}` },
    openGraph: { title, description, url: `${SITE_URL}/gaming/${id}`, type: "website", ...(image ? { images: [{ url: image }] } : {}) },
    twitter: { card: "summary_large_image", title, description, ...(image ? { images: [image] } : {}) },
  };
}

export default async function GamingDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const game = await load(id);

  return (
    <>
      {game?.title && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Event",
            name: game.title,
            description: clean(game.description, game.title, 300),
            startDate: isoDate(game.startDateTime),
            endDate: isoDate(game.endDateTime),
            eventStatus: "https://schema.org/EventScheduled",
            eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
            image: absoluteUrl(game.imageUrl),
            location: { "@type": "Place", name: game.venue || game.city, address: game.city },
            organizer: game.organizer ? { "@type": "Organization", name: game.organizer } : undefined,
            offers:
              typeof game.price === "number"
                ? {
                    "@type": "Offer",
                    url: `${SITE_URL}/gaming/${id}`,
                    price: game.price,
                    priceCurrency: "INR",
                    availability: game.availableSeats === 0 ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
                  }
                : undefined,
          }}
        />
      )}
      {children}
    </>
  );
}
