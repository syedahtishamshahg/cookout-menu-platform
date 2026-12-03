"use client";

import { useEffect, useMemo, useState } from "react";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: string;
  price_text: string | null;
  image_url: string | null;
  image_alt: string | null;
  featured: number;
  category_name: string;
};

type ProductApiResponse = {
  items?: Product[];
  error?: string;
  ok?: boolean;
};

export default function AdminProducts() {
  const [items, setItems] = useState<Product[]>([]);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [imgStatus, setImgStatus] = useState<Record<string, "ok" | "broken">>({});

  useEffect(() => {
    fetch("/api/admin/products")
      .then(async (r) => {
        if (!r.ok) throw new Error("Unauthorized");
        return (await r.json()) as ProductApiResponse;
      })
      .then((d: ProductApiResponse) => setItems(d.items || []))
      .catch((e: Error) => setError(e.message))
      .finally(() => setBusy(false));
  }, []);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(items.map((x) => x.category_name)))],
    [items]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((p) => {
      const catOk = category === "All" || p.category_name === category;
      const qOk = !q || `${p.name} ${p.slug} ${p.category_name}`.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [items, query, category]);

  function change(id: string, key: string, value: string | boolean) {
    if (key === "image_url") {
      setImgStatus((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, [key]: value } : x)));
  }

  async function save(p: Product) {
    setSaving(p.id);
    setSavedId(null);
    setError("");
    try {
      const r = await fetch("/api/admin/products", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(p),
      });
      const data = (await r.json()) as { error?: string };
      if (!r.ok) throw new Error(data.error || "Save failed");
      setSavedId(p.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(null);
    }
  }

  if (busy) return <div className="admin-editor"><h1>Products</h1><p className="muted">Loading catalog…</p></div>;

  return (
    <div className="admin-editor">
      <div className="eyebrow">CONTROL CENTER · PRODUCT &amp; MEDIA ENGINE</div>
      <h1>Product &amp; Image Manager</h1>
      <p className="muted">
        Search items, filter by category, paste verified image URLs, and verify live image health before saving.
      </p>

      <div className="card" style={{ marginTop: 18, padding: 16, display: "grid", gap: 12 }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products by name or slug..."
        />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              style={{
                padding: "7px 12px",
                fontSize: 12,
                background: category === c ? "#ff7946" : "#121110",
                color: "#fff",
                border: "1px solid rgba(255,255,255,.15)",
                cursor: "pointer",
              }}
            >
              {c}
            </button>
          ))}
        </div>
        <small className="muted">Showing {filtered.length} of {items.length} products</small>
      </div>

      {error && <div className="admin-error" style={{ marginTop: 14 }}>{error}</div>}

      <div className="admin-product-list">
        {filtered.map((p) => {
          const status = p.image_url ? imgStatus[p.id] : undefined;
          return (
            <article className="admin-product-row" key={p.id}>
              <div>
                <div className="admin-product-thumb">
                  {p.image_url ? (
                    <img
                      src={p.image_url}
                      alt={p.image_alt || p.name}
                      onLoad={() => setImgStatus((s) => ({ ...s, [p.id]: "ok" }))}
                      onError={() => setImgStatus((s) => ({ ...s, [p.id]: "broken" }))}
                    />
                  ) : (
                    <span>NO VERIFIED IMAGE</span>
                  )}
                </div>
                {p.image_url && (
                  <div style={{ marginTop: 8, fontSize: 11, fontWeight: 700, textAlign: "center", color: status === "broken" ? "#ff8a78" : status === "ok" ? "#8ce0a3" : "#a5a099" }}>
                    {status === "ok" ? "✓ Image Loaded" : status === "broken" ? "✕ Broken / Blocked URL" : "Checking image…"}
                  </div>
                )}
              </div>

              <div className="admin-product-fields">
                <div className="admin-product-title">
                  <strong>{p.name}</strong>
                  <small>{p.category_name} · /menu/{p.slug}</small>
                </div>
                <label>
                  Name
                  <input value={p.name} onChange={(e) => change(p.id, "name", e.target.value)} />
                </label>
                <label>
                  Description
                  <textarea value={p.description || ""} onChange={(e) => change(p.id, "description", e.target.value)} />
                </label>
                <div className="admin-field-grid">
                  <label>
                    Price Note
                    <input value={p.price_text || ""} onChange={(e) => change(p.id, "price_text", e.target.value)} />
                  </label>
                  <label>
                    Status
                    <select value={p.status === "active" ? "active" : "inactive"} onChange={(e) => change(p.id, "status", e.target.value)}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </label>
                </div>
                <label>
                  Verified image URL
                  <input value={p.image_url || ""} onChange={(e) => change(p.id, "image_url", e.target.value)} placeholder="https://…" />
                </label>
                <label>
                  Image alt text
                  <input value={p.image_alt || ""} onChange={(e) => change(p.id, "image_alt", e.target.value)} placeholder={p.name + " photo"} />
                </label>
                <label className="admin-check">
                  <input type="checkbox" checked={!!p.featured} onChange={(e) => change(p.id, "featured", e.target.checked)} /> Featured product
                </label>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <button type="button" onClick={() => save(p)} disabled={saving === p.id} className="btn btn-dark">
                    {saving === p.id ? "Saving…" : "Save product"}
                  </button>
                  {savedId === p.id && <span style={{ color: "#8ce0a3", fontSize: 12, fontWeight: 700 }}>✓ Saved to D1</span>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
