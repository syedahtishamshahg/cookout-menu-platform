import { redirect } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import { getAdminFromRequest } from "@/lib/admin-auth";
import {
  listLocationsForAdmin,
  listPriceSources,
  type AdminLocationRow,
  type PriceSourceRow,
} from "@/lib/repository";
import AdminLocationForm from "@/components/admin-location-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin Locations", robots: { index: false, follow: false } };

export default async function AdminLocations() {
  const cookieStore = await cookies();
  const request = new Request("https://cookout.local/admin/locations", {
    headers: { Cookie: cookieStore.toString() },
  });
  const admin = await getAdminFromRequest(request);
  if (!admin) redirect("/admin/login");

  let locations: AdminLocationRow[] = [];
  let sources: PriceSourceRow[] = [];
  let error = "";
  try {
    [locations, sources] = await Promise.all([listLocationsForAdmin(), listPriceSources()]);
  } catch {
    error = "Could not load location data from the database.";
  }

  return (
    <main className="container section admin-editor">
      <div className="eyebrow">Control Center · Locations</div>
      <h1>Location Manager</h1>
      <p className="muted">
        Addresses and hours are published only with a source and a check date. This is what makes verified
        prices possible — a price needs a location to belong to.
      </p>
      {error && <p className="muted">{error}</p>}

      <AdminLocationForm
        locations={locations.map((location) => ({
          id: location.id,
          label: [location.city, location.state_name].filter(Boolean).join(", "),
        }))}
        sources={sources.map((source) => ({
          id: source.id,
          label: source.source_name + " (" + source.source_type + ")",
        }))}
      />

      <h2 style={{ marginTop: 32 }}>Recorded locations</h2>
      {locations.length === 0 ? (
        <p className="muted">No locations recorded yet.</p>
      ) : (
        <div className="card" style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th align="left">City</th>
                <th align="left">State</th>
                <th align="left">Address</th>
                <th align="left">Phone</th>
                <th align="left">Source</th>
                <th align="left">Checked</th>
                <th align="left">Status</th>
              </tr>
            </thead>
            <tbody>
              {locations.map((location) => (
                <tr key={location.id}>
                  <td>{location.city}</td>
                  <td>{location.state_code ?? location.state_name}</td>
                  <td>{location.address}</td>
                  <td>{location.phone ?? "—"}</td>
                  <td>{location.source_name ?? "—"}</td>
                  <td>{location.last_checked ?? "—"}</td>
                  <td>{location.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p style={{ marginTop: 20 }}>
        <Link href="/admin/dashboard">← Back to the dashboard</Link> ·{" "}
        <Link href="/locations/">Public locations page</Link> ·{" "}
        <Link href="/admin/prices">Price manager</Link>
      </p>
    </main>
  );
}
