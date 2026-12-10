import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDatabase } from "@/lib/db";

type EnvSecrets = {
  OWNER_EMAIL?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
};

async function hashIp(ip: string): Promise<string> {
  const bytes = new TextEncoder().encode(ip);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 16);
}

export async function notifySecurityEvent(
  request: Request,
  eventTitle: string,
  extra?: Record<string, unknown>
): Promise<void> {
  if (process.env.NODE_ENV === "development") return;

  try {
    const db = getDatabase();
    const url = new URL(request.url);
    const rawIp =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for") ||
      "unknown";
    const ipHash = await hashIp(rawIp);
    const cooldownKey = `${eventTitle}:${url.pathname}`.slice(0, 120);
    const tenMinsAgo = new Date(Date.now() - 600000).toISOString();
    const now = new Date().toISOString();

    // Check 10-minute cooldown in admin_audit_log so an attacker cannot flood owner Gmail
    const recent = (await db
      .prepare(
        "SELECT id FROM admin_audit_log WHERE action = 'security_alert' AND entity_id = ? AND created_at > ? LIMIT 1"
      )
      .bind(cooldownKey, tenMinsAgo)
      .all()) as { results?: Array<{ id: string }> };

    await db
      .prepare(
        "INSERT INTO admin_audit_log (id, admin_id, action, entity_type, entity_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(
        crypto.randomUUID(),
        "system-security",
        "security_alert",
        "security",
        cooldownKey,
        JSON.stringify({
          path: url.pathname,
          method: request.method,
          ipHash,
          origin: request.headers.get("origin") || null,
          ...extra,
        }),
        now
      )
      .all();

    if (recent.results && recent.results.length > 0) return;

    const env = getCloudflareContext().env as unknown as EnvSecrets;
    if (!env.OWNER_EMAIL || !env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) return;

    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.RESEND_FROM_EMAIL,
        to: [env.OWNER_EMAIL.trim()],
        subject: `[Security Alert] ${eventTitle} on Cook Out Platform`,
        text: [
          `Security Event: ${eventTitle}`,
          `Path: ${request.method} ${url.pathname}`,
          `Origin Header: ${request.headers.get("origin") || "none"}`,
          `IP Hash: ${ipHash}`,
          `Time (UTC): ${now}`,
          extra ? `Details: ${JSON.stringify(extra)}` : "",
          "",
          "The request was blocked automatically by your Cloudflare Edge security guard.",
        ]
          .filter(Boolean)
          .join("\n"),
      }),
    });
  } catch {
    // Never break response flow if alert dispatch fails
  }
}
