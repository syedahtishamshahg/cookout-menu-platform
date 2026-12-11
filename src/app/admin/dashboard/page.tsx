import { redirect } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import { getAdminFromRequest } from "@/lib/admin-auth";
import { getDatabase } from "@/lib/db";
import {
  IconArticles,
  IconExternal,
  IconGrowth,
  IconLocations,
  IconMonetization,
  IconPages,
  IconPrices,
  IconProducts,
  IconReviews,
  IconSeo,
  IconTheme,
} from "@/components/admin-icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cook Out Studio · Overview" };

export default async function Dashboard() {
  const cookieStore = await cookies();
  const request = new Request("https://cookout.local/admin", {
    headers: { Cookie: cookieStore.toString() },
  });
  const admin = await getAdminFromRequest(request);
  if (!admin) redirect("/admin/login");

  let stats = { products: 0, categories: 0, nutrition: 0, locations: 0 };
  try {
    const db = getDatabase();
    const count = async (query: string) => {
      const result = await db.prepare(query).all();
      const rows = Array.isArray(result)
        ? result
        : (result as { results?: Array<{ n?: number | string }> } | null)?.results ?? [];
      return Number(rows[0]?.n ?? 0);
    };
    const [products, categories, nutrition, locations] = await Promise.all([
      count("SELECT COUNT(*) AS n FROM menu_items"),
      count("SELECT COUNT(*) AS n FROM menu_categories"),
      count("SELECT COUNT(*) AS n FROM nutrition"),
      count("SELECT COUNT(*) AS n FROM locations"),
    ]);
    stats = { products, categories, nutrition, locations };
  } catch {
    /* Keep workspace usable if stats query fails. */
  }

  const modules = [
    {
      title: "Menu & Products",
      desc: "Manage product descriptions, status, verified image URLs, and catalog entries.",
      href: "/admin/products",
      tag: "Catalog",
      icon: IconProducts,
    },
    {
      title: "Dynamic Page Builder",
      desc: "Create custom landing pages, reorder modular sections, and configure page SEO.",
      href: "/admin/pages",
      tag: "CMS",
      icon: IconPages,
    },
    {
      title: "Growth & AI Suite",
      desc: "Live D1 audits across SEO, AEO, GEO, AIO, SXO, Digital Ads pixels, and IndexNow.",
      href: "/admin/growth",
      tag: "Intelligence",
      icon: IconGrowth,
    },
    {
      title: "Editorial Articles",
      desc: "Draft, edit, and publish food guides, comparisons, and sponsored posts.",
      href: "/admin/articles",
      tag: "Blog",
      icon: IconArticles,
    },
    {
      title: "Prices & Sources",
      desc: "Record store-level verified prices with capture dates and source citations.",
      href: "/admin/prices",
      tag: "Data",
      icon: IconPrices,
    },
    {
      title: "Locations & Hours",
      desc: "Manage active Cook Out restaurant locations, addresses, and operating hours.",
      href: "/admin/locations",
      tag: "Local",
      icon: IconLocations,
    },
    {
      title: "Verification Queue",
      desc: "Inspect incoming public corrections, advertising inquiries, and price updates.",
      href: "/admin/reviews",
      tag: "Moderation",
      icon: IconReviews,
    },
    {
      title: "SEO & Search Verification",
      desc: "Configure Search Console / Bing verification codes, meta templates, and AI bots.",
      href: "/admin/seo",
      tag: "Search",
      icon: IconSeo,
    },
    {
      title: "Monetization & Ads",
      desc: "Control AdSense publisher script, display ad placements, and affiliate links.",
      href: "/admin/monetization",
      tag: "Revenue",
      icon: IconMonetization,
    },
    {
      title: "Theme & Branding",
      desc: "Customize brand logo, color palette, typography, hero video, and navigation.",
      href: "/admin/theme",
      tag: "Design",
      icon: IconTheme,
    },
  ];

  return (
    <div className="adm-overview">
      <div className="adm-page-header">
        <div>
          <span className="adm-kicker">Workspace Overview</span>
          <h1>Control <em>Center.</em></h1>
          <p className="adm-subtitle">
            Signed in as <code>{admin.email}</code>. Manage catalog data, custom pages, search visibility, and revenue controls.
          </p>
        </div>
        <div className="adm-header-actions">
          <Link href="/admin/pages" className="adm-btn adm-btn-secondary">
            New Page
          </Link>
          <Link href="/admin/growth" className="adm-btn adm-btn-primary">
            Run Growth Audit
          </Link>
        </div>
      </div>

      <section className="adm-kpi-grid" aria-label="Database Metrics">
        <article className="adm-kpi-card">
          <span className="adm-kpi-label">Menu Products</span>
          <strong className="adm-kpi-value">{stats.products.toString().padStart(2, "0")}</strong>
          <span className="adm-kpi-meta">D1 database records</span>
        </article>
        <article className="adm-kpi-card">
          <span className="adm-kpi-label">Categories</span>
          <strong className="adm-kpi-value">{stats.categories.toString().padStart(2, "0")}</strong>
          <span className="adm-kpi-meta">Active taxonomy</span>
        </article>
        <article className="adm-kpi-card">
          <span className="adm-kpi-label">Nutrition Rows</span>
          <strong className="adm-kpi-value">{stats.nutrition.toString().padStart(2, "0")}</strong>
          <span className="adm-kpi-meta">Source-linked macros</span>
        </article>
        <article className="adm-kpi-card">
          <span className="adm-kpi-label">Locations</span>
          <strong className="adm-kpi-value">{stats.locations.toString().padStart(2, "0")}</strong>
          <span className="adm-kpi-meta">Verified store records</span>
        </article>
      </section>

      <div className="adm-section-title-row">
        <div>
          <h2>Workspaces</h2>
          <p>All operational modules connected to Cloudflare D1 and Workers AI.</p>
        </div>
        <span className="adm-count-pill">10 Modules Ready</span>
      </div>

      <section className="adm-module-grid" aria-label="Control Modules">
        {modules.map((m) => {
          const Icon = m.icon;
          return (
            <Link key={m.href} href={m.href} className="adm-module-card">
              <div className="adm-module-top">
                <span className="adm-module-icon">
                  <Icon />
                </span>
                <span className="adm-module-tag">{m.tag}</span>
              </div>
              <h3>{m.title}</h3>
              <p>{m.desc}</p>
              <div className="adm-module-foot">
                <span>Open workspace</span>
                <IconExternal />
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}

