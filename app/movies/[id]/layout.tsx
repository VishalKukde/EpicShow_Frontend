import type { Metadata } from "next";
import { headers } from "next/headers";
import JsonLd from "@/components/seo/JsonLd";

type MovieMetadataPayload = {
  name?: string;
  description?: string;
  imageUrl?: string;
  genre?: string[];
  language?: string;
  runtimeMinutes?: number;
  releaseDate?: string;
  rating?: number;
  avg_rating?: number;
  total_reviews?: number;
};

const DEFAULT_DESCRIPTION =
  "Book movie tickets with premium seats, quick checkout, and live show timings on Epic Show.";

function sanitizeText(
  value: string | null | undefined,
  fallback: string,
  maxLength: number
) {
  const normalized = (value || "").replace(/\s+/g, " ").trim();
  const selected = normalized || fallback;

  if (selected.length <= maxLength) {
    return selected;
  }

  return `${selected.slice(0, maxLength - 1).trim()}…`;
}

function titleFromIdentifier(identifier: string) {
  return identifier
    .replace(/[-_]+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

async function fetchMovie(id: string): Promise<MovieMetadataPayload | null> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) {
    return null;
  }

  try {
    const response = await fetch(`${baseUrl}/movies/${encodeURIComponent(id)}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 * 60 * 6 },
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as
      | MovieMetadataPayload
      | { movie?: MovieMetadataPayload }
      | null;

    if (!payload || typeof payload !== "object") {
      return null;
    }

    if ("movie" in payload) {
      return payload.movie || null;
    }

    return payload as MovieMetadataPayload;
  } catch {
    return null;
  }
}

async function resolveBaseUrl() {
  const headerStore = await headers();
  const forwardedHost = headerStore.get("x-forwarded-host");
  const host = forwardedHost || headerStore.get("host");
  const forwardedProto = headerStore.get("x-forwarded-proto");

  if (host) {
    const protocol =
      forwardedProto || (host.includes("localhost") ? "http" : "https");
    return `${protocol}://${host}`;
  }

  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const movie = await fetchMovie(id);
  const baseUrl = await resolveBaseUrl();

  const movieTitle = sanitizeText(movie?.name, titleFromIdentifier(id), 72);
  const pageTitle = `${movieTitle} | Epic Show`;
  const description = sanitizeText(movie?.description, DEFAULT_DESCRIPTION, 160);
  const pageUrl = `${baseUrl}/movies/${encodeURIComponent(id)}`;

  const ogParams = new URLSearchParams({
    eventId: id,
    title: movieTitle,
    description,
  });

  if (movie?.imageUrl) {
    ogParams.set("poster", movie.imageUrl);
  }

  const ogImageUrl = `${baseUrl}/api/og?${ogParams.toString()}`;

  return {
    title: pageTitle,
    description,
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title: movieTitle,
      description,
      type: "website",
      url: pageUrl,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${movieTitle} cinematic poster`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: movieTitle,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function MovieDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const movie = await fetchMovie(id);
  const baseUrl = await resolveBaseUrl();
  const reviews = movie?.total_reviews || 0;
  const released = movie?.releaseDate ? new Date(movie.releaseDate) : null;

  return (
    <>
      {movie?.name && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Movie",
            name: movie.name,
            description: sanitizeText(movie.description, DEFAULT_DESCRIPTION, 300),
            image: movie.imageUrl,
            url: `${baseUrl}/movies/${encodeURIComponent(id)}`,
            genre: movie.genre,
            inLanguage: movie.language,
            duration: movie.runtimeMinutes ? `PT${movie.runtimeMinutes}M` : undefined,
            datePublished: released && !Number.isNaN(released.getTime()) ? released.toISOString().slice(0, 10) : undefined,
            aggregateRating:
              reviews > 0 && movie.avg_rating
                ? { "@type": "AggregateRating", ratingValue: movie.avg_rating, reviewCount: reviews, bestRating: 5, worstRating: 1 }
                : undefined,
          }}
        />
      )}
      {children}
    </>
  );
}
