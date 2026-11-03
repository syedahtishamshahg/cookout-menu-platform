-- 0012: location_hours was declared in db/schema.sql but never created by any
-- migration, so databases built from the migration chain had no hours table.
-- This migration closes that gap; it is safe to run against existing databases.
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

CREATE INDEX IF NOT EXISTS idx_location_hours_location ON location_hours(location_id, day_of_week);
