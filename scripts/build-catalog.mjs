// Runs before `dev`, `build` and `test`.
// 1. Reads and checks the editable catalog in /catalog
// 2. Draws placeholder dish images into /public/dishes
// 3. Writes the compact catalog the site uses (src/generated/catalog.json)
// 4. Prepares fonts: woff2 for browsers (public/fonts), ttf for the server image renderer (assets/fonts)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { drawDish } from "./dish-art.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
const fail = (msg) => {
  console.error("\nCatalog problem: " + msg + "\n");
  process.exit(1);
};

// Only reviewed dishes are publishable. For local preview, unreviewed drafts can be
// included by setting CATALOG_INCLUDE_UNREVIEWED=true (see .env.local).
function envFlag(name) {
  if (process.env[name] !== undefined) return process.env[name] === "true";
  for (const file of [".env.local", ".env"]) {
    const p = path.join(root, file);
    if (!fs.existsSync(p)) continue;
    const m = fs.readFileSync(p, "utf8").match(new RegExp("^" + name + "=(.*)$", "m"));
    if (m) return m[1].trim() === "true";
  }
  return false;
}
const includeUnreviewed = envFlag("CATALOG_INCLUDE_UNREVIEWED");
// Only for making sample pictures: shows "hidden" countries, with drawn stand-ins for missing photos.
// Never set this in .env.local or on the live site.
const previewHidden = envFlag("CATALOG_PREVIEW_HIDDEN");

const cats = read("catalog/categories.json");
const subIds = new Set(cats.subcategories.map((s) => s.id));
const catIds = new Set(cats.categories.map((c) => c.id));
for (const c of cats.categories)
  if (!["published", "hidden", "draft"].includes(c.status)) fail(`categories.json → "${c.id}": status must be "published", "hidden" or "draft"`);
// The switch: a category is on the site only when its status is "published".
// A country stays "hidden" until its owner says all its photos are in.
const visibleCats = new Set(cats.categories.filter((c) => c.status === "published" || (previewHidden && c.status === "hidden")).map((c) => c.id));

// Places on the local-food map. A dish in a "region" category (আঞ্চলিক খাবার) names one in "district".
const districts = read("catalog/districts.json").districts;
const districtIds = new Set(districts.map((d) => d.id));
const regionCats = new Set(cats.categories.filter((c) => c.kind === "region").map((c) => c.id));
const DIVISIONS = ["dhaka", "chattogram", "rajshahi", "khulna", "barishal", "sylhet", "rangpur", "mymensingh"];
for (const d of districts)
  if (!d.id || !d.bn || !d.en || !DIVISIONS.includes(d.division) || typeof d.lat !== "number" || typeof d.lon !== "number")
    fail(`districts.json → "${d.id}": needs id, bn, en, a division (${DIVISIONS.join(", ")}) and lat/lon numbers`);
// Categories whose dishes may appear with a drawn stand-in while their photo is missing.
const standInCats = new Set(cats.categories.filter((c) => c.standIns).map((c) => c.id));

const dishDir = path.join(root, "catalog", "dishes");
const all = [];
for (const file of fs.readdirSync(dishDir).filter((f) => f.endsWith(".json")).sort()) {
  const data = read(path.join("catalog", "dishes", file));
  for (const d of data.dishes) all.push({ ...d, _file: file });
}

const seen = new Set();
const seenNo = new Map();
for (const d of all) {
  const where = `${d._file} → "${d.id}"`;
  if (!d.id || !/^[a-z0-9-]+$/.test(d.id)) fail(`${where}: id must use only a-z, 0-9 and hyphens`);
  if (seen.has(d.id)) fail(`${where}: this id is used twice. Each dish needs one record.`);
  seen.add(d.id);
  // photoNo: the dish's permanent number in DISH-PHOTO-PROMPTS.md. Never change it; a new dish takes the next free number.
  if (!Number.isInteger(d.photoNo) || d.photoNo < 1) fail(`${where}: needs "photoNo", a whole number (the next free number for a new dish)`);
  if (seenNo.has(d.photoNo)) fail(`${where}: photoNo ${d.photoNo} is already used by "${seenNo.get(d.photoNo)}"`);
  seenNo.set(d.photoNo, d.id);
  if (!d.name?.bn || !d.name?.en) fail(`${where}: needs both name.bn and name.en`);
  if (!subIds.has(d.subcategory)) fail(`${where}: unknown subcategory "${d.subcategory}"`);
  if (!Array.isArray(d.categories) || d.categories.length === 0) fail(`${where}: needs at least one category`);
  for (const c of d.categories) if (!catIds.has(c)) fail(`${where}: unknown category "${c}"`);
  if (!d.image?.asset) fail(`${where}: needs image.asset`);
  if (!d.rights?.status) fail(`${where}: needs rights.status`);
  if (!["reviewed", "needs_review"].includes(d.review?.status)) fail(`${where}: review.status must be "reviewed" or "needs_review"`);
  if (d.district !== undefined && !districtIds.has(d.district)) fail(`${where}: unknown district "${d.district}" (add it to catalog/districts.json)`);
  if (d.categories.some((c) => regionCats.has(c)) && !d.district) fail(`${where}: a local-food dish needs a "district" from catalog/districts.json`);
}

