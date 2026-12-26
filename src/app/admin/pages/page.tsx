"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { CmsPage } from "@/types/cms";

type PageWithCount = CmsPage & { sections_count: number };
type PagesResponse = { ok?: boolean; pages?: PageWithCount[] };

export default function PagesStudio() {
  const [pages, setPages] = useState<PageWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ title: "", slug: "", layout_type: "default" });
  const [error, setError] = useState("");

  function loadPages() {
    setLoading(true);
    fetch("/api/admin/cms/pages")
      .then((r) => r.json() as Promise<PagesResponse>)
      .then((d) => {
        if (d.pages) setPages(d.pages);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/cms/pages")
      .then((r) => r.json() as Promise<PagesResponse>)
      .then((d) => {
        if (active && d.pages) setPages(d.pages);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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
    <div className="admin-editor" style={{ display: "grid", gap: 22 }}>
      <div className="adm-page-header">
        <div>
          <span className="adm-kicker">Pages Engine</span>
          <h1>Dynamic Pages &amp; Layouts</h1>
          <p className="adm-subtitle">
            Create, edit, publish, and organize custom pages with modular sections and per-page SEO.
          </p>
        </div>
        <div className="adm-header-actions">
          <button type="button" className="adm-btn adm-btn-primary" onClick={() => setModalOpen(true)}>
            + Create New Page
          </button>
        </div>
      </div>

      {modalOpen && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal">
            <h2>Create New Dynamic Page</h2>
            <p className="muted" style={{ marginTop: 4 }}>Configure the title, slug URL, and base layout template.</p>

            {error && <div className="admin-error" style={{ marginTop: 12 }}>{error}</div>}

            <form onSubmit={createPage} style={{ display: "grid", gap: 14, marginTop: 18 }}>
              <label>
                Page Title
                <input required placeholder="e.g. Cook Out Secret Menu" value={form.title} onChange={(e) => handleTitleChange(e.target.value)} />
              </label>

              <label>
                Page URL Slug
                <input required placeholder="e.g. cook-out-secret-menu" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
              </label>

              <label>
                Layout Template
                <select value={form.layout_type} onChange={(e) => setForm({ ...form, layout_type: e.target.value })}>
                  <option value="default">Standard Content Page</option>
                  <option value="landing">High-Impact Landing Page</option>
                  <option value="fullwidth">Full-Width Canvas</option>
                </select>
              </label>

              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button type="submit" className="adm-btn adm-btn-primary" disabled={submitting}>
                  {submitting ? "Creating…" : "Create & Launch Page"}
                </button>
                <button type="button" className="adm-btn adm-btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="admin-product-list" style={{ marginTop: 0 }}>
        {loading ? (
          <p className="muted">Loading dynamic pages…</p>
        ) : pages.length > 0 ? (
          pages.map((p) => (
            <article key={p.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", padding: 18 }}>
              <div>
                <strong style={{ fontSize: 16 }}>{p.title}</strong>
                <p className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                  Slug: <code>/{p.slug}/</code> · Layout: {p.layout_type} · Sections: <strong>{p.sections_count}</strong>
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => toggleStatus(p)}
                  className="adm-status-pill"
                  style={{
                    cursor: "pointer",
                    color: p.status === "published" ? "#6ee7b7" : undefined,
                    borderColor: p.status === "published" ? "rgba(16,185,129,.3)" : undefined,
                  }}
                >
                  {p.status === "published" ? "● Published" : "○ Draft"}
                </button>
                <Link href={`/admin/pages/${p.id}`} className="adm-btn adm-btn-primary" style={{ padding: "7px 12px", fontSize: 12 }}>
                  Edit Layout &amp; SEO
                </Link>
                <Link href={`/${p.slug}/`} target="_blank" className="adm-btn adm-btn-secondary" style={{ padding: "7px 12px", fontSize: 12 }}>
                  Preview ↗
                </Link>
                <button type="button" onClick={() => deletePage(p.id)} className="adm-icon-btn is-danger" title="Delete Page">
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
    </div>
  );
}
