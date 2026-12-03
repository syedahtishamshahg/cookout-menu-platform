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

  async function toggleStatus(p: PageWithCount) {
    const nextStatus = p.status === "published" ? "draft" : "published";
    await fetch("/api/admin/cms/pages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, status: nextStatus }),
    });
    loadPages();
  }

  async function deletePage(id: string) {
    await fetch("/api/admin/cms/pages", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    loadPages();
  }

  return (
    <div className="admin-editor">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
        <div>
          <div className="eyebrow">CONTROL CENTER · PAGES ENGINE</div>
          <h1>Dynamic Pages &amp; Layouts</h1>
          <p className="muted">
            Create, edit, publish, and organize custom pages with modular Elementor-style sections and per-page SEO.
          </p>
        </div>
        <button type="button" className="btn btn-dark" onClick={() => setModalOpen(true)}>
          + Create New Page
        </button>
      </div>

      {modalOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 9999, display: "grid", placeItems: "center", padding: 20 }}>
          <div className="card" style={{ width: "min(520px, 100%)", padding: 28, background: "#1c1917", color: "#fff", border: "1px solid #444" }}>
            <h2>Create New Dynamic Page</h2>
            <p className="muted" style={{ fontSize: 13 }}>Configure the title, slug URL, and base layout template for your new page.</p>

            {error && <div className="admin-error" style={{ marginTop: 10 }}>{error}</div>}

            <form onSubmit={createPage} style={{ display: "grid", gap: 14, marginTop: 18 }}>
              <label>
                Page Title
                <input
                  required
                  placeholder="e.g. Cook Out Secret Menu"
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                />
              </label>

              <label>
                Page URL Slug
                <input
                  required
                  placeholder="e.g. cook-out-secret-menu"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                />
              </label>

              <label>
                Layout Template
                <select
                  value={form.layout_type}
                  onChange={(e) => setForm({ ...form, layout_type: e.target.value })}
                >
                  <option value="default">Standard Content Page</option>
                  <option value="landing">High-Impact Landing Page</option>
                  <option value="fullwidth">Full-Width Canvas (Elementor Style)</option>
                </select>
              </label>

              <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                <button type="submit" className="btn btn-dark" disabled={submitting}>
                  {submitting ? "Creating…" : "Create & Launch Page"}
                </button>
                <button type="button" className="btn" onClick={() => setModalOpen(false)} style={{ background: "#2a2724", color: "#fff", border: "1px solid #444" }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="admin-product-list" style={{ marginTop: 28 }}>
        {loading ? (
          <p className="muted">Loading dynamic pages…</p>
        ) : pages.length > 0 ? (
          pages.map((p) => (
            <article key={p.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", padding: 20 }}>
              <div>
                <strong style={{ fontSize: 19 }}>{p.title}</strong>
                <p className="muted" style={{ fontSize: 12, marginTop: 5 }}>
                  Slug: <code style={{ color: "#ff8b61" }}>/{p.slug}/</code> · Layout: {p.layout_type} · Sections: <strong>{p.sections_count}</strong>
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => toggleStatus(p)}
                  style={{
                    fontSize: 11,
                    padding: "6px 10px",
                    background: p.status === "published" ? "rgba(108,206,134,.15)" : "rgba(255,255,255,.06)",
                    color: p.status === "published" ? "#8ce0a3" : "#bbb",
                    border: "1px solid rgba(255,255,255,.15)",
                    cursor: "pointer",
                  }}
                >
                  {p.status === "published" ? "● PUBLISHED" : "○ DRAFT"}
                </button>
                <Link href={`/admin/pages/${p.id}`} className="btn btn-dark" style={{ fontSize: 12, padding: "8px 13px" }}>
                  Edit Layout &amp; SEO ↗
                </Link>
                <Link href={`/${p.slug}/`} target="_blank" className="btn" style={{ fontSize: 12, padding: "8px 12px", background: "#24211e", color: "#fff", border: "1px solid #444" }}>
                  Preview ↗
                </Link>
                <button
                  type="button"
                  onClick={() => deletePage(p.id)}
                  style={{ fontSize: 12, padding: "8px 11px", background: "#431e19", color: "#ffb8aa", border: "1px solid #723026", cursor: "pointer" }}
                  title="Delete Page"
                >
                  ×
                </button>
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

      <p style={{ marginTop: 28 }}>
        <Link href="/admin/dashboard" className="muted">← Back to Enterprise Dashboard</Link>
      </p>
    </div>
  );
}
