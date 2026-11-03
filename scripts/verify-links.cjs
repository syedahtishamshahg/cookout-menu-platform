#!/usr/bin/env node
/**
 * Broken internal-link guard.
 *
 * Scans every `href="/..."` in src/ and every static path in the sitemap and
 * checks it against the routes that actually exist under src/app. This is the
 * regression test for the bug class we hit earlier: the homepage linked to
 * /methodology/ (and the sitemap advertised it) while no such route existed.
 *
 * Run with: npm run verify:links
 */
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const appDir = path.join(root, "src", "app");
const srcDir = path.join(root, "src");

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (/\.(tsx|ts)$/.test(entry.name)) acc.push(full);
  }
  return acc;
}

// Routes from page.tsx files, keeping [param] segments as wildcards.
const routeMatchers = walk(appDir)
  .map((file) => path.relative(appDir, file).replace(/\\/g, "/"))
  .filter((rel) => rel === "page.tsx" || rel.endsWith("/page.tsx"))
  .map((rel) => {
    const route = "/" + rel.replace(/page\.tsx$/, "").replace(/\/$/, "");
    const normalised = route === "/" ? "/" : route.replace(/\/$/, "");
    const pattern = normalised.replace(/\[[^\]]+\]/g, "[^/]+");
    return { route: normalised, re: new RegExp("^" + pattern + "$") };
  });

function routeExists(href) {
  const clean = href.split("?")[0].split("#")[0];
  const normalised = clean === "/" ? "/" : "/" + clean.replace(/^\/+|\/+$/g, "");
  return routeMatchers.some((matcher) => matcher.re.test(normalised));
}

let failures = 0;
function fail(message) {
  failures += 1;
  console.log("FAIL  " + message);
}

// --- 1. internal hrefs in source -------------------------------------------
const hrefPattern = /href=\{?"?(\/[^"'`#?\s]*)/g;
const checked = new Set();

for (const file of walk(srcDir)) {
  const text = fs.readFileSync(file, "utf8");
  const rel = path.relative(root, file).replace(/\\/g, "/");
  for (const match of text.matchAll(hrefPattern)) {
    const href = match[1];
    // Skip asset paths and bare fragments.
    if (href.startsWith("//") || href.startsWith("/_next")) continue;
    const key = href + "|" + rel;
    if (checked.has(key)) continue;
    checked.add(key);
    if (!routeExists(href)) fail(`${rel} links to ${href}, which has no route`);
  }
}

// --- 2. static paths advertised in the sitemap -----------------------------
const sitemapFile = path.join(appDir, "sitemap.ts");
const sitemapText = fs.readFileSync(sitemapFile, "utf8");
const staticBlock = sitemapText.match(/const staticPaths = \[([\s\S]*?)\];/);
if (!staticBlock) {
  fail("could not find staticPaths in src/app/sitemap.ts");
} else {
  for (const match of staticBlock[1].matchAll(/"(\/[^"]*)"/g)) {
    if (!routeExists(match[1])) fail(`sitemap advertises ${match[1]}, which has no route`);
  }
}

// --- 3. robots.ts must advertise a sitemap ---------------------------------
// The URL may be built from the SITE_URL constant, so only require the path.
const robotsText = fs.readFileSync(path.join(appDir, "robots.ts"), "utf8");
if (!/\/sitemap\.xml/.test(robotsText)) {
  fail("robots.ts does not point at /sitemap.xml");
}

console.log(
  failures === 0
    ? `ALL LINK CHECKS PASSED (${routeMatchers.length} routes, ${checked.size} hrefs)`
    : `${failures} LINK CHECK(S) FAILED`
);
process.exit(failures === 0 ? 0 : 1);
