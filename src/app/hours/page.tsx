import { listLocationHours, type HourRow } from "@/lib/repository";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Cook Out Hours",
  description: "Cook Out hours information by location, published only with a source and check date.",
  alternates: { canonical: "/hours/" },
};

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function Hours() {
  let rows: HourRow[] = [];
  let unavailable = false;
  try {
    rows = await listLocationHours();
  } catch {
    unavailable = true;
  }

  const byLocation = new Map<string, { city: string; state: string; hours: HourRow[] }>();
  for (const row of rows) {
    const entry = byLocation.get(row.location_id) ?? {
      city: row.city,
      state: row.state_name,
      hours: [],
    };
    entry.hours.push(row);
    byLocation.set(row.location_id, entry);
  }

  return (
    <main className="container section">
      <div className="eyebrow">Hours</div>
      <h1>Cook Out Hours</h1>
      <p className="muted">
        Hours vary by restaurant and by date, so we publish them per location with a source and a check
        date instead of claiming one universal schedule.
      </p>

      {unavailable && (
        <p className="muted" style={{ marginTop: 20 }}>
          The hours database could not be reached right now. Please try again shortly.
        </p>
      )}

      {!unavailable && byLocation.size === 0 && (
        <div className="card" style={{ marginTop: 24 }}>
          <h2>No verified opening hours yet</h2>
          <p className="muted">
            The hours table is ready, but no schedule has been checked against a source for a specific
            location. We do not publish guessed hours.
          </p>
          <p className="muted">
            Holiday and special schedules are treated as date-specific information and will be listed
            separately once verified.
          </p>
        </div>
      )}

      {Array.from(byLocation.entries()).map(([locationId, entry]) => (
        <div className="card" key={locationId} style={{ marginTop: 16 }}>
          <h2>
            {entry.city}, {entry.state}
          </h2>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th align="left">Day</th>
                <th align="left">Opens</th>
                <th align="left">Closes</th>
                <th align="left">Notes</th>
                <th align="left">Last checked</th>
              </tr>
            </thead>
            <tbody>
              {entry.hours
                .slice()
                .sort((a, b) => a.day_of_week - b.day_of_week)
                .map((hour) => (
                  <tr key={hour.location_id + "-" + hour.day_of_week}>
                    <td>{DAY_NAMES[hour.day_of_week] ?? "Day " + hour.day_of_week}</td>
                    <td>{hour.opens_at ?? "—"}</td>
                    <td>{hour.closes_at ?? "—"}</td>
                    <td>{hour.notes ?? "—"}</td>
                    <td>{hour.last_checked ?? "—"}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ))}
    </main>
  );
}
