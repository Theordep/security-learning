import type { MetadataRoute } from "next";
import { getFlatPages } from "@/lib/content";
import { absoluteUrl } from "@/lib/site";

// No export estático, route handlers (incluindo os de metadados) precisam ser estáticos.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    ...getFlatPages().map((page) => ({
      url: absoluteUrl(page.href),
      changeFrequency: "monthly" as const,
      priority: page.isSection ? 0.8 : 0.6,
    })),
  ];
}
