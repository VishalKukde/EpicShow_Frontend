import ActiveLanding from "@/components/landing";
import BackBlock from "@/components/landing/BackBlock";
import JsonLd from "@/components/seo/JsonLd";
import { loadLandingMovies } from "@/components/landing/shared/landingMovies";
import { SITE_URL } from "@/lib/seo";

// Which landing page renders here is controlled in components/landing/config.ts
// The movie lists are loaded on the server, so search engines receive them in the first HTML.
export const revalidate = 300;

export default async function LandingPage() {
  const initial = await loadLandingMovies(12);
  const listed = (initial?.nowShowing ?? []).slice(0, 10);

  return (
    <>
      <BackBlock />
      {listed.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Now showing movies",
            itemListElement: listed.map((movie, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: movie.title,
              url: `${SITE_URL}/movies/${movie.id}`,
            })),
          }}
        />
      )}
      <ActiveLanding initial={initial} />
    </>
  );
}
