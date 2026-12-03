import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDatabase } from "@/lib/db";
import { listItemsByCategory, listMenuItems, type MenuRow } from "@/lib/repository";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/structured-data";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

type FaqItem = { id?: string; question: string; answer: string };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const db = getDatabase();
    const pageRes = (await db
      .prepare("SELECT id, title FROM cms_pages WHERE slug = ? LIMIT 1")
      .bind(slug)
      .all()) as { results?: Array<{ id: string; title: string }> };

    const page = pageRes.results?.[0];
    if (!page) return { title: "Page Not Found" };

    const seoRes = (await db
      .prepare("SELECT meta_title, meta_description, canonical_url, robots_directives FROM cms_seo_metadata WHERE entity_type = 'page' AND entity_id = ? LIMIT 1")
      .bind(page.id)
      .all()) as {
      results?: Array<{
        meta_title: string | null;
        meta_description: string | null;
        canonical_url: string | null;
        robots_directives: string | null;
      }>;
    };

    const seo = seoRes.results?.[0];
    const noindex = seo?.robots_directives?.includes("noindex") ?? false;
    const nofollow = seo?.robots_directives?.includes("nofollow") ?? false;

    return {
      title: seo?.meta_title || page.title,
      description: seo?.meta_description || `Explore ${page.title} — independent Cook Out menu intelligence and tools.`,
      robots: { index: !noindex, follow: !nofollow },
      alternates: { canonical: seo?.canonical_url || `/${slug}/` },
    };
  } catch {
    return { title: "Cook Out Menu" };
  }
}

