import { NextResponse } from "next/server";
import { audit, crossOriginResponse, getAdminFromRequest } from "@/lib/admin-auth";
import { getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getDatabase();
    const result = (await db.prepare("SELECT key, value FROM site_settings").all()) as {
      results?: Array<{ key: string; value: string }>;
    };
    const settings: Record<string, string> = {};
    for (const row of result.results ?? []) {
      settings[row.key] = row.value;
    }
    return NextResponse.json({ ok: true, settings });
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
    const db = getDatabase();
    const body = (await request.json()) as Record<string, string>;
    const now = new Date().toISOString();
    const keys = Object.keys(body);

    for (const key of keys) {
      await db
        .prepare(
          "INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at"
        )
        .bind(key, String(body[key] ?? ""), now)
        .all();
    }

    await audit(admin.id, "update", "site_settings", "global", { keys });
    return NextResponse.json({ ok: true, message: "Settings saved successfully!" });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Save failed" },
      { status: 500 }
    );
  }
}
