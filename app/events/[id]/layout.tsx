import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { SITE_URL, absoluteUrl, clean, fetchPublic, isoDate } from "@/lib/seo";

type EventDoc = {
  _id: string;
  title?: string;
  description?: string;
  city?: string;
  venue?: string;
  address?: string;
  startDateTime?: string;
  endDateTime?: string;
  bannerImage?: string;
  ticketTypes?: { name?: string; price?: number }[];
};

const load = (id: string) => fetchPublic<EventDoc>(`/events/${encodeURIComponent(id)}`, 60 * 30);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const event = await load(id);
  if (!event?.title) return { title: "Event tickets", alternates: { canonical: `/events/${id}` } };

  const where = [event.venue, event.city].filter(Boolean).join(", ");
  const title = clean(`${event.title}${event.city ? ` in ${event.city}` : ""} – Book Tickets`, "Event tickets", 70);
  const description = clean(
    `${event.title}${where ? ` at ${where}` : ""}. ${event.description || "Book event tickets online on Epic Show."}`,
    "Book event tickets online on Epic Show.",
    160,
  );
  const image = absoluteUrl(event.bannerImage);

  return {
    title,
    description,
    alternates: { canonical: `/events/${id}` },
    openGraph: { title, description, url: `${SITE_URL}/events/${id}`, type: "website", ...(image ? { images: [{ url: image }] } : {}) },
    twitter: { card: "summary_large_image", title, description, ...(image ? { images: [image] } : {}) },
  };
}

export default async function EventDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = await load(id);
  const prices = (event?.ticketTypes || []).map((t) => t.price).filter((p): p is number => typeof p === "number");

  return (
    <>
      {event?.title && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Event",
            name: event.title,
            description: clean(event.description, event.title, 300),
            startDate: isoDate(event.startDateTime),
            endDate: isoDate(event.endDateTime),
            eventStatus: "https://schema.org/EventScheduled",
            eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
            image: absoluteUrl(event.bannerImage),
            location: {
              "@type": "Place",
              name: event.venue || event.city,
              address: event.address || event.city,
            },
            offers: prices.length
              ? {
                  "@type": "Offer",
                  url: `${SITE_URL}/events/${id}`,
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
