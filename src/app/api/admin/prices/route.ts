import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, crossOriginResponse, getAdminFromRequest } from "@/lib/admin-auth";
import { createPrice } from "@/lib/repository";

// Provenance is mandatory: a price cannot be stored without a source record.
// It is marked `verified` only when a verification date is supplied; otherwise
// it is stored as `unverified` and will never render on the public site.
const priceSchema = z.object({
  menu_item_id: z.string().min(1).max(100),
  location_id: z.string().min(1).max(100),
  amount: z.coerce.number().positive().max(1000),
  currency: z.string().trim().length(3),
  source_id: z.string().min(1).max(100),
  captured_at: z.string().trim().min(4).max(40),
  verified_at: z.string().trim().max(40).optional().or(z.literal("")),
  confidence: z.enum(["high", "medium", "low"]),
});

export async function POST(request: Request) {
  const blocked = crossOriginResponse(request);
  if (blocked) return blocked;
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const parsed = priceSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "Invalid price: item, location, positive amount, 3-letter currency, source, capture date and confidence are required.",
      },
      { status: 400 }
    );
  }

  const verifiedAt = parsed.data.verified_at ? parsed.data.verified_at : null;

  try {
    const id = await createPrice(undefined, {
      menu_item_id: parsed.data.menu_item_id,
      location_id: parsed.data.location_id,
      amount: parsed.data.amount,
      currency: parsed.data.currency.toUpperCase(),
      source_id: parsed.data.source_id,
      captured_at: parsed.data.captured_at,
      verified_at: verifiedAt,
      confidence: parsed.data.confidence,
      status: verifiedAt ? "verified" : "unverified",
    });

    await audit(admin.id, "create", "price", id, {
      item: parsed.data.menu_item_id,
      location: parsed.data.location_id,
      status: verifiedAt ? "verified" : "unverified",
    });

    return NextResponse.json({ ok: true, id, status: verifiedAt ? "verified" : "unverified" });
  } catch (error) {
    console.error("[admin-prices] insert failed", error instanceof Error ? error.message : String(error));
    return NextResponse.json(
      { error: "Could not save the price. Check that the item, location and source exist." },
      { status: 500 }
    );
  }
}
