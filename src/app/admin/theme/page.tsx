"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function ThemeStudio() {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    site_logo_url: "",
    site_logo_text: "COOK OUT INDEX",
    hero_video_url: "https://videos.pexels.com/video-files/5920312/5920312-hd_1920_1080_25fps.mp4",
    hero_headline: "The Cook Out menu, decoded.",
    hero_subheadline: "Search the menu. Compare nutrition. Build a tray. Explore prices by location. Then ask AI anything.",
    hero_kicker: "INDEPENDENT MENU INTELLIGENCE · 2026",
    primary_accent_color: "#f05a28",
    trust_bar_text: "INDEPENDENT · Not affiliated with Cook Out",
  });

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((d: { ok?: boolean; settings?: Record<string, string> }) => {
        if (d.settings) {
          setForm((prev) => ({ ...prev, ...d.settings }));
        }
      })
      .catch(() => {});
  }, []);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (data.ok) {
        setMessage("Theme & Hero settings updated successfully!");
      }
    } catch {
      setMessage("Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="container section admin-editor">
      <div className="eyebrow">CONTROL CENTER · VISUAL STUDIO</div>
      <h1>Theme, Video & Hero Layout Manager</h1>
      <p className="muted">
        Full autonomous control over your website branding, logo, background video loop, and typography without editing code.
      </p>

      {message && <div className="admin-notice" style={{ marginTop: 16 }}>{message}</div>}

      <form className="card" style={{ marginTop: 24, padding: 28 }} onSubmit={saveSettings}>
        <h2>1. Logo & Brand Identity</h2>
        <div className="admin-field-grid" style={{ marginTop: 14 }}>
          <label>
            Brand Name Text
            <input value={form.site_logo_text} onChange={(e) => set("site_logo_text", e.target.value)} />
          </label>
          <label>
            Custom Logo Image URL (Optional)
            <input value={form.site_logo_url} onChange={(e) => set("site_logo_url", e.target.value)} placeholder="https://... (Direct image link)" />
          </label>
        </div>

        <h2 style={{ marginTop: 28 }}>2. Hero Background Video Loop</h2>
        <label style={{ marginTop: 12 }}>
          Background Video URL (.mp4)
          <input value={form.hero_video_url} onChange={(e) => set("hero_video_url", e.target.value)} placeholder="https://... Direct MP4 video stream" />
        </label>
        <small className="muted">Paste any high-resolution Cook Out sizzling/flame-grill video link to instantly replace the background.</small>

        <h2 style={{ marginTop: 28 }}>3. Hero Typography & Copywriting</h2>
        <label style={{ marginTop: 12 }}>
          Kicker (Top Eyebrow Text)
          <input value={form.hero_kicker} onChange={(e) => set("hero_kicker", e.target.value)} />
        </label>
        <label style={{ marginTop: 12 }}>
          Main Headline (H1)
          <input value={form.hero_headline} onChange={(e) => set("hero_headline", e.target.value)} />
        </label>
        <label style={{ marginTop: 12 }}>
          Subheadline Paragraph
          <textarea rows={3} value={form.hero_subheadline} onChange={(e) => set("hero_subheadline", e.target.value)} />
        </label>

        <h2 style={{ marginTop: 28 }}>4. Legal & Trust Bar</h2>
        <label style={{ marginTop: 12 }}>
          Trust Strip Disclaimer Text
          <input value={form.trust_bar_text} onChange={(e) => set("trust_bar_text", e.target.value)} />
        </label>

        <button className="btn btn-dark" style={{ marginTop: 24 }} disabled={saving}>
          {saving ? "Saving Changes…" : "Save Theme & Hero Settings"}
        </button>
      </form>

      <p style={{ marginTop: 28 }}>
        <Link href="/admin/dashboard">← Back to Studio Overview</Link>
      </p>
    </main>
  );
}