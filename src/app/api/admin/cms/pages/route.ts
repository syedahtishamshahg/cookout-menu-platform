import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/db";
import type { CmsPage } from "@/types/cms";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDatabase();
    const result = await db.prepare(`
      SELECT p.*, COUNT(s.id) AS sections_count
      FROM cms_pages p
      LEFT JOIN cms_page_sections s ON s.page_id = p.id
      GROUP BY p.id
      ORDER BY p.updated_at DESC
    `).all() as { results?: Array<CmsPage & { sections_count: number }> };

    return NextResponse.json({ ok: true, pages: result.results || [] });
  } catch (error) {
    return NextResponse.json({ ok: false, error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const db = getDatabase();
    const body = (await request.json()) as { title?: string; slug?: string; layout_type?: string };

    if (!body.title || !body.slug) {
      return NextResponse.json({ ok: false, error: "Title and slug are required." }, { status: 400 });
    }

    const cleanSlug = body.slug.toLowerCase().trim().replace(/[^a-z0-9-_]/g, "-").replace(/-+/g, "-");
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    // 1. Insert Page
    await db.prepare(`
      INSERT INTO cms_pages (id, title, slug, status, layout_type, created_at, updated_at)
      VALUES (?, ?, ?, 'draft', ?, ?, ?)
    `).bind(id, body.title, cleanSlug, body.layout_type || "default", now, now).all();

    // 2. Automatically create initial default Hero section for the new page
    const sectionId = crypto.randomUUID();
    await db.prepare(`
      INSERT INTO cms_page_sections (id, page_id, component_type, order_index, is_visible)
      VALUES (?, ?, 'Hero', 0, 1)
    `).bind(sectionId, id).all();

    await db.prepare(`
      INSERT INTO cms_component_data (id, section_id, data_json)
      VALUES (?, ?, ?)
    `).bind(crypto.randomUUID(), sectionId, JSON.stringify({
      headline: body.title,
      subheadline: "Welcome to this custom page. Edit this section from the admin panel.",
      kicker: "COOK OUT EXCLUSIVE",
    })).all();

    return NextResponse.json({ ok: true, id, slug: cleanSlug });
  } catch (error) {
    return NextResponse.json({ ok: false, error: String(error) }, { status: 500 });
  }
}