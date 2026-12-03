import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { fetchSiteSettings } from "@/lib/cms-db";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const s = await fetchSiteSettings();
  const rules: MetadataRoute.Robots["rules"] = [
    {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/launch-check", "/health"],
    },
  ];

  if (s.robots_txt_allow_ai === "false") {
    rules.push({
      userAgent: ["GPTBot", "PerplexityBot", "Google-Extended", "ClaudeBot", "CCBot"],
      disallow: "/",
    });
  }

  return {
    rules,
    sitemap: SITE_URL + "/sitemap.xml",
  };
}
