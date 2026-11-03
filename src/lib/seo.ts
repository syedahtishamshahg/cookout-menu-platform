// Optional build-time override, e.g. NEXT_PUBLIC_SITE_URL=https://example.com npm run build
const FALLBACK_SITE_URL = "https://cookout-menu-platform.syedahtishamshahg.workers.dev";

function configuredSiteUrl(): string | null {
  const value = typeof process !== "undefined" ? process.env?.NEXT_PUBLIC_SITE_URL : undefined;
  const trimmed = value?.trim();
  return trimmed ? trimmed.replace(/\/+$/, "") : null;
}

/** Single source of truth for the canonical origin used by metadata, sitemap and robots. */
export const SITE_URL = configuredSiteUrl() ?? FALLBACK_SITE_URL;
export const SITE_NAME = "Cook Out Menu";
export const SITE_DESCRIPTION =
  "Independent, unofficial Cook Out menu, nutrition, prices, locations and practical tools.";

export function absoluteUrl(path: string) {
  return new URL(path, SITE_URL).toString();
}

export function webPageJsonLd(name: string, path: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name,
    url: absoluteUrl(path),
    description,
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
  };
}
