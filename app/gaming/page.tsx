import GamingClient from "./GamingClient";
import JsonLd from "@/components/seo/JsonLd";
import { SITE_URL, fetchPublic } from "@/lib/seo";
import type { Gaming } from "@/types/Gaming";

// The list is loaded on the server, so search engines receive it in the first HTML.
export const revalidate = 300;

export default async function GamingPage() {
  const data = await fetchPublic<Gaming[]>("/gaming", 300);
  const initial = Array.isArray(data) ? data : undefined;
  const listed = (initial ?? []).slice(0, 20);

  return (
    <>
      {listed.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Gaming and esports events on Epic Show",
            itemListElement: listed.map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: item.title,
              url: `${SITE_URL}/gaming/${item._id}`,
            })),
          }}
        />
      )}
      <GamingClient initial={initial} />
    </>
  );
}
