// Shared helpers for search-engine metadata. Server-side only (used by layouts, sitemap, robots).

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://epicshow.vercel.app").replace(/\/$/, "");
export const SITE_NAME = "Epic Show";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

/** GET a public API route for metadata. Returns null on any failure so a page never breaks over SEO. */
export async function fetchPublic<T>(path: string, revalidate = 60 * 60): Promise<T | null> {
  if (!API_URL) return null;
  try {
    const res = await fetch(`${API_URL}${path}`, {
      headers: { Accept: "application/json" },
      next: { revalidate },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function clean(value: string | null | undefined, fallback: string, max: number) {
  const text = (value || "").replace(/\s+/g, " ").trim() || fallback;
  return text.length <= max ? text : `${text.slice(0, max - 1).trim()}…`;
}

export function absoluteUrl(value?: string | null) {
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_URL}${value.startsWith("/") ? "" : "/"}${value}`;
}

export function isoDate(value?: string | null) {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

/** Escapes "<" so the JSON can sit safely inside a <script> tag. */
export function jsonLdString(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