// ---- images
const pub = path.join(root, "public");
fs.mkdirSync(path.join(pub, "dishes"), { recursive: true });
let drawn = 0;
// A dish is on the site only when at least one of its categories is switched on ("published").
const isOn = (d) => d.categories.some((c) => visibleCats.has(c));
const off = new Set(all.filter((d) => !isOn(d)).map((d) => d.id));
// A switched-on country must have every photo, or its total would be too small.
const missingPhotos = [];
const stand = path.join(pub, "dishes", "preview");
fs.rmSync(stand, { recursive: true, force: true });
const standIn = new Map();
for (const d of all) {
  const target = path.join(pub, d.image.asset);
  if (off.has(d.id)) continue;
  if (d.rights.status === "awaiting-photo") {
    if (fs.existsSync(target)) continue;
    if (previewHidden || d.categories.some((c) => visibleCats.has(c) && standInCats.has(c))) {
      // a simple drawn dish in the dish's own vessel, until the photo is imported
      // (sample pictures of hidden countries, and categories marked "standIns": true)
      fs.mkdirSync(stand, { recursive: true });
      const h = [...d.id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
      const tones = ["#C8873A", "#B4472C", "#D9A441", "#7E9B3C", "#A0522D", "#E3C27A", "#8C3B2A", "#5E8C4A"];
      const vessel = { plate: "plate", bowl: "bowl", clay: "clay", glass: "glass", cup: "cup", leaf: "leaf" }[d.image.vessel] ?? "plate";
      const recipe = vessel === "glass" || vessel === "cup" ? [vessel, ["l", tones[h % 8]]] : [vessel, ["l", tones[h % 8], tones[(h >>> 3) % 8]], ["chunk", 3 + (h % 4), tones[(h >>> 6) % 8]], ["herb", 14, "#3E7D2F"]];
      fs.writeFileSync(path.join(stand, d.id + ".svg"), drawDish(d.id, recipe));
      standIn.set(d.id, `dishes/preview/${d.id}.svg`);
    } else missingPhotos.push(d);
  } else if (d.image.placeholderRecipe && d.rights.status === "placeholder") {
    fs.writeFileSync(target, drawDish(d.id, d.image.placeholderRecipe));
    drawn++;
  } else if (!fs.existsSync(target)) {
    fail(`${d._file} → "${d.id}": image file public/${d.image.asset} is missing`);
  }
}

if (missingPhotos.length) {
  const byCat = new Map();
  for (const d of missingPhotos) for (const c of d.categories.filter((c) => visibleCats.has(c))) byCat.set(c, [...(byCat.get(c) ?? []), `${d.photoNo} ${d.id}`]);
  fail(
    "these switched-on categories still have dishes without a photo:\n" +
      [...byCat].map(([c, l]) => `  ${c} (${l.length} missing): ${l.join(", ")}`).join("\n") +
      `\nImport the photos (npm run import-photos), or set the category's "status" back to "hidden" in catalog/categories.json.`
  );
}

// ---- compact catalog
const subOrder = new Map(cats.subcategories.map((s, i) => [s.id, i]));
const publishable = all.filter((d) => !off.has(d.id) && (d.review.status === "reviewed" || includeUnreviewed));
publishable.sort((a, b) => subOrder.get(a.subcategory) - subOrder.get(b.subcategory) || b.popular - a.popular || a.id.localeCompare(b.id));
// "?v=…" changes whenever the image file changes, so browsers never show an old copy of a replaced photo
const stamp = (rel) => {
  try {
    const s = fs.statSync(path.join(pub, rel));
    return `/${rel}?v=${(Math.round(s.mtimeMs / 1000) % 1e6).toString(36)}${(s.size % 1296).toString(36)}`;
  } catch {
    return "/" + rel;
  }
};
const dishes = publishable.map((d) => ({
  id: d.id,
  bn: d.name.bn,
  en: d.name.en,
  al: d.aliases ?? [],
  sub: d.subcategory,
  cats: d.categories,
  occ: d.occasions ?? [],
  pop: d.popular ?? 0,
  img: standIn.has(d.id) ? "/" + standIn.get(d.id) : stamp(d.image.asset),
  // small on-screen version, when the photo import made one
  th: standIn.has(d.id) ? "/" + standIn.get(d.id) : fs.existsSync(path.join(pub, "photos", "thumb", d.id + ".webp")) && d.image.asset.startsWith("photos/") ? stamp(`photos/thumb/${d.id}.webp`) : stamp(d.image.asset),
  rv: d.review.status === "reviewed",
  ...(d.district ? { dt: d.district } : {}),
}));
// map positions of the districts, in the drawing units of src/lib/plate/bd-map.json
const map = read("src/lib/plate/bd-map.json");
const usedDistricts = new Set(dishes.map((d) => d.dt).filter(Boolean));
const places = districts
  .filter((d) => usedDistricts.has(d.id))
  .map((d) => ({ id: d.id, bn: d.bn, en: d.en, div: d.division, x: Math.round((d.lon - map.proj.lon0) * map.proj.kx * map.proj.scale), y: Math.round((map.proj.lat0 - d.lat) * map.proj.scale) }));
// "pool" categories are not albums: their dishes only appear in Today's Special, Party, Treat and Favourites
const categories = cats.categories
  .filter((c) => c.kind !== "pool" && visibleCats.has(c.id) && dishes.some((d) => d.cats.includes(c.id)))
  .map((c) => ({ id: c.id, kind: c.kind, bn: c.name.bn, en: c.name.en, blurbBn: c.blurb?.bn ?? "", blurbEn: c.blurb?.en ?? "", cc: c.country ?? "", sbn: c.short?.bn ?? c.name.bn, sen: c.short?.en ?? c.name.en }));
const usedSubs = new Set(dishes.map((d) => d.sub));
const subcategories = cats.subcategories.filter((s) => usedSubs.has(s.id)).map((s) => ({ id: s.id, bn: s.name.bn, en: s.name.en }));

fs.mkdirSync(path.join(root, "src", "generated"), { recursive: true });
fs.writeFileSync(
  path.join(root, "src", "generated", "catalog.json"),
  JSON.stringify({ draft: dishes.some((d) => !d.rv), placeholders: dishes.some((d) => d.img.includes(".svg")), categories, subcategories, dishes, places })
);

// ---- fonts
// Browsers get small woff2 files split by script. The server image renderer needs ONE complete
// font file per weight: with split files it shapes Bangla letter by letter and breaks conjuncts.
fs.mkdirSync(path.join(pub, "fonts"), { recursive: true });
const ttfDir = path.join(root, "assets", "fonts");
fs.rmSync(ttfDir, { recursive: true, force: true });
fs.mkdirSync(ttfDir, { recursive: true });
for (const [pkg, weights] of [["noto-serif-bengali", [700]], ["noto-sans-bengali", [400, 700]]]) {
  for (const w of weights) {
    for (const subset of ["bengali", "latin"]) {
      const base = `${pkg}-${subset}-${w}-normal`;
      fs.copyFileSync(path.join(root, "node_modules", "@fontsource", pkg, "files", base + ".woff2"), path.join(pub, "fonts", base + ".woff2"));
    }
  }
}
for (const [pkg, dir, file] of [
  ["noto-serif-bengali", "700Bold", "NotoSerifBengali_700Bold.ttf"],
  ["noto-sans-bengali", "400Regular", "NotoSansBengali_400Regular.ttf"],
  ["noto-sans-bengali", "700Bold", "NotoSansBengali_700Bold.ttf"],
]) {
  fs.copyFileSync(path.join(root, "node_modules", "@expo-google-fonts", pkg, dir, file), path.join(ttfDir, file));
}
console.log(
  `Catalog OK: ${all.length} dishes in files, ${dishes.length} shown on site` +
    (includeUnreviewed ? " (including unreviewed drafts: preview mode)" : " (reviewed only)") +
    `, ${categories.length} categories, ${drawn} placeholder images drawn.` +
    (off.size ? ` ${off.size} dishes are in hidden categories (${cats.categories.filter((c) => c.status === "hidden" && !visibleCats.has(c.id)).map((c) => c.id).join(", ")}).` : "") +
    (previewHidden ? ` PREVIEW: hidden countries shown with ${standIn.size} drawn stand-ins. Not for the live site.` : standIn.size ? ` ${standIn.size} dishes still wait for a photo and show a drawn stand-in.` : "")
);
