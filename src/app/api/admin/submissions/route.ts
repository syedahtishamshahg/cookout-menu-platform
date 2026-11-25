import { NextResponse } from "next/server";
import { audit, crossOriginResponse, getAdminFromRequest } from "@/lib/admin-auth";
import { setSubmissionStatus } from "@/lib/repository";

const ALLOWED = new Set(["in_review", "accepted", "rejected"]);

export async function PUT(request: Request) {
  const blocked = crossOriginResponse(request);
  if (blocked) return blocked;
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    status?: string;
    notes?: string;
  };

  if (!body.id || !body.status || !ALLOWED.has(body.status)) {
    return NextResponse.json(
      { error: "A submission id and a valid status (in_review, accepted, rejected) are required." },
      { status: 400 }
    );
  }

  const notes = typeof body.notes === "string" ? body.notes.slice(0, 2000) : null;

  try {
    await setSubmissionStatus(
      undefined,
      body.id,
      body.status as "in_review" | "accepted" | "rejected",
      admin.id,
      notes
    );
    await audit(admin.id, "review", "submission", body.id, { status: body.status });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(
      "[admin-submissions] update failed",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json({ error: "Could not update the submission." }, { status: 500 });
  }
}
