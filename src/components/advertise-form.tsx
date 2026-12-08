"use client";

import { useState } from "react";

export default function AdvertiseForm() {
  const [inquiryType, setInquiryType] = useState("Sponsored Editorial / Guest Post");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [url, setUrl] = useState("");
  const [details, setDetails] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const msg = `Category: ${inquiryType} | Brand/Contact: ${company} (${email}) | Details: ${details}`;
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "correction",
          page: `ADVERTISE: ${inquiryType} - ${company}`,
          message: msg,
          source: url || undefined,
          website,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || "Unable to submit inquiry.");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="card" style={{ padding: 28 }}>
        <h3>Inquiry Received</h3>
        <p className="muted" style={{ marginTop: 8 }}>
          Thank you! Your sponsorship or editorial inquiry has been logged into our review queue. We review relevant food, grilling, and dining partnerships within 24–48 hours.
        </p>
        <button type="button" className="btn btn-dark" style={{ marginTop: 14 }} onClick={() => setDone(false)}>
          Send Another Inquiry
        </button>
      </div>
    );
  }

  return (
    <form className="card" onSubmit={submit} style={{ display: "grid", gap: 14, padding: 28 }}>
      <h2>Partner &amp; Sponsorship Inquiry</h2>
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{ position: "absolute", left: "-9999px", width: 1, height: 1 }}
        aria-hidden="true"
      />
      <label>
        Partnership Type
        <select value={inquiryType} onChange={(e) => setInquiryType(e.target.value)} style={{ display: "block", width: "100%", padding: 11, marginTop: 6 }}>
          <option value="Sponsored Editorial / Guest Post">Sponsored Editorial / Guest Post</option>
          <option value="Display Banner Ad Placement">Display Banner Ad Placement (Header / In-Menu / Footer)</option>
          <option value="Brand & Affiliate Partnership">Brand &amp; Delivery Affiliate Partnership</option>
        </select>
      </label>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <label>
          Name / Company
          <input required value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Your Brand or Agency" style={{ display: "block", width: "100%", padding: 11, marginTop: 6 }} />
        </label>
        <label>
          Business Email
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" style={{ display: "block", width: "100%", padding: 11, marginTop: 6 }} />
        </label>
      </div>
      <label>
        Website URL (Optional)
        <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." style={{ display: "block", width: "100%", padding: 11, marginTop: 6 }} />
      </label>
      <label>
        Proposal / Topic &amp; Placement Details
        <textarea required minLength={10} rows={4} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Describe your article topic, banner size, or campaign goals..." style={{ display: "block", width: "100%", padding: 11, marginTop: 6 }} />
      </label>
      {error && <p style={{ color: "var(--red)" }}>{error}</p>}
      <button type="submit" className="btn btn-dark" disabled={busy}>
        {busy ? "Sending Inquiry…" : "Submit Partnership Inquiry"}
      </button>
    </form>
  );
}