export default async function DynamicCmsPage({ params }: Props) {
  const { slug } = await params;

  let page: { id: string; title: string; slug: string; status: string; layout_type: string } | null = null;
  let sections: Array<{
    id: string;
    component_type: string;
    order_index: number;
    data_json: string | null;
  }> = [];

  try {
    const db = getDatabase();
    const pageResult = (await db
      .prepare("SELECT id, title, slug, status, layout_type FROM cms_pages WHERE slug = ? LIMIT 1")
      .bind(slug)
      .all()) as {
      results?: Array<{ id: string; title: string; slug: string; status: string; layout_type: string }>;
    };

    page = pageResult.results?.[0] || null;

    if (page) {
      const sectionsResult = (await db
        .prepare(
          `SELECT s.id, s.component_type, s.order_index, d.data_json
           FROM cms_page_sections s
           LEFT JOIN cms_component_data d ON d.section_id = s.id
           WHERE s.page_id = ? AND s.is_visible = 1
           ORDER BY s.order_index ASC`
        )
        .bind(page.id)
        .all()) as {
        results?: Array<{
          id: string;
          component_type: string;
          order_index: number;
          data_json: string | null;
        }>;
      };
      sections = sectionsResult.results || [];
    }
  } catch (error) {
    console.error("[dynamic-page] Error loading page:", error);
  }

  if (!page) notFound();

  const breadcrumbs = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: page.title, path: `/${page.slug}/` },
  ]);

  const menuSections = sections.filter((s) => s.component_type === "MenuGrid");
  const menuCache: Record<string, MenuRow[]> = {};
  for (const ms of menuSections) {
    let parsed: Record<string, unknown> = {};
    try {
      parsed = ms.data_json ? (JSON.parse(ms.data_json) as Record<string, unknown>) : {};
    } catch {
      parsed = {};
    }
    const catFilter = String(parsed.category_filter ?? "all");
    if (!menuCache[catFilter]) {
      menuCache[catFilter] =
        catFilter === "all"
          ? (await listMenuItems()).slice(0, 12)
          : (await listItemsByCategory(undefined, catFilter)).slice(0, 12);
    }
  }

  return (
    <main className="container section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />

      <nav aria-label="Breadcrumb" className="muted">
        <Link href="/">Home</Link> / <span>{page.title}</span>
      </nav>

      {sections.length > 0 ? (
        sections.map((section) => {
          let data: Record<string, unknown> = {};
          try {
            data = section.data_json ? (JSON.parse(section.data_json) as Record<string, unknown>) : {};
          } catch {
            data = {};
          }

          if (section.component_type === "Hero") {
            return (
              <section key={section.id} className="card" style={{ marginTop: 24, padding: "40px 32px", background: "linear-gradient(135deg, #1c1917, #26221f)", color: "#fff", border: "1px solid #444" }}>
                {Boolean(data.kicker) && <div className="eyebrow" style={{ color: "var(--red)" }}>{String(data.kicker)}</div>}
                <h1 style={{ fontSize: "clamp(32px, 5vw, 54px)", margin: "14px 0" }}>{String(data.headline || page.title)}</h1>
                <p className="muted" style={{ fontSize: 18, maxWidth: 680, color: "#d1c7bc" }}>
                  {String(data.subheadline || "Explore details, options, and verified facts.")}
                </p>
                <div style={{ marginTop: 24, display: "flex", gap: 12, flexWrap: "wrap" }}>
                  <Link href={String(data.cta_url || "/menu/")} className="btn btn-dark" style={{ background: "var(--red)", color: "#fff" }}>
                    {String(data.cta_label || "Explore Full Menu")} →
                  </Link>
                  <Link href="/tools/tray-builder/" className="btn" style={{ background: "#333", color: "#fff", border: "1px solid #555" }}>
                    Tray Calculator
                  </Link>
                </div>
              </section>
            );
          }

          if (section.component_type === "MenuGrid") {
            const catFilter = String(data.category_filter ?? "all");
            const items = menuCache[catFilter] || [];
            return (
              <section key={section.id} style={{ marginTop: 32 }}>
                <h2>{String(data.title || "Menu Selection")}</h2>
                {Boolean(data.subtitle) && <p className="muted">{String(data.subtitle)}</p>}
                <div className="menu-card-grid" style={{ marginTop: 20 }}>
                  {items.map((item) => (
                    <Link className="menu-item-card" href={`/menu/${item.slug}`} key={item.slug}>
                      <div className="menu-item-art">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.image_alt || item.name} loading="lazy" />
                        ) : (
                          <div className="menu-photo-unavailable">Photo unavailable</div>
                        )}
                      </div>
                      <div className="menu-item-content">
                        <div className="menu-item-meta"><span>{item.category_name}</span></div>
                        <h3>{item.name}</h3>
                        <p>{item.description || "Explore verified nutrition and source details."}</p>
                        <span className="menu-item-link">View details <b>→</b></span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          }

          if (section.component_type === "AccordionFAQ") {
            const items = Array.isArray(data.items) ? (data.items as FaqItem[]) : [];
            const validFaqs = items.filter((f) => f.question && f.answer);
            return (
              <section key={section.id} className="card" style={{ marginTop: 28, padding: 28 }}>
                {validFaqs.length > 0 && (
                  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(validFaqs)) }} />
                )}
                <h2>{String(data.heading || "Frequently Asked Questions")}</h2>
                {validFaqs.map((faq, i) => (
                  <div key={faq.id || i} style={{ marginTop: 16, borderTop: "1px solid var(--line)", paddingTop: 14 }}>
                    <h3 style={{ fontSize: 18 }}>{faq.question}</h3>
                    <p className="muted" style={{ marginTop: 4 }}>{faq.answer}</p>
                  </div>
                ))}
              </section>
            );
          }

          if (section.component_type === "RichText") {
            return (
              <section key={section.id} className="card" style={{ marginTop: 28, padding: 28 }}>
                {Boolean(data.heading) && <h2>{String(data.heading)}</h2>}
                <p style={{ whiteSpace: "pre-line", lineHeight: 1.75, marginTop: 10 }}>
                  {String(data.content || "")}
                </p>
              </section>
            );
          }

          if (section.component_type === "CallToAction") {
            return (
              <section key={section.id} className="card" style={{ marginTop: 28, padding: 32, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
                <div>
                  <h2>{String(data.title || "Explore Tools")}</h2>
                  {Boolean(data.subtitle) && <p className="muted" style={{ marginTop: 6 }}>{String(data.subtitle)}</p>}
                </div>
                <Link href={String(data.button_url || "/menu/")} className="btn btn-dark">
                  {String(data.button_label || "Open Now")} →
                </Link>
              </section>
            );
          }

          return (
            <section key={section.id} className="card" style={{ marginTop: 24, padding: 24 }}>
              <strong>Independent · Source-Aware · Verified Data</strong>
              <p className="muted" style={{ marginTop: 6 }}>Unofficial Cook Out menu information resource.</p>
            </section>
          );
        })
      ) : (
        <div className="card" style={{ marginTop: 28, padding: 36 }}>
          <h1>{page.title}</h1>
          <p className="muted" style={{ marginTop: 12 }}>
            This custom page was created via Cook Out Studio. Add sections in the page builder to populate it.
          </p>
        </div>
      )}

      <p style={{ marginTop: 36 }}>
        <Link href="/">← Back to Homepage</Link> · <Link href="/admin/pages">Manage Pages</Link>
      </p>
    </main>
  );
}