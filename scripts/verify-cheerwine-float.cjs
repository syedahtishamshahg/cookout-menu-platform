#!/usr/bin/env node
/* Regression for the one manufacturer portion, using only local code and fake D1.
 * Run: node scripts/verify-cheerwine-float.cjs
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
const modules = new Map();
let hookIndex = 0;
let state = [];
const reactHooks = {
  useState(initial) {
    const index = hookIndex++;
    if (state[index] === undefined) state[index] = initial;
    return [state[index], value => { state[index] = value; }];
  },
  useMemo(factory) { return factory(); },
};
let defaultDb;
const dbMock = { getDatabase(env) {
  if (!env?.DB && !defaultDb) throw new Error("No local binding");
  return env?.DB ?? defaultDb;
}};
function load(file) {
  const absolute = path.resolve(root, file);
  if (modules.has(absolute)) return modules.get(absolute).exports;
  const mod = { exports: {} };
  modules.set(absolute, mod);
  const code = ts.transpileModule(fs.readFileSync(absolute, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022, esModuleInterop: true,
    },
    fileName: absolute,
  }).outputText;
  function localRequire(spec) {
    if (spec === "@/lib/db") return dbMock;
    if (spec === "react") return reactHooks;
    if (spec === "next/link") return () => null;
    if (spec === "next/navigation") return { notFound() { throw new Error("Unexpected notFound"); } };
    if (spec.startsWith("@/")) return load("src/" + spec.slice(2) + ".ts");
    if (spec.startsWith(".")) return load(path.resolve(path.dirname(absolute), spec + ".ts"));
    return require(spec);
  }
  new Function("require", "module", "exports", code)(localRequire, mod, mod.exports);
  return mod.exports;
}

function elements(node, type) {
  if (Array.isArray(node)) return node.flatMap(child => elements(child, type));
  if (!node || typeof node !== "object") return [];
  return [...(node.type === type ? [node] : []), ...elements(node.props?.children, type)];
}
function textOf(node) {
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (typeof node === "string" || typeof node === "number") return String(node);
  return node && typeof node === "object" ? textOf(node.props?.children) : "";
}

async function main() {
  const { cheerwineFloat } = load("src/lib/cheerwine-float.ts");
  const { menuItems } = load("src/lib/menu.ts");
  const { getNutritionForItem, listItemsByCategory, listNutrition } = load("src/lib/repository.ts");
  const expected = { calories: 401, protein_g: 10, sodium_mg: 303 };
  const catalog = menuItems.find(item => item.slug === "cheerwine-float");
  assert.deepEqual(catalog.nutrition, expected);
  assert.equal(cheerwineFloat.servingSize, "16 fl oz (454 g)");
  assert.equal(menuItems.find(i => i.slug === "coke-float").nutrition.calories, 380);
  console.log("PASS catalog reference and unrelated Coke Float unchanged");

  const makeDb = () => ({
    prepare(query) {
      if (query.includes("FROM prices p")) return { bind: () => ({ all: async () => ({ results: [] }) }) };
      if (query.includes("FROM menu_items mi")) return {
        all: async () => ({ results: [{
          id: "custom-float", slug: "cheerwine-float", name: "Cheerwine Float",
          category_id: "cat-drinks", category_slug: "drinks", category_name: "Drinks",
          status: "active", description: null, last_checked: null, image_url: null, image_alt: null, price_text: null,
        }] }),
      };
      if (query.includes("FROM nutrition n")) return {
        bind: (id) => ({
          all: async () => ({ results: [{ menu_item_id: id, serving_size: "32 fl oz",
            calories: 999, protein_g: 1, sodium_mg: 2 }] }),
        }),
      };
      throw new Error("Unexpected query");
    },
  });
  for (const [env, id, slug] of [
    [undefined, "master-cheerwine-float", undefined],
    [undefined, "item-cheerwine-float", undefined],
    [{ DB: { prepare() { throw new Error("Database unavailable"); } } }, "item-cheerwine-float", "cheerwine-float"],
    [{ DB: makeDb() }, "custom-float", "cheerwine-float"],
  ]) {
    const row = await getNutritionForItem(env, id, slug);
    assert.equal(row.calories, expected.calories);
    assert.equal(row.protein_g, expected.protein_g);
    assert.equal(row.sodium_mg, expected.sodium_mg);
    assert.equal(row.serving_size, cheerwineFloat.servingSize);
    assert.equal(row.source_url, cheerwineFloat.sourceUrl);
  }
  const other = await getNutritionForItem({ DB: makeDb() }, "other-id", "coke-float");
  assert.equal(other.calories, 999);
  assert.equal(other.source_url, undefined);
  const category = await listItemsByCategory({ DB: makeDb() }, "drinks");
  const catFloat = category.find(i => i.slug === "cheerwine-float");
  assert.equal(catFloat.calories, 401);
  assert.equal(catFloat.serving_size, cheerwineFloat.servingSize);
  const nutrition = await listNutrition({ DB: makeDb() });
  assert.equal(nutrition.find(i => i.slug === "cheerwine-float").calories, 401);
  console.log("PASS local repository: missing/failed D1, custom ID, conflicting portion, and unchanged unrelated lookup");

  // Exercise the actual async page component with a disposable D1 fixture.
  defaultDb = makeDb();
  const ItemPage = load("src/app/menu/[slug]/page.tsx").default;
  const itemTree = await ItemPage({ params: Promise.resolve({ slug: "cheerwine-float" }) });
  assert.match(textOf(itemTree), /401 calories/);
  assert.match(textOf(itemTree), /10g protein/);
  assert.match(textOf(itemTree), /303mg sodium/);
  assert.match(textOf(itemTree), /16 fl oz \(454 g\)/);
  assert.ok(elements(itemTree, "a").some(a => a.props.href === cheerwineFloat.sourceUrl));
  assert.doesNotMatch(textOf(itemTree), /Data is served from the site.s D1 database/);
  const schema = elements(itemTree, "script")
    .map(e => JSON.parse(e.props.dangerouslySetInnerHTML.__html))
    .find(o => o["@type"] === "NutritionInformation");
  assert.equal(schema.calories, "401 calories");
  assert.equal(schema.proteinContent, "10 g");
  assert.equal(schema.sodiumContent, "303 mg");
  assert.equal(schema.servingSize, cheerwineFloat.servingSize);
  const NutritionPage = load("src/app/nutrition/page.tsx").default;
  const nutritionTree = await NutritionPage();
  const floatRow = elements(nutritionTree, "tr").find(tr => textOf(tr).includes("Cheerwine Float"));
  assert.match(textOf(floatRow), /Cheerwine Float \(16 fl oz \(454 g\)\)/);
  assert.match(textOf(floatRow), /40110g303mg/);
  assert.ok(elements(floatRow, "a").some(a => a.props.href === cheerwineFloat.sourceUrl));
  defaultDb = undefined;
  console.log("PASS item and nutrition pages: rendered source/portion, consistent values and JSON-LD");

  const TrayBuilder = load("src/app/tools/tray-builder/page.tsx").default;
  const render = () => { hookIndex = 0; return TrayBuilder(); };
  let tree = render();
  let selects = elements(tree, "select");
  assert.equal(selects.length, 4);
  const option = elements(selects[3], "option").find(o => o.props.value === "cheerwine-float");
  assert.match(textOf(option), /16 fl oz \(454 g\).*401 cal/);
  selects[0].props.onChange({ target: { value: "big-double" } });
  selects[3].props.onChange({ target: { value: "cheerwine-float" } });
  tree = render();
  const totals = () => elements(tree, "strong").slice(-3).map(textOf);
  assert.deepEqual(totals(), ["712", "30g", "429mg"]);
  assert.ok(elements(tree, "a").some(a => a.props.href === cheerwineFloat.sourceUrl));
  elements(tree, "select")[3].props.onChange({ target: { value: "" } });
  tree = render();
  assert.deepEqual(totals(), ["311", "20g", "126mg"]);
  elements(tree, "button").find(b => textOf(b) === "Reset Tray").props.onClick();
  tree = render();
  assert.deepEqual(totals(), ["0", "0g", "0mg"]);
  console.log("PASS tray component: option, select/deselect, source link and reset");
}

main().catch(error => { console.error(error); process.exitCode = 1; });
