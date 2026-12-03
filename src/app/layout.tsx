import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import AIAssistant from "@/components/ai-assistant";
import ThemeToggle from "@/components/theme-toggle";
import { SITE_URL } from "@/lib/seo";
import { fetchSiteSettings } from "@/lib/cms-db";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await fetchSiteSettings();
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: "Cook Out Menu & Prices | Nutrition, Locations & Tools",
      template: s.meta_title_template || "%s | Cook Out Menu",
    },
    description: s.meta_default_description,
    robots: { index: true, follow: true },
    verification: {
      google: s.google_verification_code || undefined,
      other: s.bing_verification_code ? { "msvalidate.01": s.bing_verification_code } : undefined,
    },
    openGraph: {
      type: "website",
      title: "Cook Out Menu & Prices",
      description: s.meta_default_description,
      siteName: "Cook Out Menu",
      url: SITE_URL + "/",
    },
    twitter: {
      card: "summary_large_image",
      title: "Cook Out Menu & Prices",
      description: s.meta_default_description,
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await fetchSiteSettings();
  const adsEnabled = s.ads_enabled === "true";

  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {adsEnabled && s.adsense_publisher_id && (
          <Script
            async
            strategy="afterInteractive"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(s.adsense_publisher_id)}`}
            crossOrigin="anonymous"
          />
        )}
        {adsEnabled && s.header_ad_code && (
          <div style={{ textAlign: "center" }} dangerouslySetInnerHTML={{ __html: s.header_ad_code }} />
        )}
        {children}
        {adsEnabled && s.footer_ad_code && (
          <div style={{ textAlign: "center" }} dangerouslySetInnerHTML={{ __html: s.footer_ad_code }} />
        )}
        <ThemeToggle />
        <AIAssistant />
      </body>
    </html>
  );
}
