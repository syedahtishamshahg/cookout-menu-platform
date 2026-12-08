"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const workspaceLinks = [
  { href: "/admin/dashboard", label: "Overview", icon: "⌂", exact: true },
  { href: "/admin/products", label: "Menu & Products", icon: "◈" },
  { href: "/admin/pages", label: "Dynamic Pages", icon: "▤" },
  { href: "/admin/articles", label: "Content Studio", icon: "✳" },
  { href: "/admin/locations", label: "Locations", icon: "⌖" },
  { href: "/admin/prices", label: "Prices", icon: "$" },
  { href: "/admin/reviews", label: "Review Queue", icon: "✓" },
];

const growthLinks = [
  { href: "/admin/growth", label: "Growth & AI Suite", icon: "⚡" },
  { href: "/admin/seo", label: "SEO & Verification", icon: "⌁" },
  { href: "/admin/monetization", label: "Monetization", icon: "✦" },
  { href: "/admin/theme", label: "Design & Theme", icon: "◌" },
];

const titles: Record<string, string> = {
  "/admin/products": "Menu & Products",
  "/admin/pages": "Dynamic Pages",
  "/admin/articles": "Content Studio",
  "/admin/locations": "Locations & Hours",
  "/admin/prices": "Prices & Sources",
  "/admin/reviews": "Review Queue",
  "/admin/growth": "Growth & Marketing Suite",
  "/admin/seo": "SEO & Verification",
  "/admin/monetization": "Monetization & Ads",
  "/admin/theme": "Theme & Hero Studio",
};

export default function AdminStudioShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";

  if (pathname.startsWith("/admin/login") || pathname === "/admin/dashboard" || pathname === "/admin") {
    return <>{children}</>;
  }

  const pageTitle =
    Object.entries(titles).find(([key]) => pathname.startsWith(key))?.[1] || "Workspace";

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <div className="studio-shell">
      <aside className="studio-sidebar">
        <Link className="studio-brand" href="/admin/dashboard">
          <span className="studio-brand-mark">CO</span>
          <span>
            COOK OUT <small>STUDIO / ADMIN</small>
          </span>
        </Link>

        <div className="studio-side-label">WORKSPACE</div>
        {workspaceLinks.map((item) => (
          <Link
            key={item.href}
            className={`studio-side-link ${isActive(item.href, item.exact) ? "active" : ""}`}
            href={item.href}
          >
            <span>{item.icon}</span> {item.label}
          </Link>
        ))}

        <div className="studio-side-label">GROWTH SYSTEMS</div>
        {growthLinks.map((item) => (
          <Link
            key={item.href}
            className={`studio-side-link ${isActive(item.href) ? "active" : ""}`}
            href={item.href}
          >
            <span>{item.icon}</span> {item.label}
          </Link>
        ))}

        <div className="studio-sidebar-bottom">
          <span className="studio-avatar">O</span>
          <div>
            <strong>Owner Studio</strong>
            <small>Enterprise CMS</small>
          </div>
          <form action="/api/admin/auth" method="post">
            <input type="hidden" name="action" value="logout" />
            <button aria-label="Log out" title="Log out">↗</button>
          </form>
        </div>
      </aside>

      <section className="studio-main">
        <header className="studio-topbar">
          <div>
            <Link href="/admin/dashboard" className="studio-breadcrumb">WORKSPACE</Link>
            <span className="studio-slash">/</span>
            <strong>{pageTitle}</strong>
          </div>
          <div className="studio-top-actions">
            <span className="studio-live"><i /> CMS STUDIO</span>
            <Link href="/" target="_blank" rel="noreferrer">View live site ↗</Link>
          </div>
        </header>
        <div className="studio-content studio-subpage">{children}</div>
      </section>
    </div>
  );
}

