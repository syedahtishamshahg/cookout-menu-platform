"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Option = { id: string; label: string };

export default function AdminPriceForm({
  items,
  locations,
  sources,
}: {
  items: Option[];
  locations: Option[];
  sources: Option[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setMessage("");
    setOk(false);

    try {
      const response = await fetch("/api/admin/prices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menu_item_id: data.get("menu_item_id"),
          location_id: data.get("location_id"),
          amount: data.get("amount"),
          currency: data.get("currency") || "USD",
          source_id: data.get("source_id"),
          captured_at: data.get("captured_at"),
          verified_at: data.get("verified_at") || "",
          confidence: data.get("confidence"),
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        status?: string;
      };
      if (!response.ok) throw new Error(payload.error || "Could not save the price.");

      setOk(true);
      setMessage(
        payload.status === "verified"
          ? "Saved as a verified price — it will appear on the public price page."
          : "Saved as unverified — it stays hidden until a verification date is added."
      );
      form.reset();
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the price.");
    } finally {
      setBusy(false);
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const inputStyle = { display: "block", width: "100%", padding: 10, marginTop: 6 } as const;

  return (
    <form className="card" style={{ marginTop: 24 }} onSubmit={onSubmit}>
      <h2 style={{ marginTop: 0 }}>Add a price</h2>
      <p className="muted">
        A price is published only when it has a source and a verification date. Without a verification
        date it is stored as unverified and stays hidden.
      </p>

      {items.length === 0 || locations.length === 0 || sources.length === 0 ? (
        <p className="muted">
          You need at least one active menu item, one active location and one price source before a price
          can be recorded.
        </p>
      ) : (
        <>
          <div className="admin-field-grid">
            <label>
              Menu item
              <select name="menu_item_id" required style={inputStyle}>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Location
              <select name="location_id" required style={inputStyle}>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="admin-field-grid">
            <label>
              Amount
              <input name="amount" type="number" min="0.01" step="0.01" required style={inputStyle} />
            </label>
            <label>
              Currency
              <input name="currency" defaultValue="USD" maxLength={3} style={inputStyle} />
            </label>
          </div>

          <label style={{ display: "block", marginTop: 14 }}>
            Source
            <select name="source_id" required style={inputStyle}>
              {sources.map((source) => (
                <option key={source.id} value={source.id}>
                  {source.label}
                </option>
              ))}
            </select>
          </label>

          <div className="admin-field-grid">
            <label>
              Captured on
              <input name="captured_at" type="date" defaultValue={today} required style={inputStyle} />
            </label>
            <label>
              Verified on (leave empty to keep unverified)
              <input name="verified_at" type="date" style={inputStyle} />
            </label>
            <label>
              Confidence
              <select name="confidence" defaultValue="medium" style={inputStyle}>
                <option value="high">high</option>
                <option value="medium">medium</option>
                <option value="low">low</option>
              </select>
            </label>
          </div>

          <button className="btn btn-dark" style={{ marginTop: 18 }} disabled={busy}>
            {busy ? "Saving…" : "Save price"}
          </button>
        </>
      )}

      {message && (
        <p className="muted" role="status" style={{ color: ok ? undefined : "#b3261e" }}>
          {message}
        </p>
      )}
    </form>
  );
}
