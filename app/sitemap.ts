import type { MetadataRoute } from "next";
import { SITE_URL, fetchPublic, isoDate } from "@/lib/seo";

type Item = { _id: string; updatedAt?: string; createdAt?: string };

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [movies, events, sports, gaming] = await Promise.all([
    fetchPublic<Item[]>("/movies"),
    fetchPublic<Item[]>("/events"),
    fetchPublic<Item[]>("/sports"),
    fetchPublic<Item[]>("/gaming"),
  ]);

  const now = new Date();
  const section = (path: string, changeFrequency: "daily" | "weekly", priority: number) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  });

  const detail = (base: string, items: Item[] | null, priority: number) =>
    (Array.isArray(items) ? items : []).map((item) => ({
      url: `${SITE_URL}${base}/${item._id}`,
      lastModified: isoDate(item.updatedAt || item.createdAt) || now,
      changeFrequency: "weekly" as const,
      priority,
    }));

  return [
    section("/", "daily", 1),
    section("/movies", "daily", 0.9),
    section("/events", "daily", 0.9),
    section("/sports", "daily", 0.9),
    section("/gaming", "daily", 0.8),
    section("/offers", "weekly", 0.5),
    section("/testimonial", "weekly", 0.3),
    section("/disclaimer", "weekly", 0.2),
    ...detail("/movies", movies, 0.8),
    ...detail("/events", events, 0.7),
    ...detail("/sports", sports, 0.7),
    ...detail("/gaming", gaming, 0.7),
  ];
}
