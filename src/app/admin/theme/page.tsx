"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { NavigationItem } from "@/types/cms";

const defaultNav: NavigationItem[] = [
  { id: "1", label: "Menu", href: "/menu/", sort_order: 1 },
  { id: "2", label: "Prices", href: "/menu/prices/", sort_order: 2 },
  { id: "3", label: "Nutrition", href: "/nutrition/", sort_order: 3 },
  { id: "4", label: "Locations", href: "/locations/", sort_order: 4 },
  { id: "5", label: "Tools", href: "/tools/", sort_order: 5 },
];

export default function ThemeStudio() {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [navLinks, setNavLinks] = useState<NavigationItem[]>(defaultNav);
  const [form, setForm] = useState({
    site_name: "COOK OUT INDEX",
    site_logo_url: "",
    site_logo_alt: "Cook Out Index Logo",
    hero_video_url: "https://videos.pexels.com/video-files/5920312/5920312-hd_1920_1080_25fps.mp4",
    hero_poster_url: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1400&q=85",
    hero_kicker: "INDEPENDENT MENU INTELLIGENCE · 2026",
    hero_headline: "The Cook Out menu, decoded.",
    hero_subheadline: "Search the menu. Compare nutrition. Build a tray. Explore prices by location. Then ask AI anything.",
    primary_color: "#f05a28",
    secondary_color: "#11100e",
    accent_color: "#ffc800",
    background_color: "#fffaf5",
    font_heading: "Georgia, serif",
    font_body: "Inter, sans-serif",
    trust_bar_text: "Not affiliated with Cook Out",
  });

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json() as Promise<{ ok?: boolean; settings?: Record<string, string> }>)
      .then((d) => {
        if (!d.settings) return;
        const s = d.settings;
        setForm((prev) => ({
          ...prev,
          site_name: s.site_name ?? prev.site_name,
          site_logo_url: s.site_logo_url ?? prev.site_logo_url,
          site_logo_alt: s.site_logo_alt ?? prev.site_logo_alt,
          hero_video_url: s.hero_video_url ?? prev.hero_video_url,
          hero_poster_url: s.hero_poster_url ?? prev.hero_poster_url,
          hero_kicker: s.hero_kicker ?? prev.hero_kicker,
          hero_headline: s.hero_headline ?? prev.hero_headline,
          hero_subheadline: s.hero_subheadline ?? prev.hero_subheadline,
          primary_color: s.primary_color ?? prev.primary_color,
          secondary_color: s.secondary_color ?? prev.secondary_color,
          accent_color: s.accent_color ?? prev.accent_color,
          background_color: s.background_color ?? prev.background_color,
          font_heading: s.font_heading ?? prev.font_heading,
          font_body: s.font_body ?? prev.font_body,
          trust_bar_text: s.trust_bar_text ?? prev.trust_bar_text,
        }));
        if (s.navbar_links) {
          try {
            const parsed = JSON.parse(s.navbar_links) as NavigationItem[];
            if (Array.isArray(parsed) && parsed.length > 0) setNavLinks(parsed);
          } catch {
            // keep defaults
          }
        }
      })
      .catch(() => {});
  }, []);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  function updateNav(index: number, key: "label" | "href", value: string) {
    setNavLinks((list) => list.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  }

  function moveNav(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= navLinks.length) return;
    const copy = [...navLinks];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setNavLinks(copy.map((item, i) => ({ ...item, sort_order: i + 1 })));
  }

  function addNav() {
    setNavLinks((list) => [
      ...list,
      { id: String(Date.now()), label: "New Link", href: "/menu/", sort_order: list.length + 1 },
    ]);
  }

  function removeNav(index: number) {
    setNavLinks((list) => list.filter((_, i) => i !== index).map((item, i) => ({ ...item, sort_order: i + 1 })));
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const payload = { ...form, navbar_links: JSON.stringify(navLinks) };
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed to save settings.");
      setMessage("Theme, Hero & Navigation settings saved to D1!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-editor" style={{ display: "grid", gap: 22 }}>
      <div className="adm-page-header">
        <div>
          <span className="adm-kicker">Visual Customizer</span>
          <h1>Theme, Hero &amp; Navigation</h1>
          <p className="adm-subtitle">
            Control brand colors, typography, logo, hero background video, and header navigation links.
          </p>
        </div>
        <div className="adm-header-actions">
          <Link href="/" target="_blank" className="adm-btn adm-btn-secondary">View Live Site ↗</Link>
        </div>
      </div>

      {message && <div className="admin-notice">{message}</div>}
      {error && <div className="admin-error">{error}</div>}

      <form onSubmit={saveSettings} style={{ display: "grid", gap: 18 }}>
        <section className="card" style={{ padding: 22 }}>
          <h2>1. Brand Identity &amp; Logo</h2>
          <div className="adm-logo-row" style={{ marginTop: 14 }}>
            <div style={{ display: "grid", gap: 12 }}>
              <label>
                Site Brand Name
                <input value={form.site_name} onChange={(e) => set("site_name", e.target.value)} />
              </label>
              <label>
                Custom Logo Image URL (Leave blank for CO monogram)
                <input value={form.site_logo_url} onChange={(e) => set("site_logo_url", e.target.value)} placeholder="https://..." />
              </label>
              <label>
                Logo Alt Text
                <input value={form.site_logo_alt} onChange={(e) => set("site_logo_alt", e.target.value)} />
              </label>
            </div>
            <div className="adm-logo-box">
              {form.site_logo_url ? (
                <img src={form.site_logo_url} alt={form.site_logo_alt} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
              ) : (
                <div style={{ textAlign: "center" }}>
                  <span className="adm-brand-mark" style={{ margin: "0 auto", width: 38, height: 38, fontSize: 13 }}>CO</span>
                  <small className="muted" style={{ display: "block", marginTop: 8, fontSize: 11 }}>Default Mark</small>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="card" style={{ padding: 22 }}>
          <h2>2. Global Color Palette &amp; Typography</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, marginTop: 14 }}>
            <label>
              Primary Brand Color
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="color" value={form.primary_color} onChange={(e) => set("primary_color", e.target.value)} style={{ width: 44, height: 40, padding: 2 }} />
                <input value={form.primary_color} onChange={(e) => set("primary_color", e.target.value)} />
              </div>
            </label>
            <label>
              Dark Surface Color
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="color" value={form.secondary_color} onChange={(e) => set("secondary_color", e.target.value)} style={{ width: 44, height: 40, padding: 2 }} />
                <input value={form.secondary_color} onChange={(e) => set("secondary_color", e.target.value)} />
              </div>
            </label>
            <label>
              Highlight Accent
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="color" value={form.accent_color} onChange={(e) => set("accent_color", e.target.value)} style={{ width: 44, height: 40, padding: 2 }} />
                <input value={form.accent_color} onChange={(e) => set("accent_color", e.target.value)} />
              </div>
            </label>
            <label>
              Paper Background
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="color" value={form.background_color} onChange={(e) => set("background_color", e.target.value)} style={{ width: 44, height: 40, padding: 2 }} />
                <input value={form.background_color} onChange={(e) => set("background_color", e.target.value)} />
              </div>
            </label>
          </div>
          <div className="admin-field-grid" style={{ marginTop: 14 }}>
            <label>
              Heading Font Family
              <select value={form.font_heading} onChange={(e) => set("font_heading", e.target.value)}>
                <option value="Georgia, serif">Georgia Editorial Serif</option>
                <option value="Inter, sans-serif">Inter Modern Sans</option>
                <option value="ui-serif, Cambria, serif">Classic Editorial Serif</option>
                <option value="system-ui, sans-serif">System Sans</option>
              </select>
            </label>
            <label>
              Body Font Family
              <select value={form.font_body} onChange={(e) => set("font_body", e.target.value)}>
                <option value="Inter, sans-serif">Inter Clean Sans</option>
                <option value="system-ui, -apple-system, sans-serif">Native System UI</option>
                <option value="Georgia, serif">Georgia Serif</option>
              </select>
            </label>
          </div>
        </section>

        <section className="card" style={{ padding: 22 }}>
          <h2>3. Hero Section &amp; Live Video Preview</h2>
          <div className="adm-split-2" style={{ marginTop: 14 }}>
            <div style={{ display: "grid", gap: 12 }}>
              <label>
                Kicker Text
                <input value={form.hero_kicker} onChange={(e) => set("hero_kicker", e.target.value)} />
              </label>
              <label>
                Main Headline (H1)
                <input value={form.hero_headline} onChange={(e) => set("hero_headline", e.target.value)} />
              </label>
              <label>
                Subheadline
                <textarea rows={2} value={form.hero_subheadline} onChange={(e) => set("hero_subheadline", e.target.value)} />
              </label>
              <label>
                Background Video URL (.mp4)
                <input value={form.hero_video_url} onChange={(e) => set("hero_video_url", e.target.value)} />
              </label>
              <label>
                Hero Card Feature Photo URL
                <input value={form.hero_poster_url} onChange={(e) => set("hero_poster_url", e.target.value)} />
              </label>
            </div>
            <div className="adm-video-box">
              {form.hero_video_url ? (
                <video
                  key={form.hero_video_url}
                  src={form.hero_video_url}
                  autoPlay
                  muted
                  loop
                  playsInline
                  controls
                  style={{ width: "100%", height: "100%", maxHeight: 290, objectFit: "cover" }}
                />
              ) : (
                <span className="muted">No video URL entered</span>
              )}
            </div>
          </div>
        </section>

        <section className="card" style={{ padding: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <h2>4. Header Navigation Links</h2>
            <button type="button" className="adm-btn adm-btn-secondary" onClick={addNav}>
              + Add Menu Link
            </button>
          </div>
          <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
            {navLinks.map((item, idx) => (
              <div key={item.id} className="adm-nav-edit-row">
                <input value={item.label} onChange={(e) => updateNav(idx, "label", e.target.value)} placeholder="Label (e.g. Menu)" />
                <input value={item.href} onChange={(e) => updateNav(idx, "href", e.target.value)} placeholder="/menu/" />
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" onClick={() => moveNav(idx, -1)} className="adm-icon-btn" title="Move Up">↑</button>
                  <button type="button" onClick={() => moveNav(idx, 1)} className="adm-icon-btn" title="Move Down">↓</button>
                  <button type="button" onClick={() => removeNav(idx)} className="adm-icon-btn is-danger" title="Remove">×</button>
                </div>
              </div>
            ))}
          </div>
          <label style={{ marginTop: 18 }}>
            Trust Strip Note
            <input value={form.trust_bar_text} onChange={(e) => set("trust_bar_text", e.target.value)} />
          </label>
        </section>

        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <button type="submit" className="adm-btn adm-btn-primary" disabled={saving}>
            {saving ? "Saving Settings…" : "Save All Theme & Layout Settings"}
          </button>
          <Link href="/admin/dashboard" className="adm-btn adm-btn-secondary">← Back to Overview</Link>
        </div>
      </form>
    </div>
  );
}
