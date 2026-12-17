// Takes dish photos from a folder and puts them on the site.
// Run: npm run import-photos            (uses the default folder below)
//      npm run import-photos -- "D:\some\other\folder"
//
// A file is matched to a dish by its name: either the dish id ("kacchi-biryani.png")
// or its number in DISH-PHOTO-PROMPTS.md ("01.png").
//
// For each photo the script finds the plate or bowl against the plain background and
// crops tightly around it, so the vessel fills the circle it is shown in. It then saves
//   public/photos/<id>.jpg         640 px, used for downloads and share images
//   public/photos/thumb/<id>.webp  256 px, used on screen (small, for slow connections)
// and points the dish record in the catalog at the photo.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_FOLDER = "D:\\OneDrive\\Website_Social_Media\\My_Food_Album\\ChatGPT_images\\bangladeshi-food"; // other countries: pass their folder, e.g. ...\\ChatGPT_images\\thai-food
const folder = process.argv[2] || DEFAULT_FOLDER;
const FULL = 640, THUMB = 256;

if (!fs.existsSync(folder)) {
  console.error(`Folder not found: ${folder}`);
  process.exit(1);
}

/** Finds the square that tightly holds the vessel. Returns null when the background is not plain enough to tell. */
async function vesselBox(file, width, height, simple = false) {
  const N = 240;
  const { data } = await sharp(file).rotate().resize(N, N, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => [data[(y * N + x) * 3], data[(y * N + x) * 3 + 1], data[(y * N + x) * 3 + 2]];
  // background colour: median of the outer frame
  const frame = [];
  for (let i = 0; i < N; i++) for (const p of [px(i, 1), px(i, N - 2), px(1, i), px(N - 2, i)]) frame.push(p);
  const med = (k) => frame.map((p) => p[k]).sort((a, b) => a - b)[frame.length >> 1];
  const bg = [med(0), med(1), med(2)];
  const bgSum = bg[0] + bg[1] + bg[2];
  const fg = (x, y) => {
    const p = px(x, y);
    // fallback rule for pictures where the first rule sees the whole frame as "vessel"
    if (simple) return Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]) > 58;
    // A shadow on the background is the background colour, only darker. Anything that is
    // not "background times a brightness factor" belongs to the vessel or the food.
    const k = (p[0] + p[1] + p[2]) / bgSum;
    if (k < 0.7 || k > 1.03) return true;
    return Math.max(Math.abs(p[0] - bg[0] * k), Math.abs(p[1] - bg[1] * k), Math.abs(p[2] - bg[2] * k)) > 9;
  };
  const cols = new Array(N).fill(0), rows = new Array(N).fill(0);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fg(x, y)) { cols[x]++; rows[y]++; }
  const min = N * 0.04; // ignore specks
  const first = (a) => a.findIndex((v) => v > min), last = (a) => a.length - 1 - [...a].reverse().findIndex((v) => v > min);
  const x0 = first(cols), x1 = last(cols), y0 = first(rows), y1 = last(rows);
  if (x0 < 0 || y0 < 0) return null;
  const bw = (x1 - x0 + 1) / N, bh = (y1 - y0 + 1) / N;
  if (Math.max(bw, bh) > 0.985 || Math.max(bw, bh) < 0.4) return null; // fills the frame already, or nothing clear found
  const full = Math.min(width, height);
  const side = Math.round(Math.min(full, Math.max(bw * width, bh * height) * 0.985)); // a hair inside the rim, so no background shows
  const cx = ((x0 + x1 + 1) / 2 / N) * width, cy = ((y0 + y1 + 1) / 2 / N) * height;
  const left = Math.round(Math.min(Math.max(0, cx - side / 2), width - side));
  const top = Math.round(Math.min(Math.max(0, cy - side / 2), height - side));
  return { left, top, width: side, height: side, fill: Math.max(bw, bh) };
}

