"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  IconArticles,
  IconClose,
  IconExternal,
  IconGrowth,
  IconLocations,
  IconLogout,
  IconMenu,
  IconMonetization,
  IconOverview,
  IconPages,
  IconPrices,
  IconProducts,
  IconReviews,
  IconSeo,
  IconTheme,
} from "@/components/admin-icons";

const navGroups = [
  {
    group: "Overview",
    items: [
      { href: "/admin/dashboard", label: "Dashboard", icon: IconOverview, exact: true },
      { href: "/admin/growth", label: "Growth & AI Suite", icon: IconGrowth },
    ],
  },
  {
    group: "Catalog & Content",
    items: [
      { href: "/admin/products", label: "Menu & Products", icon: IconProducts },
      { href: "/admin/pages", label: "Page Builder", icon: IconPages },
      { href: "/admin/articles", label: "Editorial Articles", icon: IconArticles },
      { href: "/admin/locations", label: "Locations & Hours", icon: IconLocations },
      { href: "/admin/prices", label: "Prices & Sources", icon: IconPrices },
      { href: "/admin/reviews", label: "Review Queue", icon: IconReviews },
    ],
  },
  {
    group: "System & Revenue",
    items: [
      { href: "/admin/seo", label: "SEO & Verification", icon: IconSeo },
      { href: "/admin/monetization", label: "Monetization & Ads", icon: IconMonetization },
      { href: "/admin/theme", label: "Theme & Branding", icon: IconTheme },
    ],
  },
];

const routeTitles: Record<string, string> = {
  "/admin/dashboard": "Overview",
  "/admin/growth": "Growth & Marketing Suite",
  "/admin/products": "Menu & Products",
  "/admin/pages": "Dynamic Page Builder",
  "/admin/articles": "Editorial Articles",
  "/admin/locations": "Locations & Hours",
  "/admin/prices": "Prices & Sources",
  "/admin/reviews": "Verification Queue",
  "/admin/seo": "SEO & Search Verification",
  "/admin/monetization": "Monetization & Ads",
  "/admin/theme": "Theme & Branding",
};

type ShellProps = {
  children: React.ReactNode;
  isAuthenticated: boolean;
  adminEmail: string;
};

export default function AdminStudioShell({ children, isAuthenticated, adminEmail }: ShellProps) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isLoginRoute = pathname.startsWith("/admin/login");
  const isRootAdmin = pathname === "/admin";

  useEffect(() => {
    if (!isAuthenticated && !isLoginRoute && !isRootAdmin) {
      router.replace("/admin/login");
    }
  }, [isAuthenticated, isLoginRoute, isRootAdmin, router]);

  if (isLoginRoute || isRootAdmin) {
    return <>{children}</>;
  }

  if (!isAuthenticated) {
    return (
      <main className="admin-auth-page">
        <div className="admin-auth-card" style={{ textAlign: "center" }}>
          <span className="adm-kicker">Security Gate</span>
          <h1>Authentication Required</h1>
          <p>Private owner workspace. Redirecting to login…</p>
        </div>
      </main>
    );
  }

  const currentTitle =
    Object.entries(routeTitles).find(([key]) =>
      key === "/admin/dashboard" ? pathname === key : pathname.startsWith(key)
    )?.[1] || "Workspace";

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <div className="adm-shell">
      {mobileOpen && (
        <div
          className="adm-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`adm-sidebar ${mobileOpen ? "is-open" : ""}`} aria-label="Admin navigation">
        <div className="adm-brand-row">
          <Link className="adm-brand" href="/admin/dashboard" onClick={() => setMobileOpen(false)}>
            <span className="adm-brand-mark">CO</span>
            <span className="adm-brand-text">
              <strong>Cook Out</strong>
              <small>Studio CMS</small>
            </span>
          </Link>
          <button
            type="button"
            className="adm-mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <IconClose />
          </button>
        </div>

        <nav className="adm-nav">
          {navGroups.map((group) => (
            <div key={group.group} className="adm-nav-group">
              <div className="adm-nav-label">{group.group}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`adm-nav-link ${active ? "is-active" : ""}`}
                  >
                    <Icon className="adm-nav-icon" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="adm-sidebar-footer">
          <div className="adm-user-badge">
            <span className="adm-avatar">{(adminEmail || "O").slice(0, 1).toUpperCase()}</span>
            <div className="adm-user-meta">
              <strong>Owner Account</strong>
              <small>{adminEmail || "Secured Session"}</small>
            </div>
          </div>
          <form action="/api/admin/auth" method="post">
            <input type="hidden" name="action" value="logout" />
            <button type="submit" className="adm-logout-btn" aria-label="Log out" title="Sign out">
              <IconLogout />
            </button>
          </form>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-menu-toggle"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <IconMenu />
            </button>
            <nav className="adm-breadcrumbs" aria-label="Breadcrumb">
              <Link href="/admin/dashboard">Studio</Link>
              <span aria-hidden="true">/</span>
              <strong>{currentTitle}</strong>
            </nav>
          </div>

          <div className="adm-topbar-right">
            <span className="adm-env-pill">
              <i aria-hidden="true" />
              Shield Active
            </span>
            <Link href="/" target="_blank" rel="noreferrer" className="adm-view-site">
              <span>View site</span>
              <IconExternal />
            </Link>
          </div>
        </header>

        <main className="adm-workspace studio-subpage">{children}</main>
      </div>
    </div>
  );
}
