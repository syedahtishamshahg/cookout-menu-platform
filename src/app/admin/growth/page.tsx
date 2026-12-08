"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Snapshot = {
  menuTotal: number;
  menuActive: number;
  menuWithCustomImage: number;
  nutritionSourced: number;
  nutritionQuarantined: number;
  pricesVerified: number;
  locationsActive: number;
  hoursRows: number;
  articlesPublished: number;
  articlesDraft: number;
  cmsPagesTotal: number;
  seoConfiguredCount: number;
  redirectsActive: number;
  submissionsPending: number;
  settings: Record<string, string>;
};

type Umbrella = "SEO" | "AI_UX" | "MARKETING";

export default function GrowthCommandCenter() {
  const [tab, setTab] = useState<Umbrella>("SEO");
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [siteUrl, setSiteUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [aiAdvice, setAiAdvice] = useState<Record<string, string>>({});
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [utmBase, setUtmBase] = useState("/menu/");
  const [utmSource, setUtmSource] = useState("facebook");
  const [utmMedium, setUtmMedium] = useState("paid_social");
  const [utmCampaign, setUtmCampaign] = useState("cookout_tray_promo");
  const [pixels, setPixels] = useState({
    meta_pixel_id: "",
    instagram_campaign_note: "",
    google_ads_id: "",
    youtube_ads_tag: "",
    x_pixel_id: "",
    parasite_distribution_notes: "",
  });

  useEffect(() => {
    let active = true;
    fetch("/api/admin/growth")
      .then((r) => r.json())
      .then((d: { ok?: boolean; siteUrl?: string; snapshot?: Snapshot; error?: string }) => {
        if (!active) return;
        if (!d.ok || !d.snapshot) throw new Error(d.error || "Unable to load audit");
        setSnapshot(d.snapshot);
        setSiteUrl(d.siteUrl || "");
        const s = d.snapshot.settings;
        setPixels({
          meta_pixel_id: s.meta_pixel_id || "",
          instagram_campaign_note: s.instagram_campaign_note || "",
          google_ads_id: s.google_ads_id || "",
          youtube_ads_tag: s.youtube_ads_tag || "",
          x_pixel_id: s.x_pixel_id || "",
          parasite_distribution_notes: s.parasite_distribution_notes || "",
        });
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function askAi(discipline: string) {
    setAiBusy(discipline);
    setError("");
    try {
      const res = await fetch("/api/admin/growth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ai_advise", discipline }),
      });
      const d = (await res.json()) as { ok?: boolean; advice?: string; error?: string };
      if (!res.ok || !d.ok) throw new Error(d.error || "AI advisor failed");
      setAiAdvice((prev) => ({ ...prev, [discipline]: d.advice || "" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI advisor failed");
    } finally {
      setAiBusy(null);
    }
  }

  async function pingIndexNow() {
    setNotice("");
    setError("");
    try {
      const res = await fetch("/api/admin/growth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ping_indexnow" }),
      });
      const d = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !d.ok) throw new Error(d.error || d.message || "IndexNow failed");
      setNotice(d.message || "IndexNow pinged!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "IndexNow ping failed");
    }
  }

  async function saveMarketing(e: React.FormEvent) {
    e.preventDefault();
    setNotice("");
    setError("");
    try {
      const res = await fetch("/api/admin/growth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_marketing", settings: pixels }),
      });
      const d = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !d.ok) throw new Error(d.error || "Save failed");
      setNotice(d.message || "Saved!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    }
  }

  if (loading || !snapshot) {
    return (
      <div className="admin-editor">
        <h1>Growth &amp; Marketing Intelligence</h1>
        <p className="muted">Scanning real D1 database &amp; search readiness…</p>
      </div>
    );
  }

  const isWorkersDev = siteUrl.includes("workers.dev");
  const s = snapshot.settings;

  const seoSections = [
    {
      name: "Technical SEO",
      status: `${isWorkersDev ? "⚠️ Subdomain: workers.dev" : "✓ Custom Domain"} · ${snapshot.redirectsActive} Redirects · ${snapshot.menuActive} Sitemap Items`,
      advantage: "Clean App Router SSR, dynamic XML sitemap, per-route canonicals, and Cloudflare Edge speed.",
      disadvantage: isWorkersDev ? "Free workers.dev host gets minimal Google crawl priority until .com domain is attached." : "Monitor Core Web Vitals after video/script additions.",
      actionHref: "/admin/seo",
      actionLabel: "Configure Verification & Robots →",
    },
    {
      name: "On-Page SEO",
      status: `${snapshot.seoConfiguredCount} Custom Page SEO Rules · ${snapshot.menuWithCustomImage}/${snapshot.menuActive} Custom Product Photos`,
      advantage: "Dynamic metadata titles, breadcrumbs, and structured nutrition tables per menu item.",
      disadvantage: snapshot.menuWithCustomImage < snapshot.menuActive ? `${snapshot.menuActive - snapshot.menuWithCustomImage} items still lack custom saved images in D1.` : "All active items have custom images.",
      actionHref: "/admin/products",
      actionLabel: "Update Product Alt & Photos →",
    },
    {
      name: "Semantic SEO",
      status: `${snapshot.articlesPublished} Published Blog Guides · ${snapshot.articlesDraft} Drafts · ${snapshot.cmsPagesTotal} CMS Pages`,
      advantage: "Dedicated /blog/ engine with Article JSON-LD Schema and internal links to tools.",
      disadvantage: snapshot.articlesPublished < 5 ? "Need 10+ in-depth Cook Out topic cluster guides (trays, styles, shakes) to build topical authority." : "Keep expanding cluster articles.",
      actionHref: "/admin/articles",
      actionLabel: "Write in Content Studio →",
    },
    {
      name: "Local SEO",
      status: `${snapshot.locationsActive} Verified Locations · ${snapshot.hoursRows} Hours Rows · ${snapshot.pricesVerified} Verified Store Prices`,
      advantage: "Real source-backed location, hours, and per-store pricing architecture prevents thin city-page penalties.",
      disadvantage: snapshot.locationsActive === 0 ? "0 active locations & prices in D1 right now — public /locations/, /hours/ & /menu/prices/ show empty states." : "Expand store observations by state.",
      actionHref: "/admin/locations",
      actionLabel: "Add Verified Locations & Hours →",
    },
    {
      name: "Off-Page SEO & Guest Posts",
      status: `${snapshot.submissionsPending} Pending Public/Partner Inquiries · /advertise/ Live`,
      advantage: "Dedicated /advertise/ media kit and /blog/ ready for relevant food/BBQ sponsored collaborations.",
      disadvantage: "Guest post buyers and natural backlinks require a real .com domain and indexed traffic first.",
      actionHref: "/admin/reviews",
      actionLabel: "Open Review & Inquiry Queue →",
    },
    {
      name: "Parasite SEO (White-Hat Distribution)",
      status: pixels.parasite_distribution_notes ? "Distribution Notes Tracked" : "No External Campaigns Logged",
      advantage: "Publishing guides on Medium, LinkedIn, Reddit (r/cookout), Quora, and Pinterest drives fast initial traffic & brand citations without spam risk.",
      disadvantage: "Spamming third-party sites violates Google Site Reputation Abuse policy — keep external posts helpful and natural.",
      actionHref: "/blog/",
      actionLabel: "View Live Blog Links →",
    },
  ];

  const aiUxSections = [
    {
      name: "AEO (Answer Engine Optimization)",
      status: `Guides & FAQPage Schemas Active · ${snapshot.nutritionSourced} Verified Nutrition Rows`,
      advantage: "Concise Q&A blocks and JSON-LD FAQPage markup enable instant extraction by Google & Bing answer boxes.",
      disadvantage: `${snapshot.nutritionQuarantined} unsourced nutrition rows are quarantined until linked to an official PDF source.`,
      actionHref: "/admin/pages",
      actionLabel: "Build FAQ Sections in Pages →",
    },
    {
      name: "GEO (Generative Engine Optimization)",
      status: "Source-First Architecture · Zero Fabricated Claims",
      advantage: "ChatGPT, Perplexity, Gemini, and Brave AI prefer citing transparent, source-backed resources over contradictory scraper sites.",
      disadvantage: "Needs real off-site brand mentions (Reddit/Quora/food forums) on your .com domain to become the top LLM citation.",
      actionHref: "/sources/",
      actionLabel: "Inspect Source Policy →",
    },
    {
      name: "AIO (AI Overview & Bot Crawlers)",
      status: `AI Crawlers (GPTBot, Perplexity, Google-Extended): ${s.robots_txt_allow_ai === "false" ? "Blocked" : "Allowed"}`,
      advantage: "Dynamic robots.txt grants clean access to AI search bots while blocking private /admin/ and /api/ endpoints.",
      disadvantage: "Ensure every newly published blog guide includes clear summary tables near the top.",
      actionHref: "/admin/seo",
      actionLabel: "Manage AI Crawler Rules →",
    },
    {
      name: "SXO (Search Experience Optimization)",
      status: "Interactive Tray Builder, Shake Mixer & Live AI Assistant Active",
      advantage: "High engagement tools + fast Cloudflare Edge TTFB increase dwell time and Google Navboost user satisfaction signals.",
      disadvantage: "Large unoptimized hero video files can hurt mobile LCP if not compressed under 4MB.",
      actionHref: "/tools/tray-builder/",
      actionLabel: "Test Tray Calculator UX →",
    },
  ];

  const generatedUtm = `${siteUrl}${utmBase}?utm_source=${encodeURIComponent(utmSource)}&utm_medium=${encodeURIComponent(utmMedium)}&utm_campaign=${encodeURIComponent(utmCampaign)}`;

  return (
    <div className="admin-editor" style={{ display: "grid", gap: 22 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14 }}>
        <div>
          <div className="eyebrow">GROWTH &amp; MARKETING INTELLIGENCE</div>
          <h1>SEO · AEO · GEO · AIO · SXO &amp; Ads</h1>
          <p className="muted">
            Live D1 site diagnostics, search engine impact analysis, and Workers AI recommendations per discipline.
          </p>
        </div>
        <button type="button" className="btn btn-dark" onClick={pingIndexNow}>
          ⚡ Ping Bing IndexNow
        </button>
      </div>

      {notice && <div className="admin-notice">{notice}</div>}
      {error && <div className="admin-error">{error}</div>}

      {/* UMBRELLA TABS */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={() => setTab("SEO")}
          style={{ padding: "11px 18px", background: tab === "SEO" ? "#ff7946" : "#1c1917", color: "#fff", border: "1px solid rgba(255,255,255,.15)", cursor: "pointer" }}
        >
          1. SEO Suite (6 Sections)
        </button>
        <button
          type="button"
          onClick={() => setTab("AI_UX")}
          style={{ padding: "11px 18px", background: tab === "AI_UX" ? "#ff7946" : "#1c1917", color: "#fff", border: "1px solid rgba(255,255,255,.15)", cursor: "pointer" }}
        >
          2. AEO · GEO · AIO · SXO (4 Sections)
        </button>
        <button
          type="button"
          onClick={() => setTab("MARKETING")}
          style={{ padding: "11px 18px", background: tab === "MARKETING" ? "#ff7946" : "#1c1917", color: "#fff", border: "1px solid rgba(255,255,255,.15)", cursor: "pointer" }}
        >
          3. Digital Marketing &amp; Ads
        </button>
      </div>

      {/* TAB 1 & TAB 2 RENDERING */}
      {(tab === "SEO" || tab === "AI_UX") && (
        <div style={{ display: "grid", gap: 18 }}>
          {(tab === "SEO" ? seoSections : aiUxSections).map((sec) => (
            <article key={sec.name} className="card" style={{ padding: 22, display: "grid", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                <h2 style={{ margin: 0 }}>{sec.name}</h2>
                <span style={{ fontSize: 12, padding: "5px 10px", borderRadius: 8, background: "#121110", border: "1px solid rgba(255,255,255,.12)", color: "#ff9b75" }}>
                  {sec.status}
                </span>
              </div>

              <div className="admin-field-grid" style={{ marginTop: 4 }}>
                <div style={{ padding: 12, borderRadius: 10, background: "rgba(108,206,134,.08)", border: "1px solid rgba(108,206,134,.22)" }}>
                  <strong style={{ fontSize: 11, color: "#8ce0a3", letterSpacing: ".08em" }}>ADVANTAGE / WORKING WELL</strong>
                  <p className="muted" style={{ marginTop: 6 }}>{sec.advantage}</p>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: "rgba(240,90,40,.08)", border: "1px solid rgba(240,90,40,.25)" }}>
                  <strong style={{ fontSize: 11, color: "#ff9b75", letterSpacing: ".08em" }}>DISADVANTAGE / NEXT GAP</strong>
                  <p className="muted" style={{ marginTop: 6 }}>{sec.disadvantage}</p>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-dark"
                  disabled={aiBusy === sec.name}
                  onClick={() => askAi(sec.name)}
                >
                  {aiBusy === sec.name ? "Analyzing D1 & Strategy…" : `✦ AI Audit & Suggest Next Actions`}
                </button>
                <Link href={sec.actionHref} className="btn" style={{ background: "#24211e", color: "#fff", border: "1px solid #444", padding: "10px 14px" }}>
                  {sec.actionLabel}
                </Link>
              </div>

              {aiAdvice[sec.name] && (
                <div style={{ marginTop: 10, padding: 16, borderRadius: 12, background: "#121110", border: "1px solid rgba(255,121,70,.35)", whiteSpace: "pre-wrap", fontSize: 13, lineHeight: 1.7, color: "#ece6de" }}>
                  {aiAdvice[sec.name]}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* TAB 3: DIGITAL MARKETING & ADS */}
      {tab === "MARKETING" && (
        <div style={{ display: "grid", gap: 20 }}>
          <form onSubmit={saveMarketing} style={{ display: "grid", gap: 18 }}>
            <section className="card" style={{ padding: 22 }}>
              <h2>1. Meta &amp; Instagram Ads</h2>
              <p className="muted">Configure Meta Pixel for Facebook &amp; Instagram retargeting campaigns.</p>
              <div className="admin-field-grid" style={{ marginTop: 12 }}>
                <label>
                  Meta / Instagram Pixel ID
                  <input value={pixels.meta_pixel_id} onChange={(e) => setPixels({ ...pixels, meta_pixel_id: e.target.value })} placeholder="e.g. 123456789012345" />
                </label>
                <label>
                  Instagram Reels / Story Campaign Note
                  <input value={pixels.instagram_campaign_note} onChange={(e) => setPixels({ ...pixels, instagram_campaign_note: e.target.value })} placeholder="e.g. Shake Mixer promo active" />
                </label>
              </div>
            </section>

            <section className="card" style={{ padding: 22 }}>
              <h2>2. Google Ads &amp; YouTube Ads</h2>
              <p className="muted">Track Google Search Ads &amp; YouTube Video Discovery conversions.</p>
              <div className="admin-field-grid" style={{ marginTop: 12 }}>
                <label>
                  Google Ads Conversion ID (AW-...)
                  <input value={pixels.google_ads_id} onChange={(e) => setPixels({ ...pixels, google_ads_id: e.target.value })} placeholder="AW-XXXXXXXXXX" />
                </label>
                <label>
                  YouTube Campaign / Video Tag
                  <input value={pixels.youtube_ads_tag} onChange={(e) => setPixels({ ...pixels, youtube_ads_tag: e.target.value })} placeholder="YouTube Food Reviews Promo" />
                </label>
              </div>
            </section>

            <section className="card" style={{ padding: 22 }}>
              <h2>3. X (Twitter) Ads &amp; Off-Site Distribution Tracker</h2>
              <div className="admin-field-grid" style={{ marginTop: 12 }}>
                <label>
                  X (Twitter) Pixel ID
                  <input value={pixels.x_pixel_id} onChange={(e) => setPixels({ ...pixels, x_pixel_id: e.target.value })} placeholder="tw-xxxxx-xxxxx" />
                </label>
                <label>
                  White-Hat Parasite / Community Notes (Reddit, Medium, Quora)
                  <input value={pixels.parasite_distribution_notes} onChange={(e) => setPixels({ ...pixels, parasite_distribution_notes: e.target.value })} placeholder="e.g. Posted Tray Calculator on r/cookout" />
                </label>
              </div>
            </section>

            <button type="submit" className="btn btn-dark" style={{ justifySelf: "start" }}>
              Save Digital Marketing Settings
            </button>
          </form>

          {/* UTM CAMPAIGN LINK BUILDER */}
          <section className="card" style={{ padding: 22 }}>
            <h2>4. Campaign UTM Link Builder (Track Every Ad Click)</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginTop: 12 }}>
              <label>
                Landing Path
                <select value={utmBase} onChange={(e) => setUtmBase(e.target.value)}>
                  <option value="/">Homepage (/)</option>
                  <option value="/menu/">Menu Explorer (/menu/)</option>
                  <option value="/tools/tray-builder/">Tray Calculator</option>
                  <option value="/shakes/">Milkshakes (/shakes/)</option>
                  <option value="/blog/">Blog (/blog/)</option>
                </select>
              </label>
              <label>
                Platform (utm_source)
                <select value={utmSource} onChange={(e) => setUtmSource(e.target.value)}>
                  <option value="facebook">Facebook / Meta</option>
                  <option value="instagram">Instagram</option>
                  <option value="youtube">YouTube</option>
                  <option value="google">Google Ads</option>
                  <option value="x">X (Twitter)</option>
                  <option value="reddit">Reddit / Community</option>
                </select>
              </label>
              <label>
                Medium (utm_medium)
                <input value={utmMedium} onChange={(e) => setUtmMedium(e.target.value)} />
              </label>
              <label>
                Campaign Name
                <input value={utmCampaign} onChange={(e) => setUtmCampaign(e.target.value)} />
              </label>
            </div>
            <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: "#121110", border: "1px solid rgba(255,255,255,.12)", wordBreak: "break-all", fontSize: 13, color: "#8ce0a3" }}>
              {generatedUtm}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
