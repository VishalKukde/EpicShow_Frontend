import SportsClient from "./SportsClient";
import JsonLd from "@/components/seo/JsonLd";
import { SITE_URL, fetchPublic } from "@/lib/seo";
import type { SportMatch } from "./data";

// The list is loaded on the server, so search engines receive it in the first HTML.
export const revalidate = 300;

export default async function SportsPage() {
  const data = await fetchPublic<SportMatch[]>("/sports", 300);
  const initial = Array.isArray(data) ? data : undefined;
  const listed = (initial ?? []).slice(0, 20);

  return (
    <>
      {listed.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Sports matches on Epic Show",
            itemListElement: listed.map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: `${item.teamA} vs ${item.teamB}`,
              url: `${SITE_URL}/sports/${item._id}`,
            })),
          }}
        />
      )}
      <SportsClient initial={initial} />
    </>
  );
}
