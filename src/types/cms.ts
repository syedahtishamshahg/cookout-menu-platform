// ============================================================================
// COOK OUT ENTERPRISE CMS - STRICT TYPESCRIPT CONTRACTS (V8 EDGE RUNTIME)
// ============================================================================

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
  navbar_links: NavigationItem[];
  footer_links: NavigationItem[];
  header_scripts: string;
  footer_scripts: string;
}

export interface NavigationItem {
  id: string;
  label: string;
  href: string;
  is_external?: boolean;
  sort_order: number;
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
  data: ComponentDataPayload;
  style: ComponentStylePayload;
}

// ==================== ELEMENTOR COMPONENT DATA SCHEMAS ====================

export interface HeroComponentData {
  kicker: string;
  headline: string;
  subheadline: string;
  background_type: "video" | "image" | "gradient";
  video_url?: string;
  poster_image_url?: string;
  badge_list: string[];
  cta_primary_label: string;
  cta_primary_url: string;
  cta_secondary_label: string;
  cta_secondary_url: string;
}

export interface MenuGridComponentData {
  title: string;
  subtitle: string;
  category_filter: string; // 'all' or specific slug
  items_per_page: number;
  show_macros: boolean;
  show_pricing: boolean;
}

export interface AccordionFAQComponentData {
  heading: string;
  subheading?: string;
  items: Array<{
    id: string;
    question: string;
    answer: string;
  }>;
}

export interface TrustStripComponentData {
  items: Array<{
    id: string;
    icon: string;
    title: string;
    subtitle: string;
  }>;
}

export interface RichTextComponentData {
  html_content: string;
}

export type ComponentDataPayload =
  | HeroComponentData
  | MenuGridComponentData
  | AccordionFAQComponentData
  | TrustStripComponentData
  | RichTextComponentData
  | Record<string, unknown>;

export interface ComponentStylePayload {
  padding_top?: string;
  padding_bottom?: string;
  background_override?: string;
  text_align?: "left" | "center" | "right";
  border_bottom?: boolean;
}

// ==================== SEO & SCHEMA METADATA ====================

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

// ==================== 140+ MENU PRODUCT ENTITY ====================

export interface MenuProductRecord {
  id: string;
  category_id: string;
  category_name: string;
  category_slug: string;
  name: string;
  slug: string;
  description: string;
  price_min: number | null;
  price_max: number | null;
  price_text: string | null;
  calories: number | null;
  protein_g: number | null;
  sodium_mg: number | null;
  fat_g: number | null;
  carbs_g: number | null;
  image_url: string | null;
  image_alt: string | null;
  tray_eligible: boolean;
  tray_role: "main" | "side" | "drink" | "none";
  is_available: boolean;
  sort_order: number;
}

export interface RedirectRecord {
  id: string;
  source_path: string;
  destination_path: string;
  status_code: 301 | 302;
  is_active: boolean;
  hit_count: number;
}

export interface CodeInjectionRecord {
  id: string;
  provider_name: string;
  code_snippet: string;
  placement: "head" | "body_start" | "body_end";
  is_active: boolean;
}