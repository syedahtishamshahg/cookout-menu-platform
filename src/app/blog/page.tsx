import Link from "next/link";
import type { Metadata } from "next";
import { getDatabase } from "@/lib/db";
import { breadcrumbJsonLd } from "@/lib/structured-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cook Out Guides, Comparisons & Food Blog",
  description: "Explore in-depth guides on Cook Out tray combinations, burger styles, milkshake flavors, nutrition breakdowns, and regional updates.",
  alternates: { canonical: "/blog/" },
};

type ArticleSummary = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  author_name: string | null;
  created_at: string;
  updated_at: string;
};

export default async function BlogIndexPage() {
  let articles: ArticleSummary[] = [];

  try {
    const db = getDatabase();
    const res = (await db
      .prepare(
        "SELECT id, title, slug, excerpt, author_name, created_at, updated_at FROM cms_articles WHERE status = 'published' ORDER BY updated_at DESC"
      )
      .all()) as { results?: ArticleSummary[] };
    articles = res.results ?? [];
  } catch {
    articles = [];
  }

  const breadcrumbs = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Blog & Guides", path: "/blog/" },
  ]);

  return (
    <main className="container section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />

      <nav aria-label="Breadcrumb" className="muted">
        <Link href="/">Home</Link> / <span>Blog &amp; Guides</span>
      </nav>

      <div className="eyebrow" style={{ marginTop: 16 }}>EDITORIAL &amp; GUIDES</div>
      <h1>Cook Out Guides &amp; Food Intelligence</h1>
      <p className="muted" style={{ maxWidth: 740 }}>
        Practical ordering strategies, tray value breakdowns, nutrition comparisons, and independent food culture stories.
      </p>

      {articles.length > 0 ? (
        <div className="menu-card-grid" style={{ marginTop: 32 }}>
          {articles.map((article) => (
            <Link className="card" href={`/blog/${article.slug}/`} key={article.id} style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 14 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: "var(--red)", letterSpacing: ".08em", textTransform: "uppercase" }}>
                  GUIDE · {article.updated_at.slice(0, 10)}
                </div>
                <h2 style={{ fontSize: 22, marginTop: 8 }}>{article.title}</h2>
                <p className="muted" style={{ marginTop: 8, fontSize: 14 }}>
                  {article.excerpt || "Read the full guide, nutrition insights, and ordering tips."}
                </p>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, fontWeight: 700, color: "var(--red)" }}>
                <span>{article.author_name ? `By ${article.author_name}` : "Editorial Team"}</span>
                <span>Read Guide →</span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card" style={{ marginTop: 32, padding: 32 }}>
          <h2>Featured Starter Guides</h2>
          <p className="muted" style={{ marginTop: 8 }}>
            New editorial guides and partner posts published from Content Studio appear here automatically. Explore our core guides below:
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 18 }}>
            <Link href="/guides/how-to-order/" className="btn btn-dark">How to Order a Tray →</Link>
            <Link href="/shakes/" className="btn btn-outline">40+ Milkshakes Guide</Link>
            <Link href="/menu/prices/" className="btn btn-outline">Price Intelligence</Link>
          </div>
        </div>
      )}

      <p style={{ marginTop: 32 }}>
        <Link href="/menu/">← Explore Full Menu</Link> · <Link href="/tools/tray-builder/">Open Tray Calculator</Link>
      </p>
    </main>
  );
}
