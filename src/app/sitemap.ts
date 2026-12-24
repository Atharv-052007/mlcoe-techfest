import { events } from "@/lib/site";
import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/register`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/committees`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    ...events.map(({ id }) => ({
      url: `${siteUrl}/register/${id}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
