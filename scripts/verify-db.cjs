#!/usr/bin/env node
/**
 * Schema/migration drift guard.
 *
 * Runs entirely against in-memory SQLite (node:sqlite, Node >= 22.5):
 *   1. applies every migration in db/migrations in filename order,
 *   2. builds a second database from db/schema.sql + db/seed.sql,
 *   3. asserts both produce the same tables and columns,
 *   4. asserts migration 0011's quarantine rules behave correctly.
 *
 * Run with: npm run verify:db
 */
const { DatabaseSync } = require("node:sqlite");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const fresh = () => {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  return db;
};
const one = (db, sql) => Object.values(db.prepare(sql).get())[0];
const list = (db, sql) => db.prepare(sql).all().map((row) => Object.values(row)[0]);

let failures = 0;
function check(label, got, want) {
  const ok = String(got) === String(want);
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}` + (ok ? "" : `\n        got:  ${got}\n        want: ${want}`));
}

// --- 1. migration chain -----------------------------------------------------
const migrations = fs
  .readdirSync(path.join(root, "db/migrations"))
  .filter((f) => f.endsWith(".sql"))
  .sort();

const migrated = fresh();
for (const file of migrations) {
  try {
    migrated.exec(read(`db/migrations/${file}`));
  } catch (error) {
    console.error(`FAIL  migration ${file} did not apply: ${error.message}`);
    process.exit(1);
  }
}
console.log(`PASS  applied ${migrations.length} migrations (${migrations[0]} … ${migrations[migrations.length - 1]})`);

// --- 2. schema.sql + seed.sql ----------------------------------------------
const fromSchema = fresh();
fromSchema.exec(read("db/schema.sql"));
fromSchema.exec(read("db/seed.sql"));

// --- 3. parity between the two bootstrap paths -----------------------------
const tablesOf = (db) => list(db, "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name");
const table = (db, name) =>
  list(db, `SELECT name FROM pragma_table_info('${name}')`).sort().join(",");

const migratedTables = tablesOf(migrated);
const schemaTables = tablesOf(fromSchema);
check("schema.sql table set matches migrations", schemaTables.join(","), migratedTables.join(","));

for (const name of migratedTables) {
  if (!schemaTables.includes(name)) continue;
  const a = table(migrated, name);
  const b = table(fromSchema, name);
  check(`columns of ${name} match`, b, a);
}

check("category count seeded", one(fromSchema, "SELECT COUNT(*) FROM menu_categories"), 11);
check("category sort order intact", one(fromSchema, "SELECT sort_order FROM menu_categories WHERE slug='milkshakes'"), 100);

// --- 4. quarantine behaviour (migration 0011) ------------------------------
const scenario = fresh();
scenario.exec(read("db/schema.sql"));
scenario.exec(read("db/migrations/0011_unsourced_data_quarantine.sql"));
scenario.exec(`
  INSERT INTO price_sources (id,source_type,source_name,captured_at,reliability_level)
    VALUES ('src1','official','Official source','2026-01-01','high');
  INSERT INTO menu_categories (id,name,slug,sort_order) VALUES ('cat-burgers','Burgers','burgers',10);
  INSERT INTO menu_items (id,category_id,name,slug,status,price_text) VALUES
    ('i1','cat-burgers','Banana Milkshake','banana-milkshake','active',NULL),
    ('i2','cat-burgers','Banana Shake','banana-shake','active','Approx. $3.99; location varies'),
    ('i3','cat-burgers','Caramel Shake','caramel-shake','active','Approx. $3.99');
  INSERT INTO nutrition (id,menu_item_id,calories,source_id,captured_at,verified_at) VALUES
    ('n1','i1',590,'src1','2026-01-01','2026-01-01'),
    ('n2','i3',630,NULL,'2026-01-01',NULL);
`);
scenario.exec(read("db/migrations/0011_unsourced_data_quarantine.sql"));

check("estimated price strings cleared", one(scenario, "SELECT COUNT(*) FROM menu_items WHERE price_text LIKE 'Approx.%'"), 0);
check("unsourced nutrition quarantined", one(scenario, "SELECT COUNT(*) FROM nutrition_quarantine WHERE reason='no source_id'"), 1);
check("unsourced nutrition unpublished", one(scenario, "SELECT COUNT(*) FROM nutrition WHERE id='n2'"), 0);
check("sourced nutrition preserved", one(scenario, "SELECT COUNT(*) FROM nutrition WHERE id='n1'"), 1);
check("duplicate archived only when keeper exists", one(scenario, "SELECT status FROM menu_items WHERE id='i2'"), "archived");
check("lone item is not archived", one(scenario, "SELECT status FROM menu_items WHERE id='i3'"), "active");

// --- 5. hours upsert (migration 0014) --------------------------------------
const hoursDb = fresh();
hoursDb.exec(read("db/schema.sql"));
hoursDb.exec(`
  INSERT INTO price_sources (id,source_type,source_name,captured_at,reliability_level)
    VALUES ('src1','official','Official source','2026-01-01','high');
  INSERT INTO locations (id,state_name,state_code,city,address,status,source_id,last_checked)
    VALUES ('loc1','North Carolina','NC','Charlotte','123 Main St','active','src1','2026-01-01');
`);
const upsertHours = `INSERT INTO location_hours (id,location_id,day_of_week,opens_at,closes_at,notes,source_id,last_checked)
  VALUES (?,?,?,?,?,?,?,?)
  ON CONFLICT(location_id,day_of_week) DO UPDATE SET
    opens_at=excluded.opens_at, closes_at=excluded.closes_at, notes=excluded.notes,
    source_id=excluded.source_id, last_checked=excluded.last_checked`;
hoursDb.prepare(upsertHours).run("h1", "loc1", 1, "10:00", "22:00", null, "src1", "2026-01-01");
hoursDb.prepare(upsertHours).run("h2", "loc1", 1, "11:00", "23:00", null, "src1", "2026-01-02");

check("hours upsert keeps one row per weekday", one(hoursDb, "SELECT COUNT(*) FROM location_hours WHERE location_id='loc1' AND day_of_week=1"), 1);
check("hours upsert updates the existing row", one(hoursDb, "SELECT opens_at FROM location_hours WHERE location_id='loc1' AND day_of_week=1"), "11:00");

console.log(failures === 0 ? "\nALL SCHEMA CHECKS PASSED" : `\n${failures} SCHEMA CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
