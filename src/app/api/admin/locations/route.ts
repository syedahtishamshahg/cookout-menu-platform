import { NextResponse } from "next/server";
import { z } from "zod";
import { audit, crossOriginResponse, getAdminFromRequest } from "@/lib/admin-auth";
import { createLocation, saveLocationHours } from "@/lib/repository";

// A location is only published when it has a source and a check date, which is
// why both are required here. Rows are created as `active` only after that.
const locationSchema = z.object({
  state_name: z.string().trim().min(2).max(100),
  state_code: z.string().trim().min(2).max(3),
  city: z.string().trim().min(1).max(100),
  address: z.string().trim().min(5).max(300),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  source_id: z.string().min(1).max(100),
  last_checked: z.string().trim().min(4).max(40),
});

const hoursSchema = z.object({
  location_id: z.string().min(1).max(100),
  day_of_week: z.coerce.number().int().min(0).max(6),
  opens_at: z.string().trim().max(10).optional().or(z.literal("")),
  closes_at: z.string().trim().max(10).optional().or(z.literal("")),
  notes: z.string().trim().max(200).optional().or(z.literal("")),
  source_id: z.string().min(1).max(100),
  last_checked: z.string().trim().min(4).max(40),
});

export async function POST(request: Request) {
  const blocked = crossOriginResponse(request);
  if (blocked) return blocked;
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = locationSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "A location needs a state, state code, city, address, a source and a check date before it can be saved.",
      },
      { status: 400 }
    );
  }

  try {
    const id = await createLocation(undefined, {
      state_name: parsed.data.state_name,
      state_code: parsed.data.state_code.toUpperCase(),
      city: parsed.data.city,
      address: parsed.data.address,
      phone: parsed.data.phone ? parsed.data.phone : null,
      source_id: parsed.data.source_id,
      last_checked: parsed.data.last_checked,
    });
    await audit(admin.id, "create", "location", id, { city: parsed.data.city, state: parsed.data.state_code });
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("[admin-locations] insert failed", error instanceof Error ? error.message : String(error));
    return NextResponse.json({ error: "Could not save the location. Check the source id." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const blocked = crossOriginResponse(request);
  if (blocked) return blocked;
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = hoursSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Opening hours need a location, a weekday (0–6), a source and a check date." },
      { status: 400 }
    );
  }

  try {
    await saveLocationHours(undefined, {
      location_id: parsed.data.location_id,
      day_of_week: parsed.data.day_of_week,
      opens_at: parsed.data.opens_at ? parsed.data.opens_at : null,
      closes_at: parsed.data.closes_at ? parsed.data.closes_at : null,
      notes: parsed.data.notes ? parsed.data.notes : null,
      source_id: parsed.data.source_id,
      last_checked: parsed.data.last_checked,
    });
    await audit(admin.id, "update", "location_hours", parsed.data.location_id, {
      day_of_week: parsed.data.day_of_week,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin-locations] hours failed", error instanceof Error ? error.message : String(error));
    return NextResponse.json(
      { error: "Could not save the hours. Check the location and source ids." },
      { status: 500 }
    );
  }
}
