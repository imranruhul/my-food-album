// Turns the division boundaries of Bangladesh (catalog/map/bgd-adm1.geojson) into the
// small map drawing the local-food album uses (src/lib/plate/bd-map.json).
// Run once after the map data changes: node scripts/make-bd-map.mjs
//
// Map data: geoBoundaries gbOpen BGD ADM1 (2015), CC0 1.0 public domain,
// https://www.geoboundaries.org (source: Wikimedia Commons).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const geo = JSON.parse(fs.readFileSync(path.join(root, "catalog", "map", "bgd-adm1.geojson"), "utf8"));

// The eight divisions: map data name → id and names. Order sets the tint colours.
const DIV = {
  Dhaka: { id: "dhaka", bn: "ঢাকা", en: "Dhaka" },
  Chittagong: { id: "chattogram", bn: "চট্টগ্রাম", en: "Chattogram" },
  Rajshani: { id: "rajshahi", bn: "রাজশাহী", en: "Rajshahi" },
  Rajshahi: { id: "rajshahi", bn: "রাজশাহী", en: "Rajshahi" },
  Khulna: { id: "khulna", bn: "খুলনা", en: "Khulna" },
  Barisal: { id: "barishal", bn: "বরিশাল", en: "Barishal" },
  Sylhet: { id: "sylhet", bn: "সিলেট", en: "Sylhet" },
  Rangpur: { id: "rangpur", bn: "রংপুর", en: "Rangpur" },
  Mymensingh: { id: "mymensingh", bn: "ময়মনসিংহ", en: "Mymensingh" },
};

// Equirectangular projection, x shrunk by cos(latitude): close enough for a country this size.
let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
const rings = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);
for (const f of geo.features)
  for (const poly of rings(f.geometry))
    for (const [lon, lat] of poly[0]) {
      minLon = Math.min(minLon, lon); maxLon = Math.max(maxLon, lon);
      minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat);
    }
const kx = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
const H = 1000;
const scale = H / (maxLat - minLat);
const W = Math.round((maxLon - minLon) * kx * scale);
const proj = { lon0: minLon, lat0: maxLat, kx, scale };
const P = ([lon, lat]) => [(lon - minLon) * kx * scale, (maxLat - lat) * scale];

// Douglas–Peucker line simplification
function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    let best = -1, bi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len;
      if (d > best) (best = d), (bi = i);
    }
    if (best > tol) {
      keep[bi] = 1;
      stack.push([a, bi], [bi, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}
const area = (pts) => Math.abs(pts.reduce((s, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
const centroid = (pts) => {
  let a = 0, cx = 0, cy = 0;
  pts.forEach(([x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; const c = x * y2 - x2 * y; a += c; cx += (x + x2) * c; cy += (y + y2) * c; });
  return [cx / (3 * a), cy / (3 * a)];
};

const divisions = [];
for (const f of geo.features) {
  const meta = DIV[f.properties.shapeName];
  if (!meta) throw new Error("Unknown division in map data: " + f.properties.shapeName);
  let d = "", biggest = null;
  for (const poly of rings(f.geometry)) {
    // a closed ring starts and ends on the same point, so simplify it as two halves split at its far point
    const ring = poly[0].map(P).slice(0, -1);
    let far = 0;
    ring.forEach(([x, y], i) => { if (Math.hypot(x - ring[0][0], y - ring[0][1]) > Math.hypot(ring[far][0] - ring[0][0], ring[far][1] - ring[0][1])) far = i; });
    const pts = [...simplify(ring.slice(0, far + 1), 1.2).slice(0, -1), ...simplify([...ring.slice(far), ring[0]], 1.2).slice(0, -1)];
    const A = area(pts);
    if (A < 25 || pts.length < 4) continue; // tiny islands vanish at this size
    if (!biggest || A > biggest.A) biggest = { A, pts };
    d += "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";
  }
  const [lx, ly] = centroid(biggest.pts);
  divisions.push({ ...meta, d, lx: Math.round(lx), ly: Math.round(ly) });
}
const order = ["rangpur", "rajshahi", "mymensingh", "sylhet", "dhaka", "khulna", "barishal", "chattogram"];
divisions.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));

const out = path.join(root, "src", "lib", "plate", "bd-map.json");
fs.writeFileSync(out, JSON.stringify({ source: "geoBoundaries BGD ADM1 (2015), CC0 1.0", w: W, h: H, proj, divisions }));
console.log(`Wrote ${out}: ${W}×${H}, ${divisions.length} divisions, ${fs.statSync(out).size} bytes`);
