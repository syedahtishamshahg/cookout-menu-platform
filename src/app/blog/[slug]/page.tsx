import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDatabase } from "@/lib/db";
import { fetchSiteSettings } from "@/lib/cms-db";
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/structured-data";

export const dynamic = "force-dynamic";

type ArticleRow = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  status: string;
  seo_title: string | null;
  seo_description: string | null;
  canonical_url: string | null;
  robots: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image: string | null;
  author_name: string | null;
  created_at: string;
  updated_at: string;
};

type Props = {
  params: Promise<{ slug: string }>;
};

async function findArticle(slug: string): Promise<ArticleRow | null> {
  try {
    const db = getDatabase();
    const res = (await db
      .prepare("SELECT * FROM cms_articles WHERE slug = ? AND status = 'published' LIMIT 1")
      .bind(slug)
      .all()) as { results?: ArticleRow[] };
    return res.results?.[0] ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await findArticle(slug);
  if (!article) return { title: "Article Not Found" };

  const noindex = article.robots?.includes("noindex") ?? false;
  const nofollow = article.robots?.includes("nofollow") ?? false;

  return {
    title: article.seo_title || article.title,
    description: article.seo_description || article.excerpt || `Read ${article.title} on ${SITE_NAME}.`,
    robots: { index: !noindex, follow: !nofollow },
    alternates: { canonical: article.canonical_url || `/blog/${article.slug}/` },
    openGraph: {
      type: "article",
      title: article.og_title || article.seo_title || article.title,
      description: article.og_description || article.seo_description || article.excerpt || undefined,
      images: article.og_image ? [{ url: article.og_image }] : undefined,
      publishedTime: article.created_at,
      modifiedTime: article.updated_at,
    },
  };
}

export default async function BlogArticlePage({ params }: Props) {
  const { slug } = await params;
  const [article, settings] = await Promise.all([findArticle(slug), fetchSiteSettings()]);
  if (!article) notFound();

  const breadcrumbs = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Blog & Guides", path: "/blog/" },
    { name: article.title, path: `/blog/${article.slug}/` },
  ]);

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt || article.seo_description || article.title,
    datePublished: article.created_at,
    dateModified: article.updated_at,
    mainEntityOfPage: absoluteUrl(`/blog/${article.slug}/`),
    author: article.author_name ? { "@type": "Person", name: article.author_name } : { "@type": "Organization", name: SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  };

  const paragraphs = article.content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <main className="container section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />

      <nav aria-label="Breadcrumb" className="muted">
        <Link href="/">Home</Link> / <Link href="/blog/">Blog</Link> / <span>{article.title}</span>
      </nav>

      <article style={{ maxWidth: 800, marginTop: 24 }}>
        <div className="eyebrow">GUIDE · UPDATED {article.updated_at.slice(0, 10)}</div>
        <h1 style={{ fontSize: "clamp(32px, 4.5vw, 50px)", lineHeight: 1.08, margin: "12px 0 14px" }}>{article.title}</h1>
        {article.author_name && (
          <p className="muted" style={{ fontSize: 13 }}>By <strong>{article.author_name}</strong></p>
        )}
        {article.excerpt && (
          <p style={{ fontSize: 18, lineHeight: 1.6, marginTop: 14, padding: 18, borderLeft: "4px solid var(--red)", background: "var(--card)", borderRadius: 10 }}>
            {article.excerpt}
          </p>
        )}

        {settings.ads_enabled === "true" && settings.in_menu_ad_code && (
          <div style={{ margin: "24px 0", textAlign: "center" }} dangerouslySetInnerHTML={{ __html: settings.in_menu_ad_code }} />
        )}

        <div className="card" style={{ marginTop: 24, padding: 28, lineHeight: 1.8, fontSize: 16 }}>
          {paragraphs.map((para, idx) => (
            <p key={idx} style={{ marginTop: idx === 0 ? 0 : 16, whiteSpace: "pre-line" }}>{para}</p>
          ))}
        </div>
      </article>

      <div className="card" style={{ maxWidth: 800, marginTop: 28 }}>
        <strong>Explore Related Cook Out Resources</strong>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 12 }}>
          <Link href="/menu/" className="btn btn-dark">Browse Full Menu</Link>
          <Link href="/tools/tray-builder/" className="btn btn-outline">Tray Calculator</Link>
          <Link href="/nutrition/" className="btn btn-outline">Nutrition Table</Link>
        </div>
      </div>

      <p style={{ marginTop: 28 }}>
        <Link href="/blog/">← Back to all articles</Link>
      </p>
    </main>
  );
}