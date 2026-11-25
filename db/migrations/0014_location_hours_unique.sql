-- 0014: One hours row per location per weekday.
--
-- location_hours had no uniqueness constraint, so repeated saves would stack
-- duplicate schedules. The unique index makes hour entry an idempotent upsert.
-- The table is empty in every known environment, so this cannot fail on
-- pre-existing duplicates.
CREATE UNIQUE INDEX IF NOT EXISTS idx_location_hours_unique ON location_hours(location_id, day_of_week);
