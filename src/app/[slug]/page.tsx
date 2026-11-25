import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDatabase } from "@/lib/db";
import { breadcrumbJsonLd } from "@/lib/structured-data";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const db = getDatabase();
    const result = (await db
      .prepare("SELECT title FROM cms_pages WHERE slug = ? LIMIT 1")
      .bind(slug)
      .all()) as { results?: Array<{ title: string }> };

    const page = result.results?.[0];
    if (!page) return { title: "Page Not Found | Cook Out Menu" };

    return {
      title: `${page.title} | Cook Out Menu Platform`,
      description: `Explore ${page.title} - independent Cook Out menu intelligence, pricing, and ordering details.`,
      alternates: { canonical: `/${slug}/` },
    };
  } catch {
    return { title: "Cook Out Menu" };
  }
}

export default async function DynamicCmsPage({ params }: Props) {
  const { slug } = await params;

  // 1. Fetch Page from D1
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
      .prepare("SELECT * FROM cms_pages WHERE slug = ? LIMIT 1")
      .bind(slug)
      .all()) as { results?: Array<{ id: string; title: string; slug: string; status: string; layout_type: string }> };

    page = pageResult.results?.[0] || null;

    if (page) {
      const sectionsResult = (await db
        .prepare(`
          SELECT s.id, s.component_type, s.order_index, d.data_json
          FROM cms_page_sections s
          LEFT JOIN cms_component_data d ON d.section_id = s.id
          WHERE s.page_id = ? AND s.is_visible = 1
          ORDER BY s.order_index ASC
        `)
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

  return (
    <main className="container section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />

      <nav aria-label="Breadcrumb" className="muted">
        <Link href="/">Home</Link> / <span>{page.title}</span>
      </nav>

      {/* RENDER MODULAR CMS SECTIONS */}
      {sections.length > 0 ? (
        sections.map((section) => {
          let data: Record<string, any> = {};
          try {
            data = section.data_json ? JSON.parse(section.data_json) : {};
          } catch {
            // fallback
          }

          if (section.component_type === "Hero") {
            return (
              <section key={section.id} className="card" style={{ marginTop: 24, padding: "40px 32px", background: "linear-gradient(135deg, #1c1917, #26221f)", color: "#fff", border: "1px solid #444" }}>
                {data.kicker && <div className="eyebrow" style={{ color: "var(--red)" }}>{data.kicker}</div>}
                <h1 style={{ fontSize: "clamp(32px, 5vw, 54px)", margin: "14px 0" }}>{data.headline || page.title}</h1>
                <p className="muted" style={{ fontSize: 18, maxWidth: 680, color: "#d1c7bc" }}>
                  {data.subheadline || "Explore details, options, and verified facts."}
                </p>
                <div style={{ marginTop: 24, display: "flex", gap: 12 }}>
                  <Link href="/menu/" className="btn btn-dark" style={{ background: "var(--red)", color: "#fff" }}>
                    Explore Full Menu →
                  </Link>
                  <Link href="/tools/tray-builder/" className="btn" style={{ background: "#333", color: "#fff", border: "1px solid #555" }}>
                    Tray Calculator
                  </Link>
                </div>
              </section>
            );
          }

          return (
            <section key={section.id} className="card" style={{ marginTop: 24, padding: 28 }}>
              <h2>{section.component_type} Section</h2>
              <p className="muted">Configure this block from your admin control panel.</p>
            </section>
          );
        })
      ) : (
        <div className="card" style={{ marginTop: 28, padding: 36 }}>
          <h1>{page.title}</h1>
          <p className="muted" style={{ marginTop: 12 }}>
            This custom page was created via Cook Out Studio. You can add modular sections, FAQs, and custom content from the admin dashboard.
          </p>
        </div>
      )}

      <p style={{ marginTop: 36 }}>
        <Link href="/">← Back to Homepage</Link> · <Link href="/admin/pages">Edit in Pages Studio</Link>
      </p>
    </main>
  );
}