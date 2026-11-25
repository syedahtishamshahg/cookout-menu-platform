-- ============================================================================
-- COOK OUT ENTERPRISE CMS & PAGE BUILDER - DATABASE SCHEMA (CLOUDFLARE D1)
-- ============================================================================

-- 1. GLOBAL SITE SETTINGS (Theme, Brand Colors, Global Scripts, Logo)
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- 2. DYNAMIC PAGES REGISTRY (Like WordPress Pages / Posts)
CREATE TABLE IF NOT EXISTS cms_pages (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('draft', 'published', 'archived')) DEFAULT 'draft',
  layout_type TEXT NOT NULL DEFAULT 'default',
  created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- 3. ELEMENTOR-STYLE PAGE SECTIONS (Modular Re-orderable Layout Blocks)
CREATE TABLE IF NOT EXISTS cms_page_sections (
  id TEXT PRIMARY KEY NOT NULL,
  page_id TEXT NOT NULL REFERENCES cms_pages(id) ON DELETE CASCADE,
  component_type TEXT NOT NULL CHECK(component_type IN (
    'Hero', 
    'MenuGrid', 
    'AccordionFAQ', 
    'ReviewCards', 
    'TrustStrip', 
    'FeatureBlocks', 
    'RichText', 
    'CallToAction'
  )),
  order_index INTEGER NOT NULL DEFAULT 0,
  is_visible INTEGER NOT NULL DEFAULT 1,
  custom_css_class TEXT,
  created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- 4. SECTION COMPONENT DATA (Raw JSON Props mapped to Sections)
CREATE TABLE IF NOT EXISTS cms_component_data (
  id TEXT PRIMARY KEY NOT NULL,
  section_id TEXT UNIQUE NOT NULL REFERENCES cms_page_sections(id) ON DELETE CASCADE,
  data_json TEXT NOT NULL DEFAULT '{}',
  style_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- 5. DEEP SEO, AEO, GEO & SOCIAL METADATA (RankMath / Yoast Quality)
CREATE TABLE IF NOT EXISTS cms_seo_metadata (
  id TEXT PRIMARY KEY NOT NULL,
  entity_type TEXT NOT NULL CHECK(entity_type IN ('page', 'menu_item', 'category', 'global')),
  entity_id TEXT NOT NULL,
  meta_title TEXT,
  meta_description TEXT,
  canonical_url TEXT,
  focus_keywords TEXT,
  robots_directives TEXT DEFAULT 'index,follow',
  og_title TEXT,
  og_description TEXT,
  og_image_url TEXT,
  twitter_card TEXT DEFAULT 'summary_large_image',
  schema_type TEXT DEFAULT 'WebPage',
  custom_schema_json TEXT,
  updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  UNIQUE(entity_type, entity_id)
);

-- 6. FULL 140+ COOK OUT MENU PRODUCTS (Granular Nutritional & Pricing Layer)
CREATE TABLE IF NOT EXISTS menu_products (
  id TEXT PRIMARY KEY NOT NULL,
  category_id TEXT NOT NULL,
  category_name TEXT NOT NULL,
  category_slug TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  price_min REAL,
  price_max REAL,
  price_text TEXT,
  calories INTEGER,
  protein_g INTEGER,
  sodium_mg INTEGER,
  fat_g REAL,
  carbs_g REAL,
  image_url TEXT,
  image_alt TEXT,
  tray_eligible INTEGER NOT NULL DEFAULT 0,
  tray_role TEXT CHECK(tray_role IN ('main', 'side', 'drink', 'none')) DEFAULT 'none',
  is_available INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- 7. 301 / 302 REDIRECTS ENGINE (Zero 404s Architecture)
CREATE TABLE IF NOT EXISTS cms_redirects (
  id TEXT PRIMARY KEY NOT NULL,
  source_path TEXT UNIQUE NOT NULL,
  destination_path TEXT NOT NULL,
  status_code INTEGER NOT NULL CHECK(status_code IN (301, 302)) DEFAULT 301,
  is_active INTEGER NOT NULL DEFAULT 1,
  hit_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- 8. THIRD-PARTY TRACKING & MONETIZATION CODE INJECTIONS
CREATE TABLE IF NOT EXISTS cms_code_injections (
  id TEXT PRIMARY KEY NOT NULL,
  provider_name TEXT NOT NULL,
  code_snippet TEXT NOT NULL,
  placement TEXT NOT NULL CHECK(placement IN ('head', 'body_start', 'body_end')),
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
);

-- 9. PERFORMANCE INDEXES (Edge Query Optimization)
CREATE INDEX IF NOT EXISTS idx_cms_pages_slug ON cms_pages(slug);
CREATE INDEX IF NOT EXISTS idx_page_sections_page_order ON cms_page_sections(page_id, order_index);
CREATE INDEX IF NOT EXISTS idx_seo_entity ON cms_seo_metadata(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_menu_products_slug ON menu_products(slug);
CREATE INDEX IF NOT EXISTS idx_menu_products_category ON menu_products(category_slug, sort_order);
CREATE INDEX IF NOT EXISTS idx_redirects_source ON cms_redirects(source_path);