import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { audit, crossOriginResponse, getAdminFromRequest } from "@/lib/admin-auth";
import { getDatabase } from "@/lib/db";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

type AuditSnapshot = {
  menuTotal: number;
  menuActive: number;
  menuWithCustomImage: number;
  nutritionSourced: number;
  nutritionQuarantined: number;
  pricesVerified: number;
  locationsActive: number;
  hoursRows: number;
  articlesPublished: number;
  articlesDraft: number;
  cmsPagesTotal: number;
  seoConfiguredCount: number;
  redirectsActive: number;
  submissionsPending: number;
  settings: Record<string, string>;
};

async function collectAuditSnapshot(): Promise<AuditSnapshot> {
  const db = getDatabase();
  const countQuery = async (sql: string): Promise<number> => {
    try {
      const res = (await db.prepare(sql).all()) as { results?: Array<{ n?: number | string }> };
      return Number(res.results?.[0]?.n ?? 0);
    } catch {
      return 0;
    }
  };

  const [
    menuTotal,
    menuActive,
    menuWithCustomImage,
    nutritionSourced,
    nutritionQuarantined,
    pricesVerified,
    locationsActive,
    hoursRows,
    articlesPublished,
    articlesDraft,
    cmsPagesTotal,
    seoConfiguredCount,
    redirectsActive,
    submissionsPending,
  ] = await Promise.all([
    countQuery("SELECT COUNT(*) AS n FROM menu_items"),
    countQuery("SELECT COUNT(*) AS n FROM menu_items WHERE status = 'active'"),
    countQuery("SELECT COUNT(*) AS n FROM menu_items WHERE image_url IS NOT NULL AND TRIM(image_url) != ''"),
    countQuery("SELECT COUNT(*) AS n FROM nutrition WHERE source_id IS NOT NULL"),
    countQuery("SELECT COUNT(*) AS n FROM nutrition_quarantine"),
    countQuery("SELECT COUNT(*) AS n FROM prices WHERE status = 'verified'"),
    countQuery("SELECT COUNT(*) AS n FROM locations WHERE status = 'active'"),
    countQuery("SELECT COUNT(*) AS n FROM location_hours"),
    countQuery("SELECT COUNT(*) AS n FROM cms_articles WHERE status = 'published'"),
    countQuery("SELECT COUNT(*) AS n FROM cms_articles WHERE status != 'published'"),
    countQuery("SELECT COUNT(*) AS n FROM cms_pages"),
    countQuery("SELECT COUNT(*) AS n FROM cms_seo_metadata"),
    countQuery("SELECT COUNT(*) AS n FROM cms_redirects WHERE is_active = 1"),
    countQuery("SELECT COUNT(*) AS n FROM submissions WHERE status = 'pending'"),
  ]);

  const settings: Record<string, string> = {};
  try {
    const sRes = (await db.prepare("SELECT key, value FROM site_settings").all()) as {
      results?: Array<{ key: string; value: string }>;
    };
    for (const r of sRes.results ?? []) {
      settings[r.key] = r.value;
    }
  } catch {
    // ignore
  }

  return {
    menuTotal,
    menuActive,
    menuWithCustomImage,
    nutritionSourced,
    nutritionQuarantined,
    pricesVerified,
    locationsActive,
    hoursRows,
    articlesPublished,
    articlesDraft,
    cmsPagesTotal,
    seoConfiguredCount,
    redirectsActive,
    submissionsPending,
    settings,
  };
}

