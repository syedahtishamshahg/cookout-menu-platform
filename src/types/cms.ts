export type PageStatus = "draft" | "published" | "archived";

export type ComponentType =
  | "Hero"
  | "MenuGrid"
  | "AccordionFAQ"
  | "ReviewCards"
  | "TrustStrip"
  | "FeatureBlocks"
  | "RichText"
  | "CallToAction";

export interface NavigationItem {
  id: string;
  label: string;
  href: string;
  is_external?: boolean;
  sort_order: number;
}

export interface SiteSettings {
  site_name: string;
  site_tagline: string;
  site_logo_url: string;
  site_logo_alt: string;
  active_theme: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  background_color: string;
  font_heading: string;
  font_body: string;
  hero_kicker: string;
  hero_headline: string;
  hero_subheadline: string;
  hero_video_url: string;
  hero_poster_url: string;
  trust_bar_text: string;
  meta_title_template: string;
  meta_default_description: string;
  google_verification_code: string;
  bing_verification_code: string;
  robots_txt_allow_ai: string;
  adsense_publisher_id: string;
  ads_enabled: string;
  header_ad_code: string;
  in_menu_ad_code: string;
  footer_ad_code: string;
  delivery_affiliate_url: string;
  navbar_links: NavigationItem[];
  footer_links: NavigationItem[];
  header_scripts: string;
  footer_scripts: string;
}

export interface CmsPage {
  id: string;
  title: string;
  slug: string;
  status: PageStatus;
  layout_type: string;
  created_at: string;
  updated_at: string;
}

export interface PageSection {
  id: string;
  page_id: string;
  component_type: ComponentType;
  order_index: number;
  is_visible: boolean;
  custom_css_class?: string;
  data: Record<string, unknown>;
  style: Record<string, unknown>;
}

export interface SeoMetadataRecord {
  id: string;
  entity_type: "page" | "menu_item" | "category" | "global";
  entity_id: string;
  meta_title: string;
  meta_description: string;
  canonical_url: string;
  focus_keywords: string;
  robots_directives: string;
  og_title?: string;
  og_description?: string;
  og_image_url?: string;
  twitter_card?: "summary" | "summary_large_image";
  schema_type: "WebPage" | "Restaurant" | "Menu" | "MenuItem" | "FAQPage" | "Article";
  custom_schema_json?: string;
}

export interface RedirectRecord {
  id: string;
  source_path: string;
  destination_path: string;
  status_code: 301 | 302;
  is_active: boolean;
  hit_count: number;
}
