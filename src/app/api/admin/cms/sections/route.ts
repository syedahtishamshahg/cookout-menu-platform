import { NextResponse } from "next/server";
import { audit, crossOriginResponse, getAdminFromRequest } from "@/lib/admin-auth";
import { getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

const DEFAULT_DATA: Record<string, Record<string, unknown>> = {
  Hero: {
    kicker: "COOK OUT INDEX",
    headline: "New Section Headline",
    subheadline: "Add your subtitle or description here.",
    cta_label: "Explore Full Menu",
    cta_url: "/menu/",
  },
  MenuGrid: {
    title: "Featured Menu Items",
    subtitle: "Browse verified items from our catalog.",
    category_filter: "burgers",
  },
  AccordionFAQ: {
    heading: "Frequently Asked Questions",
    items: [
      { id: "q1", question: "What is included?", answer: "Add your direct answer here for AEO and rich snippets." },
    ],
  },
  RichText: {
    heading: "Detailed Guide",
    content: "Write your detailed editorial guide, tips, or HTML paragraphs here.",
  },
  TrustStrip: {
    items: [
      { title: "INDEPENDENT", subtitle: "Not affiliated with Cook Out" },
      { title: "SOURCE-AWARE", subtitle: "Tied to verified records" },
      { title: "TRANSPARENT", subtitle: "Dates & locations noted" },
    ],
  },
  CallToAction: {
    title: "Ready to plan your tray?",
    subtitle: "Calculate calories, protein, and sodium in real time.",
    button_label: "Open Tray Calculator",
    button_url: "/tools/tray-builder/",
  },
};

export async function GET(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const pageId = url.searchParams.get("pageId");
  if (!pageId) return NextResponse.json({ error: "pageId is required" }, { status: 400 });

  try {
    const db = getDatabase();
    const pageRes = (await db
      .prepare("SELECT id, title, slug, status, layout_type FROM cms_pages WHERE id = ? LIMIT 1")
      .bind(pageId)
      .all()) as { results?: Array<Record<string, unknown>> };

    const page = pageRes.results?.[0] || null;
    if (!page) return NextResponse.json({ error: "Page not found" }, { status: 404 });

    const sectionsRes = (await db
      .prepare(
        `SELECT s.id, s.page_id, s.component_type, s.order_index, s.is_visible, d.data_json
         FROM cms_page_sections s
         LEFT JOIN cms_component_data d ON d.section_id = s.id
         WHERE s.page_id = ?
         ORDER BY s.order_index ASC`
      )
      .bind(pageId)
      .all()) as {
      results?: Array<{
        id: string;
        page_id: string;
        component_type: string;
        order_index: number;
        is_visible: number;
        data_json: string | null;
      }>;
    };

    const sections = (sectionsRes.results || []).map((row) => {
      let data: Record<string, unknown> = {};
      try {
        data = row.data_json ? (JSON.parse(row.data_json) as Record<string, unknown>) : {};
      } catch {
        data = {};
      }
      return {
        id: row.id,
        page_id: row.page_id,
        component_type: row.component_type,
        order_index: row.order_index,
        is_visible: Boolean(row.is_visible),
        data,
      };
    });

    const seoRes = (await db
      .prepare("SELECT * FROM cms_seo_metadata WHERE entity_type = 'page' AND entity_id = ? LIMIT 1")
      .bind(pageId)
      .all()) as { results?: Array<Record<string, unknown>> };

    return NextResponse.json({
      ok: true,
      page,
      sections,
      seo: seoRes.results?.[0] || null,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Database error" },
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
    const body = (await request.json()) as { pageId?: string; componentType?: string };
    if (!body.pageId || !body.componentType) {
      return NextResponse.json({ error: "pageId and componentType are required" }, { status: 400 });
    }

    const db = getDatabase();
    const maxRes = (await db
      .prepare("SELECT COALESCE(MAX(order_index), -1) AS max_idx FROM cms_page_sections WHERE page_id = ?")
      .bind(body.pageId)
      .all()) as { results?: Array<{ max_idx: number }> };

    const nextIndex = Number(maxRes.results?.[0]?.max_idx ?? -1) + 1;
    const sectionId = crypto.randomUUID();
    const defaultData = DEFAULT_DATA[body.componentType] || {};

    await db
      .prepare(
        "INSERT INTO cms_page_sections (id, page_id, component_type, order_index, is_visible) VALUES (?, ?, ?, ?, 1)"
      )
      .bind(sectionId, body.pageId, body.componentType, nextIndex)
      .all();

    await db
      .prepare("INSERT INTO cms_component_data (id, section_id, data_json) VALUES (?, ?, ?)")
      .bind(crypto.randomUUID(), sectionId, JSON.stringify(defaultData))
      .all();

    await audit(admin.id, "add_section", "cms_page_section", sectionId, {
      pageId: body.pageId,
      componentType: body.componentType,
    });

    return NextResponse.json({ ok: true, sectionId });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to add section" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const blocked = crossOriginResponse(request);
  if (blocked) return blocked;

  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDatabase();
    const now = new Date().toISOString();
    const body = (await request.json()) as {
      action?: string;
      pageId?: string;
      sectionId?: string;
      isVisible?: boolean;
      data?: Record<string, unknown>;
      reorder?: Array<{ id: string; order_index: number }>;
      seo?: {
        meta_title?: string;
        meta_description?: string;
        canonical_url?: string;
        focus_keywords?: string;
        robots_directives?: string;
        schema_type?: string;
      };
    };

    if (body.action === "reorder" && Array.isArray(body.reorder)) {
      for (const item of body.reorder) {
        await db
          .prepare("UPDATE cms_page_sections SET order_index = ?, updated_at = ? WHERE id = ?")
          .bind(item.order_index, now, item.id)
          .all();
      }
      return NextResponse.json({ ok: true });
    }

    if (body.action === "save_seo" && body.pageId && body.seo) {
      await db
        .prepare(
          `INSERT INTO cms_seo_metadata (
             id, entity_type, entity_id, meta_title, meta_description, canonical_url,
             focus_keywords, robots_directives, schema_type, updated_at
           ) VALUES (?, 'page', ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(entity_type, entity_id) DO UPDATE SET
             meta_title=excluded.meta_title,
             meta_description=excluded.meta_description,
             canonical_url=excluded.canonical_url,
             focus_keywords=excluded.focus_keywords,
             robots_directives=excluded.robots_directives,
             schema_type=excluded.schema_type,
             updated_at=excluded.updated_at`
        )
        .bind(
          crypto.randomUUID(),
          body.pageId,
          body.seo.meta_title || null,
          body.seo.meta_description || null,
          body.seo.canonical_url || null,
          body.seo.focus_keywords || null,
          body.seo.robots_directives || "index,follow",
          body.seo.schema_type || "WebPage",
          now
        )
        .all();
      await audit(admin.id, "update_seo", "cms_page", body.pageId);
      return NextResponse.json({ ok: true });
    }

    if (body.sectionId) {
      if (typeof body.isVisible === "boolean") {
        await db
          .prepare("UPDATE cms_page_sections SET is_visible = ?, updated_at = ? WHERE id = ?")
          .bind(body.isVisible ? 1 : 0, now, body.sectionId)
          .all();
      }
      if (body.data) {
        await db
          .prepare(
            `INSERT INTO cms_component_data (id, section_id, data_json, updated_at)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(section_id) DO UPDATE SET data_json=excluded.data_json, updated_at=excluded.updated_at`
          )
          .bind(crypto.randomUUID(), body.sectionId, JSON.stringify(body.data), now)
          .all();
      }
      await audit(admin.id, "update_section", "cms_page_section", body.sectionId);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Update failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const blocked = crossOriginResponse(request);
  if (blocked) return blocked;

  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await request.json()) as { sectionId?: string };
    if (!body.sectionId) return NextResponse.json({ error: "sectionId required" }, { status: 400 });

    const db = getDatabase();
    await db.prepare("DELETE FROM cms_page_sections WHERE id = ?").bind(body.sectionId).all();
    await audit(admin.id, "delete_section", "cms_page_section", body.sectionId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Delete failed" },
      { status: 500 }
    );
  }
}
