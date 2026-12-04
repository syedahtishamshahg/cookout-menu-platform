import { cache } from "react";
import { getDatabase } from "@/lib/db";
import type { CmsPage, PageSection, SiteSettings, SeoMetadataRecord, RedirectRecord } from "@/types/cms";

export const fetchSiteSettings = cache(async (env?: Record<string, unknown>): Promise<SiteSettings> => {
  const defaults: SiteSettings = {
    site_name: "COOK OUT INDEX",
    site_tagline: "Independent Menu, Prices & Nutrition Intelligence",
    site_logo_url: "",
    site_logo_alt: "Cook Out Index Logo",
    active_theme: "charcoal-ember",
    primary_color: "#f05a28",
    secondary_color: "#11100e",
    accent_color: "#ffc800",
    background_color: "#fffaf5",
    font_heading: "Georgia, serif",
    font_body: "Inter, sans-serif",
    hero_kicker: "INDEPENDENT MENU INTELLIGENCE · 2026",
    hero_headline: "The Cook Out menu, decoded.",
    hero_subheadline: "Search the menu. Compare nutrition. Build a tray. Explore prices by location. Then ask AI anything.",
    hero_video_url: "https://videos.pexels.com/video-files/5920312/5920312-hd_1920_1080_25fps.mp4",
    hero_poster_url: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1400&q=85",
    trust_bar_text: "Not affiliated with Cook Out",
    meta_title_template: "%s | Cook Out Menu",
    meta_default_description: "Independent, unofficial Cook Out menu resource with nutrition facts, location-aware price information, useful tools and an AI assistant.",
    google_verification_code: "",
    bing_verification_code: "",
    robots_txt_allow_ai: "true",
    adsense_publisher_id: "",
    ads_enabled: "false",
    header_ad_code: "",
    in_menu_ad_code: "",
    footer_ad_code: "",
    delivery_affiliate_url: "",
    navbar_links: [
      { id: "1", label: "Menu", href: "/menu/", sort_order: 1 },
      { id: "2", label: "Prices", href: "/menu/prices/", sort_order: 2 },
      { id: "3", label: "Nutrition", href: "/nutrition/", sort_order: 3 },
      { id: "4", label: "Locations", href: "/locations/", sort_order: 4 },
      { id: "5", label: "Tools", href: "/tools/", sort_order: 5 },
    ],
    footer_links: [],
    header_scripts: "",
    footer_scripts: "",
  };

  try {
    const db = getDatabase(env);
    const result = (await db.prepare("SELECT key, value FROM site_settings").all()) as {
      results?: Array<{ key: string; value: string }>;
    };

    if (!result.results) return defaults;

    const loaded: Record<string, unknown> = { ...defaults };
    for (const row of result.results) {
      if (row.key === "navbar_links" || row.key === "footer_links") {
        try {
          const parsed = JSON.parse(row.value) as unknown;
          if (Array.isArray(parsed) && parsed.length > 0) loaded[row.key] = parsed;
        } catch {
          // keep default nav
        }
      } else if (row.value !== undefined && row.value !== null && row.value !== "") {
        loaded[row.key] = row.value;
      }
    }
    return loaded as unknown as SiteSettings;
  } catch {
    return defaults;
  }
}

});

export async function fetchPageBySlug(
  env: Record<string, unknown> | undefined,
  slug: string
): Promise<{ page: CmsPage; sections: PageSection[]; seo: SeoMetadataRecord | null } | null> {
  try {
    const db = getDatabase(env);
    const pageResult = (await db
      .prepare("SELECT id, title, slug, status, layout_type, created_at, updated_at FROM cms_pages WHERE slug = ? LIMIT 1")
      .bind(slug)
      .all()) as { results?: CmsPage[] };

    const page = pageResult.results?.[0];
    if (!page) return null;

    const sectionsResult = (await db
      .prepare(
        `SELECT s.id, s.page_id, s.component_type, s.order_index, s.is_visible, s.custom_css_class, d.data_json, d.style_json
         FROM cms_page_sections s
         LEFT JOIN cms_component_data d ON d.section_id = s.id
         WHERE s.page_id = ? AND s.is_visible = 1
         ORDER BY s.order_index ASC`
      )
      .bind(page.id)
      .all()) as {
      results?: Array<{
        id: string;
        page_id: string;
        component_type: PageSection["component_type"];
        order_index: number;
        is_visible: number;
        custom_css_class: string | null;
        data_json: string | null;
        style_json: string | null;
      }>;
    };

    const sections: PageSection[] = (sectionsResult.results || []).map((row) => ({
      id: row.id,
      page_id: row.page_id,
      component_type: row.component_type,
      order_index: row.order_index,
      is_visible: Boolean(row.is_visible),
      custom_css_class: row.custom_css_class || undefined,
      data: row.data_json ? (JSON.parse(row.data_json) as Record<string, unknown>) : {},
      style: row.style_json ? (JSON.parse(row.style_json) as Record<string, unknown>) : {},
    }));

    const seoResult = (await db
      .prepare("SELECT * FROM cms_seo_metadata WHERE entity_type = 'page' AND entity_id = ? LIMIT 1")
      .bind(page.id)
      .all()) as { results?: SeoMetadataRecord[] };

    return { page, sections, seo: seoResult.results?.[0] || null };
  } catch {
    return null;
  }
}

export async function matchEdgeRedirect(
  env: Record<string, unknown> | undefined,
  path: string
): Promise<RedirectRecord | null> {
  try {
    const db = getDatabase(env);
    const result = (await db
      .prepare("SELECT * FROM cms_redirects WHERE source_path = ? AND is_active = 1 LIMIT 1")
      .bind(path)
      .all()) as { results?: RedirectRecord[] };

    const match = result.results?.[0] || null;
    if (match) {
      void db.prepare("UPDATE cms_redirects SET hit_count = hit_count + 1 WHERE id = ?").bind(match.id).all();
    }
    return match;
  } catch {
    return null;
  }
}

