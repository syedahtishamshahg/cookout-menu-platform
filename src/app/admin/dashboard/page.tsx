import { redirect } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import { getAdminFromRequest } from "@/lib/admin-auth";
import { getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cook Out Studio · Admin" };

export default async function Dashboard() {
  const cookieStore = await cookies();
  const request = new Request("https://cookout.local/admin", { headers: { Cookie: cookieStore.toString() } });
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
  } catch { /* Keep the admin shell usable if a stats query fails. */ }

  const modules = [
    { number: "01", title: "Menu & Products", desc: "Products, categories, images, nutrition and price fields.", href: "/admin/products", icon: "◈", state: "Available", tone: "ember" },
    { number: "02", title: "Dynamic Pages", desc: "Create and organize custom dynamic pages and layouts.", href: "/admin/pages", icon: "▤", state: "Available", tone: "ember" },
    { number: "03", title: "Editorial Studio", desc: "Write, structure and publish search-focused articles.", href: "/admin/articles", icon: "✳", state: "Available", tone: "gold" },
    { number: "04", title: "Growth & AI Suite", desc: "Live D1 audits for SEO, AEO, GEO, AIO, SXO, Digital Ads & IndexNow.", href: "/admin/growth", icon: "⚡", state: "Available", tone: "violet" },
    { number: "05", title: "Monetization & Ads", desc: "AdSense publisher settings, ad placements and affiliate links.", href: "/admin/monetization", icon: "✦", state: "Available", tone: "blue" },
    { number: "06", title: "Design & Theme", desc: "Site identity, hero video, logo, layout presets and motion.", href: "/admin/theme", icon: "◌", state: "Available", tone: "pink" },
    { number: "07", title: "Prices & Sources", desc: "Record verified prices per location and manage price sources.", href: "/admin/prices", icon: "$", state: "Available", tone: "gold" },
    { number: "08", title: "Locations & Hours", desc: "Manage restaurant locations, addresses and opening hours.", href: "/admin/locations", icon: "⌖", state: "Available", tone: "gold" },
    { number: "09", title: "Review Queue", desc: "Review public submissions before publishing changes.", href: "/admin/reviews", icon: "✓", state: "Available", tone: "green" },
  ];

  return (
    <main className="studio-shell">
      <aside className="studio-sidebar">
        <Link className="studio-brand" href="/admin/dashboard"><span className="studio-brand-mark">CO</span><span>COOK OUT <small>STUDIO / ADMIN</small></span></Link>
        <div className="studio-side-label">WORKSPACE</div>
        <Link className="studio-side-link active" href="/admin/dashboard"><span>⌂</span> Overview</Link>
        <Link className="studio-side-link" href="/admin/products"><span>◈</span> Menu &amp; Products</Link>
        <Link className="studio-side-link" href="/admin/pages"><span>▤</span> Dynamic Pages</Link>
        <Link className="studio-side-link" href="/admin/articles"><span>✳</span> Content Studio</Link>
        <Link className="studio-side-link" href="/admin/locations"><span>⌖</span> Locations</Link>
        <Link className="studio-side-link" href="/admin/prices"><span>$</span> Prices</Link>
        <Link className="studio-side-link" href="/admin/reviews"><span>✓</span> Review Queue</Link>
        <div className="studio-side-label">GROWTH SYSTEMS</div>
        <Link className="studio-side-link" href="/admin/growth"><span>⚡</span> Growth &amp; AI Suite</Link>
        <Link className="studio-side-link" href="/admin/seo"><span>⌁</span> SEO &amp; Verification</Link>
        <Link className="studio-side-link" href="/admin/monetization"><span>✦</span> Monetization</Link>
        <Link className="studio-side-link" href="/admin/theme"><span>◌</span> Design &amp; Theme</Link>
        <div className="studio-sidebar-bottom">
          <span className="studio-avatar">{admin.email.slice(0, 1).toUpperCase()}</span>
          <div><strong>Owner account</strong><small>{admin.email}</small></div>
          <form action="/api/admin/auth" method="post"><input type="hidden" name="action" value="logout" /><button aria-label="Log out" title="Log out">↗</button></form>
        </div>
      </aside>
      <section className="studio-main">
        <header className="studio-topbar">
          <div><span className="studio-breadcrumb">WORKSPACE</span><span className="studio-slash">/</span><strong>Overview</strong></div>
          <div className="studio-top-actions"><span className="studio-live"><i /> PRE-LAUNCH</span><Link href="/" target="_blank" rel="noreferrer">View live site ↗</Link></div>
        </header>
        <div className="studio-content">
          <div className="studio-welcome">
            <div>
              <div className="studio-overline"><span /> CONTROL CENTER / 01</div>
              <h1>Make the whole site<br /><em>work harder.</em></h1>
              <p>One workspace for the Cook Out Index experience — content, menu data, CMS pages and search visibility systems.</p>
            </div>
            <div className="studio-orb" aria-hidden="true"><div className="studio-orb-core">CO<span>✦</span></div><i /><b /><small>CONTENT · SEARCH · EXPERIENCE</small></div>
          </div>
          <div className="studio-stat-grid">
            <article className="studio-stat"><span>MENU PRODUCTS</span><strong>{stats.products.toString().padStart(2, "0")}</strong><small><i /> Database records</small><b>◈</b></article>
            <article className="studio-stat"><span>CATEGORIES</span><strong>{stats.categories.toString().padStart(2, "0")}</strong><small>Menu structure</small><b>▦</b></article>
            <article className="studio-stat"><span>NUTRITION RECORDS</span><strong>{stats.nutrition.toString().padStart(2, "0")}</strong><small>Source-aware data</small><b>⌁</b></article>
            <article className="studio-stat"><span>LOCATIONS</span><strong>{stats.locations.toString().padStart(2, "0")}</strong><small>Location database</small><b>⌖</b></article>
          </div>
          <div className="studio-section-head">
            <div>
              <span className="studio-overline">YOUR TOOLKIT</span>
              <h2>Control modules<span>.</span></h2>
              <p>Every workspace below is live and connected to your platform.</p>
            </div>
            <span className="studio-count">09 MODULES / ALL AVAILABLE</span>
          </div>
          <div className="studio-module-grid">
            {modules.map((m) => (
              <article className={`studio-module ${m.tone}`} key={m.number}>
                <div className="studio-module-top"><span className="studio-module-icon">{m.icon}</span><span className="studio-state ready">{m.state}</span></div>
                <span className="studio-module-number">{m.number} / MODULE</span>
                <h3>{m.title}</h3>
                <p>{m.desc}</p>
                <Link href={m.href}>Open workspace <b>↗</b></Link>
              </article>
            ))}
          </div>
          <footer className="studio-footer"><span>COOK OUT INDEX / STUDIO</span><span>Independent · Source-aware · Owner-controlled</span></footer>
        </div>
      </section>
    </main>
  );
}
