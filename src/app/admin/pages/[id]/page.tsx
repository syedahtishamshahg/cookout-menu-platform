"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type FaqItem = { id: string; question: string; answer: string };

type SectionItem = {
  id: string;
  page_id: string;
  component_type: string;
  order_index: number;
  is_visible: boolean;
  data: Record<string, unknown>;
};

type PageInfo = {
  id: string;
  title: string;
  slug: string;
  status: string;
  layout_type: string;
};

const SECTION_TYPES = ["Hero", "MenuGrid", "AccordionFAQ", "RichText", "TrustStrip", "CallToAction"];

export default function PageBuilderEditor() {
  const params = useParams<{ id: string }>();
  const pageId = params.id;

  const [page, setPage] = useState<PageInfo | null>(null);
  const [sections, setSections] = useState<SectionItem[]>([]);
  const [seo, setSeo] = useState({
    meta_title: "",
    meta_description: "",
    canonical_url: "",
    focus_keywords: "",
    robots_directives: "index,follow",
    schema_type: "WebPage",
  });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/cms/sections?pageId=${encodeURIComponent(pageId)}`);
      const d = (await res.json()) as {
        ok?: boolean;
        page?: PageInfo;
        sections?: SectionItem[];
        seo?: Record<string, string | null>;
        error?: string;
      };
      if (!res.ok || !d.ok) throw new Error(d.error || "Unable to load page");
      setPage(d.page || null);
      setSections(d.sections || []);
      if (d.seo) {
        setSeo({
          meta_title: d.seo.meta_title || "",
          meta_description: d.seo.meta_description || "",
          canonical_url: d.seo.canonical_url || "",
          focus_keywords: d.seo.focus_keywords || "",
          robots_directives: d.seo.robots_directives || "index,follow",
          schema_type: d.seo.schema_type || "WebPage",
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [pageId]);

  useEffect(() => {
    if (!pageId) return;
    let active = true;
    fetch(`/api/admin/cms/sections?pageId=${encodeURIComponent(pageId)}`)
      .then((r) => r.json())
      .then((d: { ok?: boolean; page?: PageInfo; sections?: SectionItem[]; seo?: Record<string, string | null>; error?: string }) => {
        if (!active) return;
        if (!d.ok) throw new Error(d.error || "Unable to load page");
        setPage(d.page || null);
        setSections(d.sections || []);
        if (d.seo) {
          setSeo({
            meta_title: d.seo.meta_title || "",
            meta_description: d.seo.meta_description || "",
            canonical_url: d.seo.canonical_url || "",
            focus_keywords: d.seo.focus_keywords || "",
            robots_directives: d.seo.robots_directives || "index,follow",
            schema_type: d.seo.schema_type || "WebPage",
          });
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [pageId]);

  async function addSection(componentType: string) {
    setNotice("");
    const res = await fetch("/api/admin/cms/sections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pageId, componentType }),
    });
    if (res.ok) {
      setNotice(`Added ${componentType} section!`);
      void loadData();
    }
  }

  async function saveSection(section: SectionItem) {
    setNotice("");
    const res = await fetch("/api/admin/cms/sections", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sectionId: section.id, data: section.data, isVisible: section.is_visible }),
    });
    if (res.ok) setNotice(`Saved ${section.component_type} section!`);
  }

  async function toggleVisibility(section: SectionItem) {
    const nextVis = !section.is_visible;
    setSections((xs) => xs.map((x) => (x.id === section.id ? { ...x, is_visible: nextVis } : x)));
    await fetch("/api/admin/cms/sections", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sectionId: section.id, isVisible: nextVis }),
    });
  }

  async function moveSection(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const updated = copy.map((s, idx) => ({ ...s, order_index: idx }));
    setSections(updated);
    await fetch("/api/admin/cms/sections", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "reorder",
        reorder: updated.map((s) => ({ id: s.id, order_index: s.order_index })),
      }),
    });
    setNotice("Section order updated!");
  }

  async function deleteSection(sectionId: string) {
    await fetch("/api/admin/cms/sections", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sectionId }),
    });
    setSections((xs) => xs.filter((x) => x.id !== sectionId));
    setNotice("Section removed.");
  }

  async function saveSeo(e: React.FormEvent) {
    e.preventDefault();
    setNotice("");
    const res = await fetch("/api/admin/cms/sections", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "save_seo", pageId, seo }),
    });
    if (res.ok) setNotice("Page SEO & Schema metadata saved!");
  }

  function updateField(sectionId: string, key: string, value: unknown) {
    setSections((xs) =>
      xs.map((x) => (x.id === sectionId ? { ...x, data: { ...x.data, [key]: value } } : x))
    );
  }

  if (loading) return <div className="admin-editor"><h1>Loading Builder…</h1></div>;
  if (!page) return <div className="admin-editor"><h1>Page not found</h1><Link href="/admin/pages">← Back</Link></div>;

  return (
    <div className="admin-editor" style={{ display: "grid", gap: 22 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
        <div>
          <div className="eyebrow">ELEMENTOR BUILDER · /{page.slug}/</div>
          <h1>{page.title}</h1>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Link href={`/${page.slug}/`} target="_blank" className="btn btn-dark">View Live Page ↗</Link>
          <Link href="/admin/pages" className="btn" style={{ background: "#24211e", color: "#fff", border: "1px solid #444" }}>← All Pages</Link>
        </div>
      </div>

      {notice && <div className="admin-notice">{notice}</div>}
      {error && <div className="admin-error">{error}</div>}

      <section className="card" style={{ padding: 18 }}>
        <strong style={{ fontSize: 12, letterSpacing: ".1em", textTransform: "uppercase", color: "#ff9b75" }}>+ Add Modular Section</strong>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
          {SECTION_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => addSection(type)}
              style={{ padding: "8px 14px", background: "#24211e", color: "#fff", border: "1px solid rgba(255,255,255,.15)", cursor: "pointer" }}
            >
              + {type}
            </button>
          ))}
        </div>
      </section>

      <div style={{ display: "grid", gap: 16 }}>
        {sections.map((section, idx) => {
          const d = section.data;
          const faqItems = Array.isArray(d.items) ? (d.items as FaqItem[]) : [];

          return (
            <article key={section.id} className="card" style={{ padding: 22, opacity: section.is_visible ? 1 : 0.55 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14, borderBottom: "1px solid rgba(255,255,255,.08)", paddingBottom: 12 }}>
                <div>
                  <span style={{ fontSize: 11, color: "#ff9b75", fontWeight: 800 }}>0{idx + 1} · COMPONENT</span>
                  <h2 style={{ margin: "2px 0 0" }}>{section.component_type}</h2>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" onClick={() => moveSection(idx, -1)} style={{ padding: "6px 10px", background: "#24211e", color: "#fff", border: "1px solid #3c3732" }} title="Move Up">↑</button>
                  <button type="button" onClick={() => moveSection(idx, 1)} style={{ padding: "6px 10px", background: "#24211e", color: "#fff", border: "1px solid #3c3732" }} title="Move Down">↓</button>
                  <button type="button" onClick={() => toggleVisibility(section)} style={{ padding: "6px 10px", background: section.is_visible ? "rgba(108,206,134,.15)" : "#2a2724", color: section.is_visible ? "#8ce0a3" : "#aaa", border: "1px solid #3c3732" }}>
                    {section.is_visible ? "Visible" : "Hidden"}
                  </button>
                  <button type="button" onClick={() => deleteSection(section.id)} style={{ padding: "6px 10px", background: "#431e19", color: "#ffb8aa", border: "1px solid #723026" }}>×</button>
                </div>
              </div>

              {section.component_type === "Hero" && (
                <div style={{ display: "grid", gap: 12 }}>
                  <div className="admin-field-grid">
                    <label>Kicker<input value={String(d.kicker ?? "")} onChange={(e) => updateField(section.id, "kicker", e.target.value)} /></label>
                    <label>Headline<input value={String(d.headline ?? "")} onChange={(e) => updateField(section.id, "headline", e.target.value)} /></label>
                  </div>
                  <label>Subheadline<textarea rows={2} value={String(d.subheadline ?? "")} onChange={(e) => updateField(section.id, "subheadline", e.target.value)} /></label>
                  <div className="admin-field-grid">
                    <label>Button Label<input value={String(d.cta_label ?? "")} onChange={(e) => updateField(section.id, "cta_label", e.target.value)} /></label>
                    <label>Button URL<input value={String(d.cta_url ?? "")} onChange={(e) => updateField(section.id, "cta_url", e.target.value)} /></label>
                  </div>
                </div>
              )}

              {section.component_type === "MenuGrid" && (
                <div style={{ display: "grid", gap: 12 }}>
                  <div className="admin-field-grid">
                    <label>Title<input value={String(d.title ?? "")} onChange={(e) => updateField(section.id, "title", e.target.value)} /></label>
                    <label>
                      Category Filter
                      <select value={String(d.category_filter ?? "all")} onChange={(e) => updateField(section.id, "category_filter", e.target.value)}>
                        <option value="all">All Categories</option>
                        <option value="burgers">Burgers</option>
                        <option value="chicken">Chicken</option>
                        <option value="bbq">BBQ</option>
                        <option value="hot-dogs">Hot Dogs</option>
                        <option value="wraps">Wraps</option>
                        <option value="quesadillas">Quesadillas</option>
                        <option value="sides">Sides</option>
                        <option value="drinks">Drinks</option>
                        <option value="milkshakes">Milkshakes</option>
                        <option value="trays">Trays</option>
                      </select>
                    </label>
                  </div>
                  <label>Subtitle<input value={String(d.subtitle ?? "")} onChange={(e) => updateField(section.id, "subtitle", e.target.value)} /></label>
                </div>
              )}

              {section.component_type === "AccordionFAQ" && (
                <div style={{ display: "grid", gap: 12 }}>
                  <label>Heading<input value={String(d.heading ?? "")} onChange={(e) => updateField(section.id, "heading", e.target.value)} /></label>
                  {faqItems.map((faq, fIdx) => (
                    <div key={faq.id || fIdx} style={{ padding: 12, border: "1px solid rgba(255,255,255,.1)", borderRadius: 10, display: "grid", gap: 8 }}>
                      <input
                        placeholder="Question"
                        value={faq.question}
                        onChange={(e) => {
                          const next = faqItems.map((item, j) => (j === fIdx ? { ...item, question: e.target.value } : item));
                          updateField(section.id, "items", next);
                        }}
                      />
                      <textarea
                        rows={2}
                        placeholder="Answer"
                        value={faq.answer}
                        onChange={(e) => {
                          const next = faqItems.map((item, j) => (j === fIdx ? { ...item, answer: e.target.value } : item));
                          updateField(section.id, "items", next);
                        }}
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => updateField(section.id, "items", [...faqItems, { id: String(Date.now()), question: "New Question?", answer: "Answer here." }])}
                    style={{ justifySelf: "start", padding: "7px 12px", background: "#24211e", color: "#fff", border: "1px solid #444" }}
                  >
                    + Add FAQ Question
                  </button>
                </div>
              )}

              {section.component_type === "RichText" && (
                <div style={{ display: "grid", gap: 12 }}>
                  <label>Heading<input value={String(d.heading ?? "")} onChange={(e) => updateField(section.id, "heading", e.target.value)} /></label>
                  <label>Content<textarea rows={5} value={String(d.content ?? "")} onChange={(e) => updateField(section.id, "content", e.target.value)} /></label>
                </div>
              )}

              {section.component_type === "CallToAction" && (
                <div style={{ display: "grid", gap: 12 }}>
                  <label>Title<input value={String(d.title ?? "")} onChange={(e) => updateField(section.id, "title", e.target.value)} /></label>
                  <label>Subtitle<input value={String(d.subtitle ?? "")} onChange={(e) => updateField(section.id, "subtitle", e.target.value)} /></label>
                  <div className="admin-field-grid">
                    <label>Button Label<input value={String(d.button_label ?? "")} onChange={(e) => updateField(section.id, "button_label", e.target.value)} /></label>
                    <label>Button URL<input value={String(d.button_url ?? "")} onChange={(e) => updateField(section.id, "button_url", e.target.value)} /></label>
                  </div>
                </div>
              )}

              <button type="button" onClick={() => saveSection(section)} className="btn btn-dark" style={{ marginTop: 14 }}>
                Save {section.component_type} Section
              </button>
            </article>
          );
        })}
      </div>

      <form className="card" style={{ padding: 24 }} onSubmit={saveSeo}>
        <div className="eyebrow">ON-PAGE SEO &amp; SCHEMA</div>
        <h2>Search &amp; AI Metadata for /{page.slug}/</h2>
        <div style={{ display: "grid", gap: 12, marginTop: 14 }}>
          <div className="admin-field-grid">
            <label>Meta Title<input value={seo.meta_title} onChange={(e) => setSeo({ ...seo, meta_title: e.target.value })} placeholder={`${page.title} | Cook Out Menu`} /></label>
            <label>Focus Keywords<input value={seo.focus_keywords} onChange={(e) => setSeo({ ...seo, focus_keywords: e.target.value })} placeholder="cook out secret menu, combos" /></label>
          </div>
          <label>Meta Description<textarea rows={2} value={seo.meta_description} onChange={(e) => setSeo({ ...seo, meta_description: e.target.value })} /></label>
          <div className="admin-field-grid">
            <label>
              Robots Directives
              <select value={seo.robots_directives} onChange={(e) => setSeo({ ...seo, robots_directives: e.target.value })}>
                <option value="index,follow">index, follow (Public Search)</option>
                <option value="noindex,follow">noindex, follow</option>
                <option value="noindex,nofollow">noindex, nofollow (Private)</option>
              </select>
            </label>
            <label>
              Schema Type
              <select value={seo.schema_type} onChange={(e) => setSeo({ ...seo, schema_type: e.target.value })}>
                <option value="WebPage">WebPage</option>
                <option value="Article">Article</option>
                <option value="FAQPage">FAQPage</option>
                <option value="Menu">Menu</option>
              </select>
            </label>
          </div>
          <label>Canonical URL Override (Optional)<input value={seo.canonical_url} onChange={(e) => setSeo({ ...seo, canonical_url: e.target.value })} placeholder={`/${page.slug}/`} /></label>
          <button type="submit" className="btn btn-dark" style={{ justifySelf: "start", marginTop: 8 }}>
            Save Page SEO &amp; Schema
          </button>
        </div>
      </form>
    </div>
  );
}