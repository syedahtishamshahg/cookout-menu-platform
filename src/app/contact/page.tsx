"use client";

import { useState } from "react";
import { submissionSchema } from "@/lib/submissions";

type State = "idle" | "sending" | "sent" | "error";

export default function Contact() {
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    const parsed = submissionSchema.safeParse({
      type: data.get("type"),
      page: data.get("page"),
      message: data.get("message"),
      source: data.get("source") || "",
    });

    if (!parsed.success) {
      setState("error");
      setMessage("Please complete the required fields (the message needs at least 10 characters).");
      return;
    }

    setState("sending");
    setMessage("");

    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          source: parsed.data.source || "",
          website: data.get("website") ?? "",
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Your submission could not be saved.");
      }
      setState("sent");
      setMessage("Thank you — your correction has been queued for review before publication.");
      form.reset();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "Your submission could not be saved.");
    }
  }

  const busy = state === "sending";

  return (
    <main className="container section">
      <div className="eyebrow">Data Quality</div>
      <h1>Contact &amp; Corrections</h1>
      <p className="muted">
        Send a correction or a supporting source. Submissions are stored and reviewed before anything is
        published — nothing is applied automatically.
      </p>

      <form className="card" style={{ marginTop: 24, maxWidth: 720 }} onSubmit={onSubmit}>
        <input
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
        />

        <label>
          Type
          <select name="type" style={{ display: "block", width: "100%", padding: 12, marginTop: 6 }}>
            <option value="correction">Correction</option>
            <option value="price">Price update</option>
            <option value="location">Location update</option>
            <option value="nutrition">Nutrition update</option>
          </select>
        </label>

        <label style={{ display: "block", marginTop: 16 }}>
          Page or item
          <input name="page" required style={{ display: "block", width: "100%", padding: 12, marginTop: 6 }} />
        </label>

        <label style={{ display: "block", marginTop: 16 }}>
          Details
          <textarea
            name="message"
            required
            minLength={10}
            rows={6}
            style={{ display: "block", width: "100%", padding: 12, marginTop: 6 }}
          />
        </label>

        <label style={{ display: "block", marginTop: 16 }}>
          Supporting source URL
          <input
            name="source"
            type="url"
            style={{ display: "block", width: "100%", padding: 12, marginTop: 6 }}
          />
        </label>

        <button className="btn" style={{ marginTop: 18 }} disabled={busy || state === "sent"}>
          {busy ? "Sending…" : state === "sent" ? "Submitted" : "Submit"}
        </button>

        {message && (
          <p className="muted" role="status" style={{ color: state === "error" ? "#b3261e" : undefined }}>
            {message}
          </p>
        )}
      </form>
    </main>
  );
}
