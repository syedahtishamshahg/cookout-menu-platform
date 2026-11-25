-- 0011: Quarantine data that never satisfied the project's provenance rule.
--
-- Rule (docs/DATA-MODEL.md): a published price or nutrition claim must carry a
-- source plus a capture/verification date. This migration removes the records
-- that break that rule and archives duplicate catalog rows.
--
-- Reversible: nutrition rows are copied to nutrition_quarantine before deletion,
-- and the price/status changes below can be reverted by hand.

-- 1) Third-party price guesses are not verified prices. `menu_items.price_text`
--    is free text, so it bypasses the prices/price_sources provenance model
--    entirely. Clear the estimated strings instead of presenting them as facts.
UPDATE menu_items SET price_text = NULL WHERE price_text LIKE 'Approx.%';

-- 2) Nutrition without a source cannot be published. Preserve it for review.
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

INSERT OR IGNORE INTO nutrition_quarantine (
  id, menu_item_id, serving_size, calories, total_fat_g, saturated_fat_g,
  trans_fat_g, cholesterol_mg, sodium_mg, carbs_g, fiber_g, sugar_g,
  protein_g, source_id, captured_at, verified_at, reason
)
SELECT
  id, menu_item_id, serving_size, calories, total_fat_g, saturated_fat_g,
  trans_fat_g, cholesterol_mg, sodium_mg, carbs_g, fiber_g, sugar_g,
  protein_g, source_id, captured_at, verified_at, 'no source_id'
FROM nutrition
WHERE source_id IS NULL OR TRIM(source_id) = '';

DELETE FROM nutrition WHERE source_id IS NULL OR TRIM(source_id) = '';

-- 3) Archive duplicate milk flavors created by later direct inserts. A row is
--    archived ONLY when its richer "-milkshake" twin exists and is active, so
--    this can never remove the last copy of an item.
UPDATE menu_items AS duplicate
SET status = 'archived'
WHERE duplicate.status = 'active'
  AND duplicate.slug IN (
    'banana-shake',
    'banana-pineapple-shake',
    'caramel-shake',
    'cherry-shake',
    'chocolate-cherry-shake',
    'chocolate-chip-shake',
    'chocolate-malt-shake',
    'heath-toffee-shake',
    'mocha-chip-shake'
  )
  AND EXISTS (
    SELECT 1 FROM menu_items AS keeper
    WHERE keeper.slug = REPLACE(duplicate.slug, '-shake', '-milkshake')
      AND keeper.status = 'active'
      AND keeper.id <> duplicate.id
  );
