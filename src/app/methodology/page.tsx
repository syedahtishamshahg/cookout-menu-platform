import Link from "next/link";

export const metadata = {
  title: "Methodology & Verification",
  description: "How this independent Cook Out resource collects, verifies and labels menu, nutrition, price and location information.",
  alternates: { canonical: "/methodology/" },
};

const steps = [
  ["1. Collect", "Menu items and nutrition are transcribed from the official Cook Out nutrition and menu material. Location and price data are collected separately because they change by restaurant and by date."],
  ["2. Record the source", "Every price and nutrition record is meant to carry a source reference, a capture date and a verification date. Records without that metadata are not presented as verified facts."],
  ["3. Review", "Submitted corrections move through a review queue. A record is published only after the source has been checked against the claim."],
  ["4. Label uncertainty", "Where we have no source-backed value, the page says so instead of estimating. Prices are described as location-dependent ranges, never as a single national price."],
  ["5. Correct in public", "If a record turns out to be wrong, it is corrected and the change is tracked rather than silently overwritten."],
];

export default function Methodology() {
  return (
    <main className="container section">
      <div className="eyebrow">Transparency</div>
      <h1>Methodology &amp; Verification</h1>
      <p className="muted">
        This site is independent and unofficial. It is not affiliated with, endorsed by, or operated by Cook Out
        Restaurants. This page explains how information gets here and what we do and do not claim.
      </p>

      <div className="grid" style={{ marginTop: 24 }}>
        {steps.map(([title, body]) => (
          <div className="card" key={title}>
            <h2>{title}</h2>
            <p className="muted">{body}</p>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <h2>What we do not publish</h2>
        <ul>
          <li>No invented prices: pricing varies by restaurant and by date.</li>
          <li>No invented nutrition values: a missing value is shown as missing.</li>
          <li>No invented addresses, opening hours or reviews.</li>
          <li>No claim of official affiliation with Cook Out.</li>
        </ul>
      </div>

      <p style={{ marginTop: 20 }}>
        <Link href="/sources/">View the source policy</Link> · <Link href="/contact/">Report a correction</Link>
      </p>
    </main>
  );
}
