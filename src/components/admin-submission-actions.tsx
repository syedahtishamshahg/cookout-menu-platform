"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SubmissionActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function update(next: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/submissions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: next }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error || "Could not update the submission.");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the submission.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 10 }}>
      {status !== "in_review" && (
        <button type="button" className="btn" disabled={busy} onClick={() => update("in_review")}>
          Mark in review
        </button>
      )}
      {status !== "accepted" && (
        <button type="button" className="btn btn-dark" disabled={busy} onClick={() => update("accepted")}>
          Accept
        </button>
      )}
      {status !== "rejected" && (
        <button type="button" className="btn" disabled={busy} onClick={() => update("rejected")}>
          Reject
        </button>
      )}
      {error && <span className="muted">{error}</span>}
    </div>
  );
}
