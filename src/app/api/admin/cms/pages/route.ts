import { NextResponse } from "next/server";
import { audit, crossOriginResponse, getAdminFromRequest } from "@/lib/admin-auth";
import { getDatabase } from "@/lib/db";
import type { CmsPage } from "@/types/cms";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDatabase();
    const result = (await db
      .prepare(
        `SELECT p.*, COUNT(s.id) AS sections_count
         FROM cms_pages p
         LEFT JOIN cms_page_sections s ON s.page_id = p.id
         GROUP BY p.id
         ORDER BY p.updated_at DESC`
      )
      .all()) as { results?: Array<CmsPage & { sections_count: number }> };

    return NextResponse.json({ ok: true, pages: result.results ?? [] });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Unable to load pages" },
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
    const db = getDatabase();
    const body = (await request.json()) as { title?: string; slug?: string; layout_type?: string };

    if (!body.title || !body.slug) {
      return NextResponse.json({ ok: false, error: "Title and slug are required." }, { status: 400 });
    }

    const cleanSlug = body.slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-_]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

    if (!cleanSlug) {
      return NextResponse.json({ ok: false, error: "Invalid slug." }, { status: 400 });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await db
      .prepare(
        `INSERT INTO cms_pages (id, title, slug, status, layout_type, created_at, updated_at)
         VALUES (?, ?, ?, 'draft', ?, ?, ?)`
      )
      .bind(id, body.title.trim(), cleanSlug, body.layout_type || "default", now, now)
      .all();

    const sectionId = crypto.randomUUID();
    await db
      .prepare(
        `INSERT INTO cms_page_sections (id, page_id, component_type, order_index, is_visible)
         VALUES (?, ?, 'Hero', 0, 1)`
      )
      .bind(sectionId, id)
      .all();

    await db
      .prepare(`INSERT INTO cms_component_data (id, section_id, data_json) VALUES (?, ?, ?)`)
      .bind(
        crypto.randomUUID(),
        sectionId,
        JSON.stringify({
          headline: body.title.trim(),
          subheadline: "Custom page created in Cook Out Studio. Edit sections and publish when ready.",
          kicker: "COOK OUT INDEX",
        })
      )
      .all();

    await audit(admin.id, "create", "cms_page", id, { slug: cleanSlug });
    return NextResponse.json({ ok: true, id, slug: cleanSlug });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to create page" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const blocked = crossOriginResponse(request);
  if (blocked) return blocked;

  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDatabase();
    const body = (await request.json()) as { id?: string; status?: string };
    if (!body.id || !body.status) {
      return NextResponse.json({ ok: false, error: "Page id and status required." }, { status: 400 });
    }

    const status = body.status === "published" ? "published" : body.status === "archived" ? "archived" : "draft";
    await db
      .prepare("UPDATE cms_pages SET status = ?, updated_at = ? WHERE id = ?")
      .bind(status, new Date().toISOString(), body.id)
      .all();

    await audit(admin.id, "status_change", "cms_page", body.id, { status });
    return NextResponse.json({ ok: true, status });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to update status" },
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
    const db = getDatabase();
    const body = (await request.json()) as { id?: string };
    if (!body.id) {
      return NextResponse.json({ ok: false, error: "Page id required." }, { status: 400 });
    }

    await db.prepare("DELETE FROM cms_pages WHERE id = ?").bind(body.id).all();
    await audit(admin.id, "delete", "cms_page", body.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Delete failed" },
      { status: 500 }
    );
  }
}
