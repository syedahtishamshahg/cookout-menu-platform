import Link from "next/link";
import { listLocations, type LocationRow } from "@/lib/repository";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Cook Out Locations",
  description: "Cook Out location information with source and verification status.",
  alternates: { canonical: "/locations/" },
};

export default async function Locations() {
  let rows: LocationRow[] = [];
  let unavailable = false;
  try {
    rows = await listLocations();
  } catch {
    unavailable = true;
  }

  const byState = new Map<string, LocationRow[]>();
  for (const row of rows) {
    const list = byState.get(row.state_name) ?? [];
    list.push(row);
    byState.set(row.state_name, list);
  }

  return (
    <main className="container section">
      <div className="eyebrow">Location Finder</div>
      <h1>Cook Out Locations</h1>
      <p className="muted">
        Only locations with an active, source-backed record are listed. An address is never published until
        it can be tied to a reliable source and a check date.
      </p>

      {unavailable && (
        <p className="muted" style={{ marginTop: 20 }}>
          The location database could not be reached right now. Please try again shortly.
        </p>
      )}

      {!unavailable && rows.length === 0 && (
        <div className="card" style={{ marginTop: 24 }}>
          <h2>No verified location records yet</h2>
          <p className="muted">
            The location table is ready, but no address has passed source verification. We do not publish
            guessed or scraped addresses.
          </p>
          <p className="muted">
            If you can confirm a location, <Link href="/contact/">send a correction with a source</Link>.
          </p>
        </div>
      )}

      {!unavailable && rows.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <p className="muted">{rows.length} locations across {byState.size} states.</p>
          {Array.from(byState.entries()).map(([state, locations]) => (
            <div className="card" key={state} style={{ marginTop: 16 }}>
              <h2>{state}</h2>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th align="left">City</th>
                    <th align="left">Address</th>
                    <th align="left">Phone</th>
                    <th align="left">Last checked</th>
                  </tr>
                </thead>
                <tbody>
                  {locations.map((location) => (
                    <tr key={location.id}>
                      <td>{location.city}</td>
                      <td>{location.address}</td>
                      <td>{location.phone ?? "—"}</td>
                      <td>{location.last_checked ?? "—"}</td>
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
