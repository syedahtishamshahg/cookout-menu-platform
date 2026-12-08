import Link from "next/link";
import type { Metadata } from "next";
import AdvertiseForm from "@/components/advertise-form";
import { breadcrumbJsonLd } from "@/lib/structured-data";

export const metadata: Metadata = {
  title: "Advertise, Sponsor & Guest Contributions",
  description: "Partner with Cook Out Menu Platform for sponsored food guides, relevant editorial contributions, and high-visibility display banner placements.",
  alternates: { canonical: "/advertise/" },
};

export default function AdvertisePage() {
  const breadcrumbs = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Advertise & Partner", path: "/advertise/" },
  ]);

  return (
    <main className="container section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />

      <nav aria-label="Breadcrumb" className="muted">
        <Link href="/">Home</Link> / <span>Advertise &amp; Partner</span>
      </nav>

      <div className="eyebrow" style={{ marginTop: 16 }}>PARTNERSHIPS &amp; SPONSORSHIPS</div>
      <h1>Advertise &amp; Contribute</h1>
      <p className="muted" style={{ maxWidth: 740 }}>
        Connect with diners, fast-food enthusiasts, and Southern BBQ fans exploring menus, nutrition tools, and regional dining guides.
      </p>

      <div className="grid" style={{ marginTop: 28 }}>
        <div className="card">
          <span className="kicker">OPTION 01</span>
          <h2 style={{ marginTop: 8 }}>Sponsored Editorial &amp; Guest Posts</h2>
          <p className="muted" style={{ fontSize: 14, marginTop: 8 }}>
            Original, well-researched articles covering Southern BBQ, burger crafting, grilling equipment, nutrition planning, or food delivery. Published permanently in our Blog section with clear sponsorship disclosure.
          </p>
        </div>

        <div className="card">
          <span className="kicker">OPTION 02</span>
          <h2 style={{ marginTop: 8 }}>Direct Display Banner Slots</h2>
          <p className="muted" style={{ fontSize: 14, marginTop: 8 }}>
            High-visibility responsive placements across the Homepage, 140+ Menu Explorer, Tray Builder, and Blog articles (Header 728x90, In-Feed Native Cards, and Sticky Footer).
          </p>
        </div>

        <div className="card">
          <span className="kicker">OPTION 03</span>
          <h2 style={{ marginTop: 8 }}>Editorial Standards</h2>
          <p className="muted" style={{ fontSize: 14, marginTop: 8 }}>
            We strictly accept relevant food, restaurant, beverage, and culinary gear topics. All sponsored placements comply with search engine disclosure and transparency policies.
          </p>
        </div>
      </div>

      <div style={{ marginTop: 32, maxWidth: 760 }}>
        <AdvertiseForm />
      </div>

      <p style={{ marginTop: 28 }}>
        <Link href="/blog/">Browse Published Blog &amp; Guides →</Link> · <Link href="/menu/">Explore Menu</Link>
      </p>
    </main>
  );
}
