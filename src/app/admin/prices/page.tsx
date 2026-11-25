import { redirect } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import { getAdminFromRequest } from "@/lib/admin-auth";
import {
  listMenuItems,
  listLocations,
  listPriceSources,
  listPricesForAdmin,
  type AdminPriceRow,
  type LocationRow,
  type MenuRow,
  type PriceSourceRow,
} from "@/lib/repository";
import AdminPriceForm from "@/components/admin-price-form";
import { formatPrice } from "@/lib/price";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin Prices", robots: { index: false, follow: false } };

export default async function AdminPrices() {
  const cookieStore = await cookies();
  const request = new Request("https://cookout.local/admin/prices", {
    headers: { Cookie: cookieStore.toString() },
  });
  const admin = await getAdminFromRequest(request);
  if (!admin) redirect("/admin/login");

  let items: MenuRow[] = [];
  let locations: LocationRow[] = [];
  let sources: PriceSourceRow[] = [];
  let prices: AdminPriceRow[] = [];
  let error = "";

  try {
    [items, locations, sources, prices] = await Promise.all([
      listMenuItems(),
      listLocations(),
      listPriceSources(),
      listPricesForAdmin(),
    ]);
  } catch {
    error = "Could not load price data from the database.";
  }

  return (
    <main className="container section admin-editor">
      <div className="eyebrow">Control Center · Prices</div>
      <h1>Price Manager</h1>
      <p className="muted">
        Prices are location-dependent and can change. A row is published only when it has a source and a
        verification date; unverified rows stay hidden from the public site.
      </p>
      {error && <p className="muted">{error}</p>}

      <AdminPriceForm
        items={items.map((item) => ({ id: item.id, label: item.name }))}
        locations={locations.map((location) => ({
          id: location.id,
          label: [location.city, location.state_name].filter(Boolean).join(", "),
        }))}
        sources={sources.map((source) => ({
          id: source.id,
          label: source.source_name + " (" + source.source_type + ")",
        }))}
      />

      <h2 style={{ marginTop: 32 }}>Recorded prices</h2>
      {prices.length === 0 ? (
        <p className="muted">No prices recorded yet.</p>
      ) : (
        <div className="card" style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th align="left">Item</th>
                <th align="left">Location</th>
                <th align="right">Price</th>
                <th align="left">Source</th>
                <th align="left">Captured</th>
                <th align="left">Verified</th>
                <th align="left">Status</th>
              </tr>
            </thead>
            <tbody>
              {prices.map((price) => (
                <tr key={price.id}>
                  <td>{price.item_name}</td>
                  <td>
                    {[price.location_city, price.location_state].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td align="right">{formatPrice(price.amount, price.currency)}</td>
                  <td>{price.source_name}</td>
                  <td>{price.captured_at}</td>
                  <td>{price.verified_at ?? "—"}</td>
                  <td>{price.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p style={{ marginTop: 20 }}>
        <Link href="/admin/dashboard">← Back to the dashboard</Link> ·{" "}
        <Link href="/menu/prices/">Public price page</Link>
      </p>
    </main>
  );
}