export async function GET(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const snapshot = await collectAuditSnapshot();
    return NextResponse.json({ ok: true, siteUrl: SITE_URL, snapshot });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Audit failed" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const blocked = crossOriginResponse(request);
  if (blocked) return blocked;

  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await request.json()) as {
      action?: string;
      discipline?: string;
      settings?: Record<string, string>;
    };

    if (body.action === "save_marketing" && body.settings) {
      const db = getDatabase();
      const now = new Date().toISOString();
      const keys = Object.keys(body.settings);
      for (const k of keys) {
        await db
          .prepare(
            "INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at"
          )
          .bind(k, String(body.settings[k] ?? ""), now)
          .all();
      }
      await audit(admin.id, "update", "digital_marketing_settings", "global", { keys });
      return NextResponse.json({ ok: true, message: "Digital marketing & pixel settings saved!" });
    }

    if (body.action === "ping_indexnow") {
      const snapshot = await collectAuditSnapshot();
      const key = snapshot.settings.indexnow_api_key;
      if (!key) {
        return NextResponse.json(
          { ok: false, error: "Set an IndexNow API Key in SEO & AI Command (/admin/seo) first." },
          { status: 400 }
        );
      }
      const host = new URL(SITE_URL).host;
      const urls = [
        `${SITE_URL}/`,
        `${SITE_URL}/menu/`,
        `${SITE_URL}/blog/`,
        `${SITE_URL}/shakes/`,
        `${SITE_URL}/tools/tray-builder/`,
        `${SITE_URL}/advertise/`,
      ];
      const pingRes = await fetch("https://api.indexnow.org/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ host, key, urlList: urls }),
      });
      await audit(admin.id, "indexnow_ping", "seo", "global", { status: pingRes.status, count: urls.length });
      return NextResponse.json({
        ok: pingRes.ok,
        message: pingRes.ok
          ? `IndexNow pinged Bing/Search engines with ${urls.length} URLs (HTTP ${pingRes.status}).`
          : `IndexNow returned HTTP ${pingRes.status}. Verify your key file is hosted at /${key}.txt.`,
      });
    }

    if (body.action === "ai_advise") {
      const discipline = body.discipline || "Technical SEO";
      const snapshot = await collectAuditSnapshot();

      const prompt = `You are a Principal SEO/AEO/GEO Strategist auditing an independent Cook Out Menu website.
Current real database metrics:
- Site URL: ${SITE_URL}
- Menu items in D1: ${snapshot.menuActive} active / ${snapshot.menuTotal} total (${snapshot.menuWithCustomImage} with custom saved image URLs)
- Verified Nutrition rows: ${snapshot.nutritionSourced} (Quarantined unsourced: ${snapshot.nutritionQuarantined})
- Verified Prices in D1: ${snapshot.pricesVerified}
- Active Locations: ${snapshot.locationsActive} (Opening hours rows: ${snapshot.hoursRows})
- Published Blog Articles: ${snapshot.articlesPublished} (Drafts: ${snapshot.articlesDraft})
- Dynamic CMS Pages: ${snapshot.cmsPagesTotal}
- AI Bots Allowed: ${snapshot.settings.robots_txt_allow_ai || "true"}
- AdSense Enabled: ${snapshot.settings.ads_enabled || "false"}

Task: Give a crisp, honest, actionable audit specifically for **${discipline}**:
1. Current Reality & Why it matters on Google, Bing, Brave, and LLMs.
2. Top 2 Advantages right now & Top 2 Disadvantages/Gaps holding rankings back.
3. Exact 3 concrete next actions the owner should execute next to rank faster and grow revenue.
Never invent fake traffic numbers or fake rankings.`;

      try {
        const ctx = await getCloudflareContext({ async: true });
        const ai = (ctx.env as unknown as Record<string, unknown>).AI as
          | { run: (m: string, i: Record<string, unknown>) => Promise<unknown> }
          | undefined;
        if (ai?.run) {
          const res = (await ai.run("@cf/meta/llama-3.1-8b-instruct", {
            messages: [{ role: "user", content: prompt }],
            max_tokens: 700,
            temperature: 0.3,
          })) as { response?: string };
          if (res?.response) {
            return NextResponse.json({ ok: true, advice: res.response.trim(), mode: "workers-ai" });
          }
        }
      } catch {
        // Fallback below when local dev has no remote AI binding
      }

      const fallbackAdvice = `### ${discipline} — Live Diagnostic Summary

**1. Current Reality (From D1 Database):**
- Canonical Host: ${SITE_URL} ${SITE_URL.includes("workers.dev") ? "(⚠️ Still on workers.dev — attach your .com domain before final push)" : "(✓ Custom Domain)"}
- Published Blog / Guest Articles: ${snapshot.articlesPublished}
- Verified Store Prices: ${snapshot.pricesVerified} | Active Locations: ${snapshot.locationsActive}
- Custom Product Images Saved in D1: ${snapshot.menuWithCustomImage} / ${snapshot.menuActive}

**2. Impact on Google, Bing, Brave & LLMs:**
- **Advantage:** Clean TypeScript Edge rendering (fast Core Web Vitals), strict verified-only policies, and dynamic XML sitemap + FAQ/Article schemas prevent spam penalties.
- **Disadvantage:** ${snapshot.articlesPublished === 0 ? "Zero published blog guides limits Semantic SEO & Guest Post monetization. " : ""}${snapshot.pricesVerified === 0 ? "Zero verified store prices keeps /menu/prices/ empty. " : ""}${SITE_URL.includes("workers.dev") ? "Google Search Console rarely indexes *.workers.dev subdomains deeply." : ""}

**3. Next 3 High-ROI Actions:**
1. Publish 5+ semantic Cook Out guides (Tray value, Milkshake combos, High-Protein picks) in Content Studio (/admin/articles) so they go live on /blog/.
2. Enter verified store prices & locations in /admin/prices and /admin/locations to unlock Local SEO.
3. Replace remaining stock images in /admin/products and switch to your .com domain + IndexNow ping.`;

      return NextResponse.json({ ok: true, advice: fallbackAdvice, mode: "live-audit-engine" });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Action failed" },
      { status: 500 }
    );
  }
}
