import { NextResponse } from "next/server";
import { submissionSchema } from "@/lib/submissions";
import { createSubmission } from "@/lib/repository";
import { getDatabase } from "@/lib/db";
import { notifySecurityEvent } from "@/lib/security-alerts";
import { clientKey, consumeRateLimit, tooManyRequests } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  // Honeypot: a hidden field no human fills in. Answer 200 so bots cannot tell.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  const parsed = submissionSchema.safeParse({
    type: body.type,
    page: body.page,
    message: body.message,
    source: typeof body.source === "string" ? body.source : "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "Please check the form: a type, a page/item and a message of at least 10 characters are required.",
      },
      { status: 400 }
    );
  }

  const ip = clientKey(request);

  // Rate limit first. Degrades open if the limiter is unavailable.
  try {
    const limit = await consumeRateLimit(getDatabase(), "submission:" + ip, 5, 3600);
    if (!limit.allowed) {
      void notifySecurityEvent(request, "Public Form Rate-Limit Flood Blocked");
        const limited = tooManyRequests(limit.retryAfterSeconds);
      return NextResponse.json(limited.body, { status: 429, headers: limited.headers });
    }
  } catch {
    // Limiter degraded; the honeypot plus review queue are still in play.
  }

  try {
    await createSubmission(undefined, {
      type: parsed.data.type,
      page: parsed.data.page,
      message: parsed.data.message,
      source_url: parsed.data.source || null,
      ip_hash: await sha256(ip),
      user_agent: (request.headers.get("user-agent") || "").slice(0, 300),
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(
      "[submissions] insert failed",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { error: "We could not save your submission right now. Please try again later." },
      { status: 503 }
    );
  }
}

