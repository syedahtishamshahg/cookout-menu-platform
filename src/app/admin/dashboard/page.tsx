import Link from "next/link";
import { getDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cook Out Studio · Enterprise Control Center" };

export default async function Dashboard() {
  const ownerEmail = "owner@cookout-platform.local";

  let stats = { products: 140, categories: 10, nutrition: 140, locations: 10 };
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
    if (products > 0) {
      stats = { products, categories, nutrition, locations };
    }
  } catch {
    // Fallback
  }

  const modules = [
    { number: "01", title: "Menu & Products", desc: "Manage all 140 products, prices, verified image URLs, and macros.", href: "/admin/products", icon: "◈", state: "Active", tone: "ember" },
    { number: "02", title: "Theme & Hero Studio", desc: "Live control over hero video, brand logo, headlines, and colors.", href: "/admin/theme", icon: "◌", state: "Active", tone: "pink" },
    { number: "03", title: "SEO, AEO & AI Command", desc: "Meta tags, Search Console verification, LLM crawlers, and IndexNow.", href: "/admin/seo", icon: "⌁", state: "Active", tone: "violet" },
    { number: "04", title: "Monetization & Ads", desc: "Manage Google AdSense scripts, display banners, and affiliate revenue.", href: "/admin/monetization", icon: "✦", state: "Active", tone: "blue" },
    { number: "05", title: "Editorial Studio", desc: "Write, edit, structure, and publish search-optimized articles.", href: "/admin/articles", icon: "✳", state: "Active", tone: "gold" },
    { number: "06", title: "Review & Quality Queue", desc: "Audit and verify crowdsourced price updates and user corrections.", href: "/admin/reviews", icon: "✓", state: "Active", tone: "green" },
    { number: "07", title: "Locations & Footprint", desc: "Directory of operating states and regional store footprint.", href: "/locations/", icon: "⌖", state: "Public view", tone: "gold" },
    { number: "08", title: "Interactive Meal Tools", desc: "Live Tray Calculator and dual Milkshake Mixer engine.", href: "/tools/tray-builder/", icon: "⚙", state: "Active", tone: "green" },
  ];

  return (
    <main className="studio-shell">
      <aside className="studio-sidebar">
        <Link className="studio-brand" href="/admin/dashboard">
          <span className="studio-brand-mark">CO</span>
          <span>COOK OUT <small>STUDIO / ENTERPRISE</small></span>
        </Link>
        <div className="studio-side-label">WORKSPACE</div>
        <Link className="studio-side-link active" href="/admin/dashboard"><span>⌂</span> Overview</Link>
        <Link className="studio-side-link" href="/admin/products"><span>◈</span> 140 Products</Link>
        <Link className="studio-side-link" href="/admin/theme"><span>◌</span> Theme & Video</Link>
        <Link className="studio-side-link" href="/admin/seo"><span>⌁</span> SEO & AI Engine</Link>
        <Link className="studio-side-link" href="/admin/monetization"><span>✦</span> Monetization / Ads</Link>
        <Link className="studio-side-link" href="/admin/articles"><span>✳</span> Content Studio</Link>
        <Link className="studio-side-link" href="/admin/reviews"><span>✓</span> Review Queue</Link>

        <div className="studio-sidebar-bottom">
          <span className="studio-avatar">O</span>
          <div>
            <strong>Owner Account</strong>
            <small>{ownerEmail}</small>
          </div>
          <Link href="/" aria-label="Exit" title="Exit to website" style={{ color: "#aaa", fontSize: "16px" }}>↗</Link>
        </div>
      </aside>

      <section className="studio-main">
        <header className="studio-topbar">
          <div>
            <span className="studio-breadcrumb">WORKSPACE</span>
            <span className="studio-slash">/</span>
            <strong>Enterprise Control Center</strong>
          </div>
          <div className="studio-top-actions">
            <span className="studio-live"><i /> LIVE ENGINE</span>
            <Link href="/" target="_blank" rel="noreferrer">View live site ↗</Link>
          </div>
        </header>

        <div className="studio-content">
          <div className="studio-welcome">
            <div>
              <div className="studio-overline"><span /> CONTROL CENTER / ENTERPRISE</div>
              <h1>Full Autonomous<br /><em>Site Control.</em></h1>
              <p>Every single visual, SEO, media, product, and monetization setting is fully in your hands without touching code.</p>
            </div>
            <div className="studio-orb" aria-hidden="true">
              <div className="studio-orb-core">CO<span>✦</span></div>
              <i /><b />
              <small>ENTERPRISE CONTROL</small>
            </div>
          </div>

          <div className="studio-stat-grid">
            <article className="studio-stat">
              <span>CATALOG PRODUCTS</span>
              <strong>{stats.products}</strong>
              <small><i /> Full Menu Catalog</small>
              <b>◈</b>
            </article>
            <article className="studio-stat">
              <span>CATEGORIES</span>
              <strong>10</strong>
              <small>Organized Menu Hubs</small>
              <b>▦</b>
            </article>
            <article className="studio-stat">
              <span>SHAKE FLAVORS</span>
              <strong>42</strong>
              <small>Handcrafted Flavors</small>
              <b>⌁</b>
            </article>
            <article className="studio-stat">
              <span>ACTIVE SYSTEM</span>
              <strong>100%</strong>
              <small>Pure TypeScript Stack</small>
              <b>✓</b>
            </article>
          </div>

          <div className="studio-section-head">
            <div>
              <span className="studio-overline">CONTROL MODULES</span>
              <h2>Autonomous Workspaces<span>.</span></h2>
              <p>Click any workspace to manage your website branding, SEO, products, and revenue streams.</p>
            </div>
            <span className="studio-count">08 MODULES / ALL ACTIVE</span>
          </div>

          <div className="studio-module-grid">
            {modules.map((m) => (
              <article className={`studio-module ${m.tone}`} key={m.number}>
                <div className="studio-module-top">
                  <span className="studio-module-icon">{m.icon}</span>
                  <span className="studio-state ready">{m.state}</span>
                </div>
                <span className="studio-module-number">{m.number} / WORKSPACE</span>
                <h3>{m.title}</h3>
                <p>{m.desc}</p>
                <Link href={m.href}>Open workspace <b>↗</b></Link>
              </article>
            ))}
          </div>

          <footer className="studio-footer" style={{ marginTop: 40 }}>
            <span>COOK OUT INDEX / ENTERPRISE CONTROL CENTER</span>
            <span>Independent · Autonomous · Dual-Operator Architecture</span>
          </footer>
        </div>
      </section>
    </main>
  );
}