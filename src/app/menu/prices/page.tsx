import Link from "next/link";
import { listVerifiedPrices, type PriceRow } from "@/lib/repository";
import { formatPrice } from "@/lib/price";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Cook Out Prices",
  description: "Location-aware Cook Out price information and verification policy.",
  alternates: { canonical: "/menu/prices/" },
};

export default async function Prices() {
  let rows: PriceRow[] = [];
  let unavailable = false;
  try {
    rows = await listVerifiedPrices();
  } catch {
    unavailable = true;
  }

  const byItem = new Map<string, PriceRow[]>();
  for (const row of rows) {
    const list = byItem.get(row.item_slug) ?? [];
    list.push(row);
    byItem.set(row.item_slug, list);
  }

  return (
    <main className="container section">
      <div className="eyebrow">Price Intelligence</div>
      <h1>Cook Out Prices</h1>
      <p className="muted">
        Only prices marked <strong>verified</strong> in the database are shown here. A verified price carries
        the restaurant location, the capture date and the verification date it was checked against.
      </p>

      <div className="card" style={{ marginTop: 24 }}>
        <h2>Why no single national price?</h2>
        <p>
          Restaurant prices can vary by location and change over time. We will not publish a guessed
          “current price” as a universal fact, and estimated ranges from third-party guides are not treated
          as verified prices.
        </p>
      </div>

      {unavailable && (
        <p className="muted" style={{ marginTop: 20 }}>
          Price data could not be loaded right now. Please try again shortly.
        </p>
      )}

      {!unavailable && rows.length === 0 && (
        <div className="card" style={{ marginTop: 24 }}>
          <h2>No verified prices published yet</h2>
          <p className="muted">
            The price database is connected, but no record has passed verification for a specific location.
            When one does, it will appear here with its source and verification date.
          </p>
          <p className="muted">
            In the meantime, item pages state clearly that price is not published. If you can confirm a
            local price, <Link href="/contact/">send a correction with a source</Link>.
          </p>
        </div>
      )}

      {!unavailable && rows.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <p className="muted">
            {rows.length} verified {rows.length === 1 ? "price" : "prices"} across {byItem.size}{" "}
            {byItem.size === 1 ? "item" : "items"}.
          </p>
          {Array.from(byItem.entries()).map(([slug, prices]) => (
            <div className="card" key={slug} style={{ marginTop: 16 }}>
              <h2>
                <Link href={"/menu/" + slug}>{prices[0].item_name}</Link>
              </h2>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th align="left">Location</th>
                    <th align="right">Price</th>
                    <th align="left">Captured</th>
                    <th align="left">Verified</th>
                    <th align="left">Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {prices.map((price) => (
                    <tr key={price.id}>
                      <td>
                        {[price.location_city, price.location_state].filter(Boolean).join(", ") ||
                          "Location not recorded"}
                      </td>
                      <td align="right">{formatPrice(price.amount, price.currency)}</td>
                      <td>{price.captured_at}</td>
                      <td>{price.verified_at ?? "—"}</td>
                      <td>{price.confidence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
