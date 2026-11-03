-- Cook Out Menu Platform — canonical schema (state after migrations 0001–0014)
--
-- SOURCE OF TRUTH: the versioned migrations in db/migrations/.
-- This file is a single-file snapshot of their combined result, for local
-- bootstrapping and review. It must never drift from the migrations: if you
-- change the schema, add a migration first, then update this file.
--
-- Tables are ordered so every foreign key target is created first.
PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------------
-- Menu catalog
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS menu_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS menu_items (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES menu_categories(id),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  last_checked TEXT,
  image_url TEXT,
  image_alt TEXT,
  price_text TEXT,
  featured INTEGER NOT NULL DEFAULT 0
);

-- ---------------------------------------------------------------------------
-- Sources, locations
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS price_sources (
  id TEXT PRIMARY KEY,
  source_type TEXT NOT NULL,
  source_name TEXT NOT NULL,
  url TEXT,
  captured_at TEXT NOT NULL,
  reliability_level TEXT NOT NULL,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS locations (
  id TEXT PRIMARY KEY,
  state_name TEXT NOT NULL,
  state_code TEXT,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  source_id TEXT REFERENCES price_sources(id),
  last_checked TEXT
);

CREATE TABLE IF NOT EXISTS location_hours (
  id TEXT PRIMARY KEY,
  location_id TEXT NOT NULL REFERENCES locations(id),
  day_of_week INTEGER NOT NULL CHECK(day_of_week BETWEEN 0 AND 6),
  opens_at TEXT,
  closes_at TEXT,
  notes TEXT,
  source_id TEXT REFERENCES price_sources(id),
  last_checked TEXT
);

-- ---------------------------------------------------------------------------
-- Nutrition
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nutrition (
  id TEXT PRIMARY KEY,
  menu_item_id TEXT NOT NULL REFERENCES menu_items(id),
  serving_size TEXT,
  calories REAL,
  total_fat_g REAL,
  saturated_fat_g REAL,
  trans_fat_g REAL,
  cholesterol_mg REAL,
  sodium_mg REAL,
  carbs_g REAL,
  fiber_g REAL,
  sugar_g REAL,
  protein_g REAL,
  source_id TEXT REFERENCES price_sources(id),
  captured_at TEXT NOT NULL,
  verified_at TEXT
);

-- Retains nutrition rows removed from publication because they had no source
-- (migration 0011). Audit trail instead of a silent delete.
CREATE TABLE IF NOT EXISTS nutrition_quarantine (
  id TEXT PRIMARY KEY,
  menu_item_id TEXT,
  serving_size TEXT,
  calories REAL,
  total_fat_g REAL,
  saturated_fat_g REAL,
  trans_fat_g REAL,
  cholesterol_mg REAL,
  sodium_mg REAL,
  carbs_g REAL,
  fiber_g REAL,
  sugar_g REAL,
  protein_g REAL,
  source_id TEXT,
  captured_at TEXT,
  verified_at TEXT,
  quarantined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reason TEXT
);

-- ---------------------------------------------------------------------------
-- Prices
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS prices (
  id TEXT PRIMARY KEY,
  menu_item_id TEXT NOT NULL REFERENCES menu_items(id),
  location_id TEXT NOT NULL REFERENCES locations(id),
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  source_id TEXT REFERENCES price_sources(id),
  captured_at TEXT NOT NULL,
  verified_at TEXT,
  confidence TEXT NOT NULL DEFAULT 'low',
  status TEXT NOT NULL DEFAULT 'unverified',
  notes TEXT
);

CREATE TABLE IF NOT EXISTS price_history (
  id TEXT PRIMARY KEY,
  menu_item_id TEXT NOT NULL REFERENCES menu_items(id),
  location_id TEXT NOT NULL REFERENCES locations(id),
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  effective_at TEXT NOT NULL,
  source_id TEXT REFERENCES price_sources(id),
  status TEXT NOT NULL DEFAULT 'unverified'
);

-- ---------------------------------------------------------------------------
-- Admin, content, settings, audit
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'editor',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS review_queue (
  id TEXT PRIMARY KEY,
  review_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  title TEXT NOT NULL,
  source_id TEXT,
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status TEXT NOT NULL DEFAULT 'pending',
  reviewer_id TEXT,
  reviewed_at TEXT,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  before_json TEXT,
  after_json TEXT,
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admin_accounts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'owner',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL,
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL REFERENCES admin_accounts(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_email_verifications (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  verified_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cms_pages (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  content TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  seo_title TEXT,
  seo_description TEXT,
  canonical_url TEXT,
  robots TEXT DEFAULT 'index,follow',
  schema_json TEXT,
  og_title TEXT,
  og_description TEXT,
  og_image TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cms_articles (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT,
  content TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  seo_title TEXT,
  seo_description TEXT,
  canonical_url TEXT,
  robots TEXT DEFAULT 'index,follow',
  schema_json TEXT,
  og_title TEXT,
  og_description TEXT,
  og_image TEXT,
  author_name TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  url TEXT NOT NULL,
  alt_text TEXT,
  mime_type TEXT,
  width INTEGER,
  height INTEGER,
  source_url TEXT,
  source_name TEXT,
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS seo_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- ---------------------------------------------------------------------------
-- Public submissions and moderation (migration 0013)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  page TEXT NOT NULL,
  message TEXT NOT NULL,
  source_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  ip_hash TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL,
  reviewed_at TEXT,
  reviewer_id TEXT,
  review_notes TEXT
);

-- ---------------------------------------------------------------------------
-- Abuse protection (migration 0010)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key, window_start)
);

-- ---------------------------------------------------------------------------
-- Indexes (0001 + 0002 + 0003 + 0006 + 0007 + 0010)
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(category_id);
CREATE INDEX IF NOT EXISTS idx_nutrition_item ON nutrition(menu_item_id);
CREATE INDEX IF NOT EXISTS idx_locations_state_city ON locations(state_name, city);
CREATE INDEX IF NOT EXISTS idx_prices_item_location ON prices(menu_item_id, location_id);
CREATE INDEX IF NOT EXISTS idx_prices_status ON prices(status);
CREATE INDEX IF NOT EXISTS idx_price_history_lookup ON price_history(menu_item_id, location_id, effective_at);
CREATE INDEX IF NOT EXISTS idx_review_status ON review_queue(status, submitted_at);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity_type, entity_id, created_at);
CREATE INDEX IF NOT EXISTS idx_menu_items_slug ON menu_items(slug);
CREATE INDEX IF NOT EXISTS idx_sources_type ON price_sources(source_type);
CREATE INDEX IF NOT EXISTS idx_prices_verified ON prices(status, verified_at);
CREATE INDEX IF NOT EXISTS idx_locations_status ON locations(status);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin ON admin_sessions(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON admin_audit_log(created_at);
CREATE INDEX IF NOT EXISTS idx_admin_email_verifications_email ON admin_email_verifications(email, created_at);
CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits(window_start);
CREATE INDEX IF NOT EXISTS idx_location_hours_location ON location_hours(location_id, day_of_week);
CREATE UNIQUE INDEX IF NOT EXISTS idx_location_hours_unique ON location_hours(location_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status, created_at);
CREATE INDEX IF NOT EXISTS idx_submissions_ip ON submissions(ip_hash, created_at);
