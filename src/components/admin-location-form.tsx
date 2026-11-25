"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Option = { id: string; label: string };

const DAYS = [
  { value: "0", label: "Sunday" },
  { value: "1", label: "Monday" },
  { value: "2", label: "Tuesday" },
  { value: "3", label: "Wednesday" },
  { value: "4", label: "Thursday" },
  { value: "5", label: "Friday" },
  { value: "6", label: "Saturday" },
];

export default function AdminLocationForm({
  locations,
  sources,
}: {
  locations: Option[];
  sources: Option[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ form: "location" | "hours" | null; ok: boolean; text: string }>({
    form: null,
    ok: false,
    text: "",
  });

  const inputStyle = { display: "block", width: "100%", padding: 10, marginTop: 6 } as const;
  const today = new Date().toISOString().slice(0, 10);

  async function send(url: string, method: "POST" | "PUT", body: unknown, form: "location" | "hours") {
    setBusy(true);
    setResult({ form, ok: false, text: "" });
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Could not save.");
      setResult({ form, ok: true, text: "Saved. It is now visible on the public site." });
      router.refresh();
      return true;
    } catch (error) {
      setResult({
        form,
        ok: false,
        text: error instanceof Error ? error.message : "Could not save.",
      });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addLocation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const saved = await send("/api/admin/locations", "POST", {
      state_name: data.get("state_name"),
      state_code: data.get("state_code"),
      city: data.get("city"),
      address: data.get("address"),
      phone: data.get("phone") || "",
      source_id: data.get("source_id"),
      last_checked: data.get("last_checked"),
    }, "location");
    if (saved) form.reset();
  }
  async function saveHours(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    await send("/api/admin/locations", "PUT", {
      location_id: data.get("location_id"),
      day_of_week: data.get("day_of_week"),
      opens_at: data.get("opens_at") || "",
      closes_at: data.get("closes_at") || "",
      notes: data.get("notes") || "",
      source_id: data.get("source_id"),
      last_checked: data.get("last_checked"),
    }, "hours");
  }

  return (
    <>
      <form className="card" style={{ marginTop: 24 }} onSubmit={addLocation}>
        <h2 style={{ marginTop: 0 }}>Add a location</h2>
        <p className="muted">
          A location is published only with a source and a check date. Nothing is guessed or scraped.
        </p>

        {sources.length === 0 ? (
          <p className="muted">Add a price source record before adding locations.</p>
        ) : (
          <>
            <div className="admin-field-grid">
              <label>
                City
                <input name="city" required style={inputStyle} />
              </label>
              <label>
                State name
                <input name="state_name" required placeholder="North Carolina" style={inputStyle} />
              </label>
            </div>
            <div className="admin-field-grid">
              <label>
                State code
                <input name="state_code" required maxLength={3} placeholder="NC" style={inputStyle} />
              </label>
              <label>
                Phone (optional)
                <input name="phone" style={inputStyle} />
              </label>
            </div>
            <label style={{ display: "block", marginTop: 14 }}>
              Address
              <input name="address" required style={inputStyle} />
            </label>
            <div className="admin-field-grid">
              <label>
                Source
                <select name="source_id" required style={inputStyle}>
                  {sources.map((source) => (
                    <option key={source.id} value={source.id}>
                      {source.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Last checked
                <input name="last_checked" type="date" defaultValue={today} required style={inputStyle} />
              </label>
            </div>
            <button className="btn btn-dark" style={{ marginTop: 18 }} disabled={busy}>
              {busy ? "Saving…" : "Save location"}
            </button>
          </>
        )}
        {result.form === "location" && result.text && (
          <p className="muted" role="status" style={{ color: result.ok ? undefined : "#b3261e" }}>
            {result.text}
          </p>
        )}
      </form>

      <form className="card" style={{ marginTop: 20 }} onSubmit={saveHours}>
        <h2 style={{ marginTop: 0 }}>Set opening hours</h2>
        <p className="muted">
          One row per weekday. Saving the same weekday again updates it instead of duplicating it.
        </p>

        {locations.length === 0 || sources.length === 0 ? (
          <p className="muted">Add a location first, then record its hours.</p>
        ) : (
          <>
            <div className="admin-field-grid">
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
              <label>
                Weekday
                <select name="day_of_week" defaultValue="1" style={inputStyle}>
                  {DAYS.map((day) => (
                    <option key={day.value} value={day.value}>
                      {day.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="admin-field-grid">
              <label>
                Opens
                <input name="opens_at" placeholder="10:30" style={inputStyle} />
              </label>
              <label>
                Closes
                <input name="closes_at" placeholder="23:00" style={inputStyle} />
              </label>
              <label>
                Notes (optional)
                <input name="notes" placeholder="Drive-thru open later" style={inputStyle} />
              </label>
            </div>
            <div className="admin-field-grid">
              <label>
                Source
                <select name="source_id" required style={inputStyle}>
                  {sources.map((source) => (
                    <option key={source.id} value={source.id}>
                      {source.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Last checked
                <input name="last_checked" type="date" defaultValue={today} required style={inputStyle} />
              </label>
            </div>
            <button className="btn btn-dark" style={{ marginTop: 18 }} disabled={busy}>
              {busy ? "Saving…" : "Save hours"}
            </button>
          </>
        )}
        {result.form === "hours" && result.text && (
          <p className="muted" role="status" style={{ color: result.ok ? undefined : "#b3261e" }}>
            {result.text}
          </p>
        )}
      </form>
    </>
  );
}
