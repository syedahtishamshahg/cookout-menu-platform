"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function SeoCommandStudio() {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    meta_title_template: "Cook Out Menu With Prices (2026 Updated) | %s",
    meta_default_description: "Explore the complete independent Cook Out menu index with verified prices, nutrition, calories, 40+ milkshakes, and location guides.",
    google_verification_code: "",
    bing_verification_code: "",
    indexnow_api_key: "",
    robots_txt_allow_ai: "true",
    canonical_base_domain: "https://cookout-menu-platform.syedahtishamshahg.workers.dev",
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

  async function saveSeo(e: React.FormEvent) {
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
        setMessage("Search Engine & AEO settings saved successfully!");
      }
    } catch {
      setMessage("Failed to save SEO settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="container section admin-editor">
      <div className="eyebrow">CONTROL CENTER · SEARCH SUPREMACY</div>
      <h1>SEO, AEO, GEO & AIO Command Center</h1>
      <p className="muted">
        Direct control over Google Search Console verification, Bing IndexNow, Generative AI crawling (ChatGPT, Perplexity), and Meta tags.
      </p>

      {message && <div className="admin-notice" style={{ marginTop: 16 }}>{message}</div>}

      <form className="card" style={{ marginTop: 24, padding: 28 }} onSubmit={saveSeo}>
        <h2>1. Global Meta Titles & On-Page SEO</h2>
        <label style={{ marginTop: 12 }}>
          Default Meta Title Pattern
          <input value={form.meta_title_template} onChange={(e) => set("meta_title_template", e.target.value)} />
        </label>
        <label style={{ marginTop: 12 }}>
          Default Meta Description (for Home & Fallbacks)
          <textarea rows={3} value={form.meta_default_description} onChange={(e) => set("meta_default_description", e.target.value)} />
        </label>

        <h2 style={{ marginTop: 28 }}>2. Search Console Verification Codes</h2>
        <div className="admin-field-grid" style={{ marginTop: 14 }}>
          <label>
            Google Search Console Meta Tag / HTML Code
            <input value={form.google_verification_code} onChange={(e) => set("google_verification_code", e.target.value)} placeholder="google-site-verification=..." />
          </label>
          <label>
            Bing Webmaster Verification Code
            <input value={form.bing_verification_code} onChange={(e) => set("bing_verification_code", e.target.value)} placeholder="msvalidate.01=..." />
          </label>
        </div>

        <h2 style={{ marginTop: 28 }}>3. AEO & AI Engine Optimization (LLM Crawlers)</h2>
        <div className="admin-field-grid" style={{ marginTop: 14 }}>
          <label>
            Allow AI Crawlers (ChatGPT, Perplexity, Claude, Gemini)
            <select value={form.robots_txt_allow_ai} onChange={(e) => set("robots_txt_allow_ai", e.target.value)}>
              <option value="true">Allowed (Optimal for AEO Citations)</option>
              <option value="false">Restricted</option>
            </select>
          </label>
          <label>
            Bing IndexNow API Key (Instant Crawl)
            <input value={form.indexnow_api_key} onChange={(e) => set("indexnow_api_key", e.target.value)} placeholder="Optional Instant Index Key" />
          </label>
        </div>

        <button className="btn btn-dark" style={{ marginTop: 24 }} disabled={saving}>
          {saving ? "Saving SEO Settings…" : "Save Search Engine Settings"}
        </button>
      </form>

      <p style={{ marginTop: 28 }}>
        <Link href="/admin/dashboard">← Back to Studio Overview</Link>
      </p>
    </main>
  );
}