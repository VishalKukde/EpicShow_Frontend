import EventsClient from "./EventsClient";
import JsonLd from "@/components/seo/JsonLd";
import { SITE_URL, fetchPublic } from "@/lib/seo";
import type { Event } from "@/types/Event";

// The list is loaded on the server, so search engines receive it in the first HTML.
export const revalidate = 300;

export default async function EventsPage() {
  const data = await fetchPublic<Event[]>("/events", 300);
  const initial = Array.isArray(data) ? data : undefined;
  const listed = (initial ?? []).slice(0, 20);

  return (
    <>
      {listed.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Events on Epic Show",
            itemListElement: listed.map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: item.title,
              url: `${SITE_URL}/events/${item._id}`,
            })),
          }}
        />
      )}
      <EventsClient initial={initial} />
    </>
  );
}
