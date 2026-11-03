import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { listCategories, listMenuItems } from "@/lib/repository";

// Item and category URLs come from D1, so the sitemap is built per request.
export const dynamic = "force-dynamic";

// Every entry below must return 200. /guides/allergens/ was advertised by the
// previous sitemap but no such page existed, so it has been removed.
const staticPaths = [
  "/",
  "/menu/",
  "/shakes/",
  "/nutrition/",
  "/menu/prices/",
  "/hours/",
  "/locations/",
  "/tools/",
  "/tools/tray-builder/",
  "/tools/shake-mixer/",
  "/guides/how-to-order/",
  "/about/",
  "/methodology/",
  "/sources/",
  "/contact/",
  "/privacy/",
  "/terms/",
  "/disclaimer/",
  "/ai/",
  "/search/",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();

  for (const path of staticPaths) {
    entries.set(path, {
      url: SITE_URL + path,
      lastModified: now,
      changeFrequency: "weekly",
      priority: path === "/" ? 1 : 0.6,
    });
  }

  try {
    const [items, categories] = await Promise.all([listMenuItems(), listCategories()]);

    for (const category of categories) {
      const path = "/menu/category/" + category.slug + "/";
      entries.set(path, {
        url: SITE_URL + path,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }

    for (const item of items) {
      const path = "/menu/" + item.slug + "/";
      const checked = item.last_checked ? new Date(item.last_checked) : null;
      entries.set(path, {
        url: SITE_URL + path,
        lastModified: checked && !Number.isNaN(checked.getTime()) ? checked : now,
        changeFrequency: "monthly",
        priority: 0.8,
      });
    }
  } catch {
    // Keep the static entries if the database is unavailable.
  }

  return [...entries.values()];
}
