import Link from "next/link";
import type { Metadata } from "next";
import { menuItems } from "@/lib/menu";
import { faqJsonLd } from "@/lib/structured-data";

export const metadata: Metadata = {
  title: "Cook Out Milkshake Flavors (40+ Flavor Guide)",
  description:
    "Browse 40+ Cook Out milkshake flavor names, seasonal options and popular two-flavor combinations. Availability varies by location, and we do not publish unverified per-flavor nutrition.",
  alternates: { canonical: "/shakes/" },
};

const shakeFaqs = [
  {
    question: "How many milkshake flavors does Cook Out have?",
    answer:
      "Cook Out is widely reported to offer more than 40 handcrafted milkshake flavors, with seasonal rotations such as watermelon in summer and eggnog in winter. Availability varies by restaurant and season, so we do not claim an exact official count.",
  },
  {
    question: "Can you mix two milkshake flavors at Cook Out?",
    answer:
      "Two-flavor milkshakes are commonly ordered at Cook Out (for example peanut butter and banana, or Oreo and mint). Any upcharge is set by the individual restaurant and is not published here as a verified price.",
  },
  {
    question: "How much does a Cook Out milkshake cost in 2026?",
    answer:
      "Milkshake prices vary by restaurant and change over time. We do not publish a guessed national price as a fact — see our price page for the verified-only policy.",
  },
  {
    question: "What is the most popular Cook Out milkshake?",
    answer:
      "Oreo, Banana Pudding and Reese's Cup are frequently named as customer favorites. That reflects customer preference, not official sales data.",
  },
];

export default function ShakesPage() {
  const shakes = menuItems.filter((item) => item.category === "Milkshakes");

  return (
    <main className="container section">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(shakeFaqs)) }}
      />

      <nav aria-label="Breadcrumb" className="muted">
        <Link href="/">Home</Link> / <Link href="/menu/">Menu</Link> / <span>Milkshakes</span>
      </nav>

      <div className="eyebrow" style={{ marginTop: 16 }}>The 40+ Fancy Milkshake Guide</div>
      <h1>Cook Out Milkshake Flavors</h1>
      <p style={{ maxWidth: 760, fontSize: 17, lineHeight: 1.7 }} className="muted">
        Cook Out is known across the Southeast for hand-spun, thick milkshakes made with dairy soft-serve, fresh
        fruit and crushed candy pieces. Below are the flavors we list, plus popular two-flavor combinations.
      </p>
      <p className="muted" style={{ maxWidth: 760, marginTop: 8 }}>
        <strong>On nutrition and price:</strong> per-flavor nutrition values and prices are not published here
        until they carry a source and a verification date. A missing value is shown as missing, never estimated.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 16,
          marginTop: 32,
        }}
      >
        {shakes.map((shake) => (
          <div
            key={shake.slug}
            className="card"
            style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}
          >
            <div>
              <span className="kicker">FANCY SHAKE</span>
              <h2 style={{ fontSize: 20, margin: "8px 0" }}>{shake.name}</h2>
              <p className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>{shake.description}</p>
            </div>
            <div
              style={{
                marginTop: 14,
                paddingTop: 12,
                borderTop: "1px solid var(--line)",
                fontSize: 12,
              }}
              className="muted"
            >
              Flavor availability and price vary by restaurant.
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: 40, padding: 32 }}>
        <h2>Popular Two-Flavor Combinations</h2>
        <p className="muted" style={{ marginTop: 8 }}>
          These are customer-favorite pairings we describe, not an official “secret menu”:
        </p>
        <ul style={{ lineHeight: 2, marginTop: 12, paddingLeft: 20 }}>
          <li><strong>Oreo + Peanut Butter:</strong> A chocolate-peanut butter dessert profile.</li>
          <li><strong>Banana Pudding + Strawberry:</strong> Creamy banana wafer base with strawberry.</li>
          <li><strong>Caramel + Heath Toffee:</strong> Buttery crunch for caramel lovers.</li>
          <li><strong>Chocolate + Mint:</strong> Cooling peppermint with chocolate.</li>
        </ul>
      </div>

      <div className="card" style={{ marginTop: 24, padding: 32 }}>
        <h2>Milkshake Frequently Asked Questions</h2>
        {shakeFaqs.map((faq) => (
          <div
            key={faq.question}
            style={{ marginTop: 16, borderTop: "1px solid var(--line)", paddingTop: 14 }}
          >
            <h3 style={{ fontSize: 18 }}>{faq.question}</h3>
            <p className="muted" style={{ marginTop: 4 }}>{faq.answer}</p>
          </div>
        ))}
      </div>

      <p style={{ marginTop: 32 }}>
        <Link href="/tools/shake-mixer/" className="btn btn-dark">Open Interactive Shake Mixer →</Link>{" "}
        <Link href="/menu/" className="btn btn-light" style={{ marginLeft: 8 }}>View Full Menu</Link>
      </p>
    </main>
  );
}
