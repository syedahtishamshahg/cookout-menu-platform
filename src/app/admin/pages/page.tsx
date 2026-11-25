"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { CmsPage } from "@/types/cms";

type PageWithCount = CmsPage & { sections_count: number };

export default function PagesStudio() {
  const [pages, setPages] = useState<PageWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ title: "", slug: "", layout_type: "default" });
  const [error, setError] = useState("");

  useEffect(() => {
    loadPages();
  }, []);

  function loadPages() {
    setLoading(true);
    fetch("/api/admin/cms/pages")
      .then((r) => r.json())
      .then((d: { ok?: boolean; pages?: PageWithCount[] }) => {
        if (d.pages) setPages(d.pages);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  function handleTitleChange(title: string) {
    const slug = title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-");
    setForm({ ...form, title, slug });
  }

  async function createPage(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title || !form.slug) return;
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/admin/cms/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed to create page");

      setModalOpen(false);
      setForm({ title: "", slug: "", layout_type: "default" });
      loadPages();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error creating page");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container section admin-editor">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
        <div>
          <div className="eyebrow">CONTROL CENTER · PAGES ENGINE</div>
          <h1>Dynamic Pages & Layouts</h1>
          <p className="muted">
            Create, edit, and organize custom dynamic website pages with modular Elementor-style components.
          </p>
        </div>
        <button className="btn btn-dark" onClick={() => setModalOpen(true)}>
          + Create New Page
        </button>
      </div>

      {modalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 9999, display: "grid", placeItems: "center", padding: 20 }}>
          <div className="card" style={{ width: "min(520px, 100%)", padding: 28, background: "#1c1917", color: "#fff", border: "1px solid #444" }}>
            <h2>Create New Dynamic Page</h2>
            <p className="muted" style={{ fontSize: 13 }}>Configure the title, slug URL, and base layout template for your new page.</p>

            {error && <p style={{ color: "var(--red)", marginTop: 10 }}>{error}</p>}

            <form onSubmit={createPage} style={{ display: "grid", gap: 14, marginTop: 18 }}>
              <label>
                Page Title
                <input
                  required
                  placeholder="e.g. Cook Out Deals & Secret Menu"
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  style={{ width: "100%", padding: 10, marginTop: 6 }}
                />
              </label>

              <label>
                Page URL Slug
                <input
                  required
                  placeholder="e.g. deals-and-secret-menu"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  style={{ width: "100%", padding: 10, marginTop: 6 }}
                />
              </label>

              <label>
                Layout Template
                <select
                  value={form.layout_type}
                  onChange={(e) => setForm({ ...form, layout_type: e.target.value })}
                  style={{ width: "100%", padding: 10, marginTop: 6 }}
                >
                  <option value="default">Standard Content Page</option>
                  <option value="landing">High-Impact Landing Page (No Subtitle)</option>
                  <option value="fullwidth">Full-Width Canvas (Elementor Style)</option>
                </select>
              </label>

              <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                <button type="submit" className="btn btn-dark" disabled={submitting} style={{ background: "var(--red)", color: "#fff" }}>
                  {submitting ? "Creating…" : "Create & Launch Page"}
                </button>
                <button type="button" className="btn" onClick={() => setModalOpen(false)} style={{ background: "#333", color: "#fff" }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="admin-product-list" style={{ marginTop: 32 }}>
        {loading ? (
          <p className="muted">Loading dynamic pages…</p>
        ) : pages.length > 0 ? (
          pages.map((p) => (
            <article key={p.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 20 }}>
              <div>
                <strong style={{ fontSize: 20 }}>{p.title}</strong>
                <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>
                  Slug: <code style={{ color: "var(--red)" }}>/{p.slug}/</code> · Layout: {p.layout_type} · Sections: <strong>{p.sections_count}</strong>
                </p>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ fontSize: 11, padding: "4px 8px", borderRadius: 6, background: p.status === "published" ? "#1b4332" : "#3d3a37", color: p.status === "published" ? "#74c69d" : "#bbb" }}>
                  {p.status.toUpperCase()}
                </span>
                <Link href={`/${p.slug}/`} target="_blank" className="btn" style={{ fontSize: 12, padding: "8px 12px", border: "1px solid #444" }}>
                  View Live ↗
                </Link>
              </div>
            </article>
          ))
        ) : (
          <div className="card" style={{ textAlign: "center", padding: 40 }}>
            <h3>No Custom Dynamic Pages Yet</h3>
            <p className="muted">Click &ldquo;+ Create New Page&rdquo; to build your first custom page with dynamic modular sections.</p>
          </div>
        )}
      </div>

      <p style={{ marginTop: 32 }}>
        <Link href="/admin/dashboard">← Back to Enterprise Dashboard</Link>
      </p>
    </main>
  );
}
