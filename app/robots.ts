import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/organizer",
          "/scan",
          "/profile",
          "/api/",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
          "/ticket/",
          "/split/",
          "/invite",
          "/dashboard",
          "/*/payment",
          "/*/review",
          "/*/seat-layout",
          "/*/tickets",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
