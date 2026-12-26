"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function MonetizationStudio() {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    adsense_publisher_id: "",
    ads_enabled: "false",
    header_ad_code: "",
    in_menu_ad_code: "",
    footer_ad_code: "",
    delivery_affiliate_url: "",
  });

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json() as Promise<{ ok?: boolean; settings?: Record<string, string> }>)
      .then((d) => {
        if (d.settings) {
          setForm((prev) => ({ ...prev, ...d.settings }));
        }
      })
      .catch(() => {});
  }, []);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function saveAds(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { ok?: boolean };
      if (data.ok) {
        setMessage("Monetization & Ad settings saved successfully!");
      }
    } catch {
      setMessage("Failed to save monetization settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="container section admin-editor">
      <div className="eyebrow">CONTROL CENTER · REVENUE ENGINE</div>
      <h1>Monetization & Ad Placements</h1>
      <p className="muted">
        Manage Google AdSense scripts, display banner placements, and food delivery affiliate partnerships without code editing.
      </p>

      {message && <div className="admin-notice" style={{ marginTop: 16 }}>{message}</div>}

      <form className="card" style={{ marginTop: 24, padding: 28 }} onSubmit={saveAds}>
        <h2>1. Global Ad Status</h2>
        <div className="admin-field-grid" style={{ marginTop: 14 }}>
          <label>
            Master Ad Switch
            <select value={form.ads_enabled} onChange={(e) => set("ads_enabled", e.target.value)}>
              <option value="false">Disabled (No Ads Displayed)</option>
              <option value="true">Enabled (Display Live Ads)</option>
            </select>
          </label>
          <label>
            Google AdSense Publisher ID
            <input value={form.adsense_publisher_id} onChange={(e) => set("adsense_publisher_id", e.target.value)} placeholder="pub-xxxxxxxxxxxxxxxx" />
          </label>
        </div>

        <h2 style={{ marginTop: 28 }}>2. Targeted Ad Placements (HTML / Script Code)</h2>
        <label style={{ marginTop: 12 }}>
          Header Top Ad Banner (728x90 / Responsive)
          <textarea rows={3} value={form.header_ad_code} onChange={(e) => set("header_ad_code", e.target.value)} placeholder="<!-- Paste AdSense / Mediavine script here -->" />
        </label>
        <label style={{ marginTop: 12 }}>
          In-Menu Grid Ad (Native Responsive Display)
          <textarea rows={3} value={form.in_menu_ad_code} onChange={(e) => set("in_menu_ad_code", e.target.value)} placeholder="<!-- Paste in-feed ad unit here -->" />
        </label>
        <label style={{ marginTop: 12 }}>
          Footer / Sticky Bottom Ad
          <textarea rows={3} value={form.footer_ad_code} onChange={(e) => set("footer_ad_code", e.target.value)} placeholder="<!-- Paste bottom anchor ad here -->" />
        </label>

        <h2 style={{ marginTop: 28 }}>3. Food Delivery Affiliate Partnerships</h2>
        <label style={{ marginTop: 12 }}>
          DoorDash / UberEats Referral Link (Optional)
          <input value={form.delivery_affiliate_url} onChange={(e) => set("delivery_affiliate_url", e.target.value)} placeholder="https://..." />
        </label>

        <button className="btn btn-dark" style={{ marginTop: 24 }} disabled={saving}>
          {saving ? "Saving Monetization…" : "Save Monetization Settings"}
        </button>
      </form>

      <p style={{ marginTop: 28 }}>
        <Link href="/admin/dashboard">← Back to Studio Overview</Link>
      </p>
    </main>
  );
}