import Link from "next/link";

export const metadata = {
  title: "Cook Out Tools",
  description: "Interactive Cook Out menu tools.",
  alternates: { canonical: "/tools/" },
};

export default function Tools() {
  return (
    <main className="container section">
      <div className="eyebrow">Interactive Tools</div>
      <h1>Cook Out Tools</h1>
      <div className="grid" style={{ marginTop: 24 }}>
        <Link className="card" href="/tools/tray-builder/">
          <h2>Tray Builder</h2>
          <p className="muted">Build a tray combination and prepare it for verified price and nutrition calculations.</p>
        </Link>
        <Link className="card" href="/tools/shake-mixer/">
          <h2>Shake Mixer</h2>
          <p className="muted">Explore two-flavor shake combinations.</p>
        </Link>
      </div>
    </main>
  );
}