const dishDir = path.join(root, "catalog", "dishes");
const files = fs.readdirSync(dishDir).filter((f) => f.endsWith(".json")).sort();
const catalogs = files.map((f) => ({ file: path.join(dishDir, f), data: JSON.parse(fs.readFileSync(path.join(dishDir, f), "utf8")) }));
const ordered = catalogs.flatMap((c) => c.data.dishes).sort((a, b) => a.photoNo - b.photoNo); // same order as the prompt list
const byId = new Map(ordered.map((d) => [d.id, d]));
const byNo = new Map(ordered.map((d) => [d.photoNo, d])); // each dish's permanent number in DISH-PHOTO-PROMPTS.md

fs.mkdirSync(path.join(root, "public", "photos", "thumb"), { recursive: true });
const done = [], skipped = [], small = [], uncropped = [];

for (const name of fs.readdirSync(folder).sort()) {
  const ext = path.extname(name).toLowerCase();
  if (![".png", ".jpg", ".jpeg", ".webp"].includes(ext)) continue;
  const base = path.basename(name, ext).trim().toLowerCase();
  // "01", "1", "01-kacchi" → number; otherwise the id itself (spaces and underscores forgiven)
  const num = base.match(/^(\d{1,4})(?![\d])/);
  const dish = byId.get(base.replace(/[\s_]+/g, "-")) ?? (num ? byNo.get(Number(num[1])) : undefined);
  if (!dish) {
    skipped.push(name);
    continue;
  }
  const file = path.join(folder, name);
  const meta = await sharp(file).rotate().metadata();
  let box = (await vesselBox(file, meta.width, meta.height)) ?? (await vesselBox(file, meta.width, meta.height, true));
  if (!box) {
    // last resort: the middle 92% of the picture
    const side = Math.round(Math.min(meta.width, meta.height) * 0.92);
    box = { left: Math.floor((meta.width - side) / 2), top: Math.floor((meta.height - side) / 2), width: side, height: side };
    uncropped.push(name);
  }
  if (box.width < 400) small.push(`${name} (${box.width} px after cropping)`);
  const cropped = sharp(file).rotate().extract({ left: box.left, top: box.top, width: box.width, height: box.height }).flatten({ background: "#FBF1DE" });
  await cropped.clone().resize(FULL, FULL, { withoutEnlargement: true }).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(root, "public", "photos", `${dish.id}.jpg`));
  await cropped.clone().resize(THUMB, THUMB, { withoutEnlargement: true }).webp({ quality: 70 }).toFile(path.join(root, "public", "photos", "thumb", `${dish.id}.webp`));
  dish.image.asset = `photos/${dish.id}.jpg`;
  dish.rights = {
    status: "owner-supplied",
    source: `Supplied by the owner (${name}), generated with ChatGPT`,
    license: "AI-generated image supplied by the owner; confirm usage terms before launch",
    productionImageNeeded: false,
    note: `Imported ${new Date().toISOString().slice(0, 10)} from a ${meta.width}×${meta.height} source.`,
  };
  done.push(dish.id);
}

for (const c of catalogs) fs.writeFileSync(c.file, JSON.stringify(c.data, null, 2) + "\n");

const missing = ordered.filter((d) => d.rights.status !== "owner-supplied");
console.log(`\nImported ${done.length} photo(s).`);
if (skipped.length) console.log(`\nCould not match ${skipped.length} file(s) to a dish (check the name):\n  ` + skipped.join("\n  "));
if (uncropped.length) console.log(`\nNo clear plate edge found, used the middle of the picture for ${uncropped.length}:\n  ` + uncropped.join("\n  "));
if (small.length) console.log(`\nSmaller than 400 px, may look soft:\n  ` + small.join("\n  "));
console.log(`\n${ordered.length - missing.length} of ${ordered.length} dishes now have a supplied photo.`);
if (missing.length) console.log(`Still waiting for ${missing.length}:\n  ` + missing.map((d) => `${String(d.photoNo).padStart(2, "0")} ${d.id}`).join("\n  "));
console.log("\nRestart the site (start-site.cmd) to see them.");
