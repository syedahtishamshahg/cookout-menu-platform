import { redirect } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import { getAdminFromRequest } from "@/lib/admin-auth";
import { listSubmissions, type SubmissionRow } from "@/lib/repository";
import SubmissionActions from "@/components/admin-submission-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin Review Queue", robots: { index: false, follow: false } };

export default async function Reviews() {
  const cookieStore = await cookies();
  const request = new Request("https://cookout.local/admin/reviews", {
    headers: { Cookie: cookieStore.toString() },
  });
  const admin = await getAdminFromRequest(request);
  if (!admin) redirect("/admin/login");

  let rows: SubmissionRow[] = [];
  let error = "";
  try {
    rows = await listSubmissions(undefined, 100);
  } catch {
    error = "Could not load submissions from the database.";
  }

  const pending = rows.filter((row) => row.status === "pending").length;

  return (
    <main className="container section">
      <div className="eyebrow">Admin</div>
      <h1>Verification Queue</h1>
      <p className="muted">
        Public corrections land here as <strong>pending</strong>. Nothing is published until it has been
        reviewed against its source.
      </p>

      <div className="grid" style={{ marginTop: 24 }}>
        <div className="card">
          <strong>{rows.length}</strong>
          <p className="muted">submissions in the queue</p>
        </div>
        <div className="card">
          <strong>{pending}</strong>
          <p className="muted">awaiting review</p>
        </div>
      </div>

      {error && <p className="muted" style={{ marginTop: 16 }}>{error}</p>}

      {!error && rows.length === 0 && (
        <div className="card" style={{ marginTop: 24 }}>
          <p>No submissions yet.</p>
        </div>
      )}

      {rows.length > 0 && (
        <div style={{ marginTop: 24 }}>
          {rows.map((row) => (
            <article className="card" key={row.id} style={{ marginTop: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                <strong>
                  {row.type} · {row.page}
                </strong>
                <span className="muted">
                  {row.status} · {row.created_at}
                </span>
              </div>
              <p style={{ whiteSpace: "pre-wrap" }}>{row.message}</p>
              {row.source_url && (
                <p className="muted">
                  Source:{" "}
                  <a href={row.source_url} target="_blank" rel="noreferrer noopener">
                    {row.source_url}
                  </a>
                </p>
              )}
              <SubmissionActions id={row.id} status={row.status} />
              {row.review_notes && <p className="muted">Review notes: {row.review_notes}</p>}
            </article>
          ))}
        </div>
      )}

      <p style={{ marginTop: 20 }}>
        <Link href="/admin/dashboard">← Back to the dashboard</Link>
      </p>
    </main>
  );
}
