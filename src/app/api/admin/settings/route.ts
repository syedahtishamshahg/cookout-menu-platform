import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/db";

export async function GET() {
  try {
    const db = getDatabase();
    await db.prepare("CREATE TABLE IF NOT EXISTS site_settings (key TEXT PRIMARY KEY, value TEXT, updated_at TEXT);").all();
    const result = await db.prepare("SELECT key, value FROM site_settings").all() as { results?: Array<{ key: string; value: string }> };
    const settings: Record<string, string> = {};
    if (result.results) {
      for (const row of result.results) {
        settings[row.key] = row.value;
      }
    }
    return NextResponse.json({ ok: true, settings });
  } catch (error) {
    return NextResponse.json({ ok: false, error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const db = getDatabase();
    await db.prepare("CREATE TABLE IF NOT EXISTS site_settings (key TEXT PRIMARY KEY, value TEXT, updated_at TEXT);").all();
    const body = (await request.json()) as Record<string, string>;
    const now = new Date().toISOString();

    for (const [key, value] of Object.entries(body)) {
      await db
        .prepare("INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at")
        .bind(key, String(value), now)
        .all();
    }

    return NextResponse.json({ ok: true, message: "Settings saved successfully!" });
  } catch (error) {
    return NextResponse.json({ ok: false, error: String(error) }, { status: 500 });
  }
}