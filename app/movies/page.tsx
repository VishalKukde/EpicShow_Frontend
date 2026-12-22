import MoviesClient from "./MoviesClient";
import JsonLd from "@/components/seo/JsonLd";
import { SITE_URL, fetchPublic } from "@/lib/seo";
import type { Movie } from "@/types/Movie";

// The list is loaded on the server, so search engines receive it in the first HTML.
export const revalidate = 300;

export default async function MoviesPage() {
  const data = await fetchPublic<Movie[]>("/movies", 300);
  const initial = Array.isArray(data) ? data : undefined;
  const listed = (initial ?? []).slice(0, 20);

  return (
    <>
      {listed.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Movies on Epic Show",
            itemListElement: listed.map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: item.name,
              url: `${SITE_URL}/movies/${item._id}`,
            })),
          }}
        />
      )}
      <MoviesClient initial={initial} />
    </>
  );
}
