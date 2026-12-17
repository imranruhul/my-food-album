// One layout system for every place a plate appears: the live preview, the
// downloaded images and the server-made Facebook preview. buildCard() turns a
// selection into a flat list of drawing instructions (a "scene"). Three small
// painters draw that same list: as SVG in the page, on a canvas for downloads,
// and as SVG → PNG on the server.
//
// Look: follows the "Bengali Table" reference boards: cream paper, woven textile
// corners, engraved brass lined with banana leaf, a terracotta count pill.
import { CUISINES, canonicalIds, getDish, getPlace, inAnyCuisine, isRegion, type Category, type Lang, type PlateSpec } from "../catalog";
import { BD_MAP, mapLayout, placePath, type MapOptions } from "./maplayout";
import { DOMAIN, STRINGS, dishCount, formatDate, moreCount, num, outOf, ownerTitle, pct1, plateName, ratio } from "../i18n";
import { categoryCompletion, cuisineCompletion, explorerTitle } from "../score";
import { drawFlag } from "./flags";
import { drawLandmark, hasLandmark, lookFor, type Look } from "./landmarks";
import { representatives, slotsFor } from "./layout";
import { passportGrid, passportLayout, type PassBox, type PassOptions, type PassSection } from "./passport";

export type SizeId = "square" | "portrait" | "story" | "og";
export const SIZES: Record<SizeId, { w: number; h: number }> = {
  square: { w: 1080, h: 1080 },
  portrait: { w: 1080, h: 1350 },
  story: { w: 1080, h: 1920 },
  og: { w: 1200, h: 630 },
};

export type ThemeId = "favorites" | "special" | "party" | "treat" | "lifetime";

export type Node =
  | { k: "rect"; x: number; y: number; w: number; h: number; r?: number; fill?: string; stroke?: string; sw?: number; o?: number }
  /** rg: colours of a radial gradient from the centre to the edge (used for metal, leaf and clay). */
  | { k: "circle"; cx: number; cy: number; r: number; fill?: string; rg?: string[]; stroke?: string; sw?: number; o?: number; dash?: number[] }
  | { k: "path"; d: string; fill?: string; stroke?: string; sw?: number; o?: number }
  | { k: "img"; id: string; cx: number; cy: number; r: number }
  | { k: "text"; x: number; y: number; t: string; size: number; font: "display" | "body"; weight: 400 | 700; fill: string; anchor: "start" | "middle" | "end"; o?: number };

export type Scene = { w: number; h: number; bg: string; nodes: Node[]; shown: string[]; more: number; alt: string };

type Theme = {
  bg: string;
  cloth: string; // woven textile corner
  cloth2: string; // its second thread colour
  title: string;
  text: string;
  accent: string;
  pillBg: string;
  pillText: string;
  markBg: string;
  markText: string;
  badgeBg: string;
  badgeText: string;
};

// Colours: cream #FFF7E9, deep green #173D32, terracotta #A83E2A, brass #C69C5D.
// Brass on cream fails contrast for text, so text never uses plain brass.
const BASE = { bg: "#FBF1DE", title: "#173D32", text: "#173D32", accent: "#8F3322", pillBg: "#A83E2A", pillText: "#FFFFFF", markBg: "#173D32", markText: "#FFF7E9" };
export const THEMES: Record<ThemeId, Theme> = {
  favorites: { ...BASE, cloth: "#A83E2A", cloth2: "#173D32", badgeBg: "#173D32", badgeText: "#FFF7E9" },
  special: { ...BASE, cloth: "#1F5A45", cloth2: "#A83E2A", badgeBg: "#A83E2A", badgeText: "#FFFFFF" },
  party: { ...BASE, bg: "#FAEBD3", cloth: "#8F3322", cloth2: "#C69C5D", badgeBg: "#173D32", badgeText: "#FFF7E9" },
  treat: { ...BASE, bg: "#FBEEDD", cloth: "#B5553A", cloth2: "#173D32", badgeBg: "#173D32", badgeText: "#FFF7E9" },
  lifetime: { ...BASE, cloth: "#A83E2A", cloth2: "#1F5A45", badgeBg: "#173D32", badgeText: "#FFF7E9" },
};

export function themeFor(plate: PlateSpec): ThemeId {
  if (plate.kind === "favorites") return "favorites";
  if (plate.kind === "occasion") return plate.variant;
  return "lifetime";
}
/** Plates with a score: drawn as a passport page (sections of photo tiles) instead of a thali. */
export const isScored = (plate: PlateSpec): plate is Extract<PlateSpec, { kind: "lifetime" | "passport" }> => plate.kind === "lifetime" || plate.kind === "passport";

/** Rough width of a line of text in em, good enough to keep titles inside their box.
 *  Bangla vowel signs and the hasanta take no width of their own. */
export function textUnits(t: string): number {
  let u = 0;
  for (const ch of t) {
    const c = ch.codePointAt(0)!;
    if (c >= 0x0980 && c <= 0x09ff) {
      if (c === 0x09cd) u -= 0.35; // hasanta: the two letters join
      else if ((c >= 0x09be && c <= 0x09cc) || c === 0x09d7 || c === 0x0981 || c === 0x09bc) u += c === 0x09be || c === 0x09c0 || c === 0x09cb || c === 0x09cc ? 0.3 : 0.12;
      else u += 0.66;
    } else if (ch === " ") u += 0.28;
    else if (/[A-Z]/.test(ch)) u += 0.66;
    else u += 0.54;
  }
  return Math.max(0, u);
}
const fit = (t: string, base: number, maxWidth: number) => Math.round(Math.min(base, maxWidth / Math.max(1, textUnits(t))));

// ---------- tableware

const r1 = (n: number) => Math.round(n * 10) / 10;

const BRASS_RIM = ["#F1D898", "#D8B266", "#B4862F"];
const BRASS_WELL = ["#EBCF8E", "#D9B56C", "#C29848"];
const LEAF = ["#5FA356", "#3F7D3A", "#2A5C2C"];

function tableware(theme: ThemeId, cx: number, cy: number, R: number, ringCounts: number[], nodes: Node[]) {
  const c = (r: number, fill?: string, stroke?: string, sw?: number, o?: number, dash?: number[]) =>
    nodes.push({ k: "circle", cx, cy, r: r1(r), fill, stroke, sw: sw === undefined ? undefined : r1(sw), o, dash });
  const g = (r: number, rg: string[]) => nodes.push({ k: "circle", cx, cy, r: r1(r), rg });
  const pt = (radius: number, a: number) => `${r1(cx + Math.cos(a) * radius)} ${r1(cy + Math.sin(a) * radius)}`;
  const beads = (radius: number, count: number, size: number, fill: string) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      nodes.push({ k: "circle", cx: r1(cx + Math.cos(a) * radius), cy: r1(cy + Math.sin(a) * radius), r: r1(size), fill });
    }
  };
  /** Engraving: a ring of small pointed petals between two radii. */
  const petals = (inner: number, outer: number, count: number, stroke: string, o: number) => {
    let d = "";
    const half = (Math.PI / count) * 0.82;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const mid = (inner + outer) / 2;
      d += `M${pt(inner, a)}Q${pt(mid, a - half)} ${pt(outer, a)}Q${pt(mid, a + half)} ${pt(inner, a)}Z`;
    }
    nodes.push({ k: "path", d, stroke, sw: r1(R * 0.0045), o });
  };
  const leaf = (radius: number) => {
    c(radius * 1.012, "#234F27");
    g(radius, LEAF);
    let veins = "";
    for (let i = -6; i <= 6; i++) {
      if (i === 0) continue;
      const x = cx + i * radius * 0.15;
      const half = Math.sqrt(Math.max(0, (radius * 0.985) ** 2 - (i * radius * 0.15) ** 2));
      veins += `M${r1(x)} ${r1(cy - half)}Q${r1(x + radius * 0.025)} ${cy} ${r1(x)} ${r1(cy + half)}`;
    }
    nodes.push({ k: "path", d: veins, stroke: "#7DBE6E", sw: r1(R * 0.004), o: 0.55 });
    nodes.push({ k: "path", d: `M${r1(cx)} ${r1(cy - radius * 0.985)}L${r1(cx)} ${r1(cy + radius * 0.985)}`, stroke: "#B5DA8C", sw: r1(R * 0.008), o: 0.65 });
  };
  const brass = (leafLined: boolean) => {
    c(R, "#7C5A1E");
    g(R * 0.988, BRASS_RIM);
    c(R * 0.972, undefined, "#FFF1C4", R * 0.006, 0.8);
    petals(R * 0.888, R * 0.958, 44, "#7C5A1E", 0.65);
    c(R * 0.965, undefined, "#7C5A1E", R * 0.004, 0.6);
    c(R * 0.882, undefined, "#7C5A1E", R * 0.004, 0.6);
    c(R * 0.872, "#9A7430");
    g(R * 0.862, BRASS_WELL);
    if (leafLined) leaf(R * 0.84);
    else {
      petals(R * 0.79, R * 0.845, 60, "#8F6B28", 0.4);
      c(R * 0.785, undefined, "#8F6B28", R * 0.003, 0.45);
    }
  };

  // soft shadow under every vessel
  nodes.push({ k: "circle", cx, cy: r1(cy + R * 0.045), r: r1(R * 1.015), fill: "#3A2A10", o: 0.22 });

  if (theme === "favorites") brass(false);
  else if (theme === "lifetime") brass(true);
  else if (theme === "party") {
    beads(R * 1.0, 48, R * 0.026, "#D8B266");
    brass(false);
    beads(R * 0.972, 72, R * 0.007, "#8F3322");
  } else if (theme === "special") {
    // ceramic plate with a terracotta lip, lined with a banana leaf
    c(R, "#9C4A2C");
    g(R * 0.985, ["#D98A62", "#C06A44", "#A9522F"]);
    g(R * 0.955, ["#FFFDF7", "#F6EEDF", "#E6DAC4"]);
    c(R * 0.9, undefined, "#DCCFB6", R * 0.005);
    leaf(R * 0.86);
  } else {
    // terracotta plate with white alpona painting on the rim
    c(R, "#6F3620");
    g(R * 0.988, ["#D98466", "#C4664A", "#A84E35"]);
    c(R * 0.972, undefined, "#FFF4E2", R * 0.006, 0.9);
    petals(R * 0.9, R * 0.955, 32, "#FFF4E2", 0.9);
    beads(R * 0.928, 32, R * 0.006, "#FFF4E2");
    c(R * 0.888, undefined, "#FFF4E2", R * 0.005, 0.9);
    c(R * 0.872, "#8E4229");
    g(R * 0.862, ["#D07A5C", "#BE6145", "#A9502F"]);
  }

  // raised dividers between the bowls of the outer ring: this is what makes it a thali
  const lined = theme === "lifetime" || theme === "special";
  const ridge = theme === "special" ? ["#CFC2A6", "#FFFDF7"] : theme === "treat" ? ["#8E4229", "#E09A7C"] : ["#8F6B28", "#F1D898"];
  const outer = ringCounts[ringCounts.length - 1];
  if (outer && outer >= 3) {
    const inner = ringCounts.length > 1 ? 0.585 : 0.5;
    const end = lined ? 0.84 : 0.86;
    const startDeg = ringCounts.length > 1 ? -90 : outer === 4 ? 0 : -90 + 180 / outer;
    let d = "";
    for (let i = 0; i < outer; i++) {
      const a = ((startDeg + (360 * i) / outer) * Math.PI) / 180;
      d += `M${pt(R * inner, a)}L${pt(R * end, a)}`;
    }
    nodes.push({ k: "path", d, stroke: ridge[0], sw: r1(R * (lined ? 0.02 : 0.009)), o: lined ? 0.95 : 0.5 });
    if (lined) nodes.push({ k: "path", d, stroke: ridge[1], sw: r1(R * 0.007), o: 0.9 });
  }
}

const isPhoto = (id: string) => !(getDish(id)?.img ?? ".svg").split("?")[0].endsWith(".svg");

function bowlRim(theme: ThemeId, x: number, y: number, r: number, nodes: Node[]) {
  const rim = theme === "special" ? ["#CFC2A6", "#FFFFFF", "#EFE6D4"] : theme === "treat" ? ["#6F3620", "#E6A184", "#B85A3E"] : ["#7C5A1E", "#F6E2A8", "#C9A152"];
  nodes.push({ k: "circle", cx: x, cy: r1(y + r * 0.06), r: r1(r * 1.025), fill: "#2A1D0A", o: 0.3 });
  nodes.push({ k: "circle", cx: x, cy: y, r: r1(r), fill: rim[0] });
  nodes.push({ k: "circle", cx: x, cy: y, r: r1(r * 0.975), rg: [rim[1], rim[1], rim[2]] });
}

/** Woven-border band: a row of diamonds with small dots, like a jamdani or gamcha edge. */
function jamdani(x0: number, x1: number, y: number, size: number, c1: string, c2: string, nodes: Node[]) {
  const step = size * 3.2;
  const count = Math.floor((x1 - x0) / step);
  const start = x0 + (x1 - x0 - count * step) / 2 + step / 2;
  let big = "", inner = "", small = "";
  for (let i = 0; i < count; i++) {
    const x = start + i * step;
    big += `M${r1(x)} ${r1(y - size)}L${r1(x + size)} ${y}L${r1(x)} ${r1(y + size)}L${r1(x - size)} ${y}Z`;
    const q = size * 0.4;
    inner += `M${r1(x)} ${r1(y - q)}L${r1(x + q)} ${y}L${r1(x)} ${r1(y + q)}L${r1(x - q)} ${y}Z`;
    if (i < count - 1) {
      const m = x + step / 2, s = size * 0.34;
      small += `M${r1(m)} ${r1(y - s)}L${r1(m + s)} ${y}L${r1(m)} ${r1(y + s)}L${r1(m - s)} ${y}Z`;
    }
  }
  nodes.push({ k: "path", d: `M${x0} ${r1(y - size * 1.7)}L${x1} ${r1(y - size * 1.7)}M${x0} ${r1(y + size * 1.7)}L${x1} ${r1(y + size * 1.7)}`, stroke: c1, sw: r1(size * 0.16), o: 0.7 });
  nodes.push({ k: "path", d: big, stroke: c1, sw: r1(size * 0.24), o: 0.9 });
  nodes.push({ k: "path", d: inner, fill: c1, o: 0.9 });
  nodes.push({ k: "path", d: small, fill: c2, o: 0.9 });
}

/** A folded cloth across one corner, with woven stripes and a row of stitched diamonds. */
function textile(x0: number, y0: number, dx: 1 | -1, dy: 1 | -1, S: number, T: Theme, nodes: Node[]) {
  const tri = (f: number) => `M${x0} ${y0}L${r1(x0 + dx * S * f)} ${y0}L${x0} ${r1(y0 + dy * S * f)}Z`;
  const line = (f: number) => `M${r1(x0 + dx * S * f)} ${y0}L${x0} ${r1(y0 + dy * S * f)}`;
  nodes.push({ k: "path", d: tri(1.03), fill: "#000000", o: 0.1 });
  nodes.push({ k: "path", d: tri(1), fill: T.cloth });
  nodes.push({ k: "path", d: line(0.93), stroke: "#FFF4E2", sw: r1(S * 0.022) });
  nodes.push({ k: "path", d: line(0.86), stroke: T.cloth2, sw: r1(S * 0.03) });
  nodes.push({ k: "path", d: line(0.8), stroke: "#FFF4E2", sw: r1(S * 0.01) });
  nodes.push({ k: "path", d: line(0.5), stroke: "#FFF4E2", sw: r1(S * 0.01), o: 0.8 });
  // stitched diamonds along the cloth
  let d = "", dots = "";
  const n = 7, f = 0.66, q = S * 0.034;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = x0 + dx * S * f * (1 - t), y = y0 + dy * S * f * t;
    d += `M${r1(x)} ${r1(y - q)}L${r1(x + q)} ${r1(y)}L${r1(x)} ${r1(y + q)}L${r1(x - q)} ${r1(y)}Z`;
    const p = q * 0.36;
    dots += `M${r1(x)} ${r1(y - p)}L${r1(x + p)} ${r1(y)}L${r1(x)} ${r1(y + p)}L${r1(x - p)} ${r1(y)}Z`;
  }
  nodes.push({ k: "path", d, fill: "#FFF4E2" });
  nodes.push({ k: "path", d: dots, fill: T.cloth2 });
  // fringe
  let fr = "";
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const x = x0 + dx * S * (1 - t), y = y0 + dy * S * t;
    fr += `M${r1(x)} ${r1(y)}L${r1(x + dx * S * 0.03)} ${r1(y + dy * S * 0.03)}`;
  }
  nodes.push({ k: "path", d: fr, stroke: T.cloth, sw: r1(S * 0.008), o: 0.85 });
}

// ---------- card

export type CardInput = {
  plate: PlateSpec;
  /** Selected dish ids, in any order. Unknown ids are ignored. */
  ids: string[];
  lang: Lang;
  size: SizeId;
  /** Shown only when given. */
  displayName?: string;
  /** ISO date for occasion plates. */
  date?: string;
  /** Marks demo plates so they cannot be mistaken for a real result. */
  sample?: boolean;
};

export type PlateFacts = {
  title: string;
  countLine: string;
  /** Score line for lifetime plates ("৪২টির মধ্যে ১৮টি · ৪২%"), date for occasion plates, empty for favourites. */
  detailLine: string;
  /** Explorer title for lifetime plates. */
  badge: string;
};

/** The words on a card. Shared by the card, the results page and the public page. */
export function plateFacts(plate: PlateSpec, ids: string[], lang: Lang, date?: string): PlateFacts {
  const title = plateName(plate, lang);
  if (plate.kind === "lifetime") {
    const c = categoryCompletion(plate.category.id, new Set(ids));
    const rule = explorerTitle(c.tasted, c.total);
    return { title, countLine: dishCount(c.tasted, lang), detailLine: `${outOf(c.tasted, c.total, lang)} · ${pct1(c.tasted, c.total, lang)}`, badge: rule ? rule[lang] : "" };
  }
  if (plate.kind === "passport") {
    const c = cuisineCompletion(new Set(ids));
    const rule = explorerTitle(c.tasted, c.total);
    return { title, countLine: dishCount(c.tasted, lang), detailLine: `${outOf(c.tasted, c.total, lang)} · ${pct1(c.tasted, c.total, lang)}`, badge: rule ? rule[lang] : "" };
  }
  return { title, countLine: dishCount(ids.length, lang), detailLine: plate.kind === "occasion" && date ? formatDate(date, lang) : "", badge: "" };
}

// ---------- passport pages (scored plates)

const PASS = { paper: "#F8EBD2", panel: "#FFF9EC", maroon: "#7A2318", green: "#173D32", brass: "#B4862F", wood: "#4A2C1D", cream: "#FFF7E9" };

/** Food of this country is "local": its pages are stamped FOOD ALBUM, other countries' FOOD PASSPORT. */
export const HOME_COUNTRY = "bd";

type PassHead = { id: string; label: string; cc: string };

/** The sections of a scored plate: one per country for "Foods I have eaten", one for a single category. */
function passSections(plate: Extract<PlateSpec, { kind: "lifetime" | "passport" }>, idsIn: string[], lang: Lang) {
  const all = canonicalIds(idsIn);
  const heads: PassHead[] = [];
  const sections: PassSection[] = [];
  const add = (c: Category, label: string) => {
    const ids = all.filter((id) => getDish(id)!.cats.includes(c.id));
    if (ids.length === 0) return;
    heads.push({ id: c.id, label, cc: c.cc });
    sections.push({ id: c.id, ids });
  };
  if (plate.kind === "lifetime") add(plate.category, plate.category[lang]);
  else
    for (const c of CUISINES) {
      const done = categoryCompletion(c.id, new Set(all));
      add(c, `${lang === "bn" ? c.sbn : c.sen} ${ratio(done.tasted, done.total, lang)}`);
    }
  const ids = plate.kind === "lifetime" ? all.filter((id) => getDish(id)!.cats.includes(plate.category.id)) : all.filter((id) => inAnyCuisine(getDish(id)!));
  const score = plate.kind === "lifetime" ? categoryCompletion(plate.category.id, new Set(ids)) : cuisineCompletion(new Set(ids));
  return { ids, heads, sections, score };
}

/** Extra drawing choices on top of the layout numbers. */
type DrawOptions = PassOptions & {
  /** Sections side by side, this many per row (the page with several countries). */
  perRow?: number;
  /** A small landmark drawing at the right of each heading. */
  landmarks?: boolean;
  /** Tiles only: no section frame or heading (a single country's own album page). */
  bare?: boolean;
  /** Tiles get a perforated stamp edge; the value is the paper colour the notches show. */
  stamp?: string;
  /** Colours of the tile behind each photo, its inner line and the dish names (default: dark wood, green names). */
  tileFill?: string;
  tileLine?: string;
  labelFill?: string;
};

/** A perforated postage-stamp edge: a row of small round notches along each side of the square. */
function stampEdge(x: number, y: number, t: number, notch: number, paper: string, nodes: Node[]) {
  const n = Math.max(4, Math.round(t / (notch * 3.2)));
  const step = t / n;
  let d = "";
  const dot = (cx: number, cy: number) => (d += `M${r1(cx - notch)} ${r1(cy)}A${r1(notch)} ${r1(notch)} 0 1 0 ${r1(cx + notch)} ${r1(cy)}A${r1(notch)} ${r1(notch)} 0 1 0 ${r1(cx - notch)} ${r1(cy)}Z`);
  for (let i = 0; i <= n; i++) {
    dot(x + i * step, y);
    dot(x + i * step, y + t);
    if (i > 0 && i < n) {
      dot(x, y + i * step);
      dot(x + t, y + i * step);
    }
  }
  nodes.push({ k: "path", d, fill: paper });
}

/** Draws the framed sections with their photo tiles. Returns what was shown and how many dishes did not fit. */
function drawSections(sections: PassSection[], heads: PassHead[], box: PassBox, o: DrawOptions, lang: Lang, nodes: Node[]) {
  const L = o.perRow && sections.filter((s) => s.ids.length).length > 1 ? passportGrid(sections, box, o, o.perRow) : passportLayout(sections, box, o);
  const t = L.tile;
  for (const cell of L.cells) {
    const head = heads.find((h) => h.id === cell.id)!;
    if (!o.bare) {
      nodes.push({ k: "rect", x: cell.x, y: cell.y, w: cell.w, h: cell.h, r: r1(o.pad), fill: PASS.panel, stroke: PASS.brass, sw: r1(Math.max(1, o.headH * 0.035)) });
      // heading: flag, name and ratio
      const fh = r1(o.headH * 0.56), fw = r1(fh * 1.6);
      const fy = r1(cell.y + (o.headH - fh) / 2);
      let tx = cell.x + o.pad;
      if (drawFlag(head.cc, tx, fy, fw, fh, nodes)) tx += fw + o.headH * 0.24;
      else {
        const q = o.headH * 0.14, mx = tx + q, my = cell.y + o.headH / 2;
        nodes.push({ k: "path", d: `M${r1(mx)} ${r1(my - q)}L${r1(mx + q)} ${r1(my)}L${r1(mx)} ${r1(my + q)}L${r1(mx - q)} ${r1(my)}Z`, fill: "#A83E2A" });
        tx += q * 2 + o.headH * 0.18;
      }
      const room = cell.x + cell.w - o.pad - tx;
      const fs = fit(head.label, Math.round(o.headH * 0.5), room);
      nodes.push({ k: "text", x: r1(tx), y: r1(cell.y + o.headH / 2 + fs * 0.36), t: head.label, size: fs, font: "display", weight: 700, fill: PASS.green, anchor: "start" });
      if (o.landmarks && hasLandmark(head.cc)) {
        // a small drawing of the country's landmark in the space the name leaves free
        const lh = o.headH * 0.8, free = cell.x + cell.w - o.pad - (tx + textUnits(head.label) * fs + o.headH * 0.3);
        const lw = Math.min(free, lh * 2.2);
        if (lw >= lh * 1.3) drawLandmark(head.cc, r1(cell.x + cell.w - o.pad - lw), r1(cell.y + o.headH * 0.06), r1(lw), r1(lh), lookFor(head.cc).ink, nodes);
      }
    }
    for (const tile of cell.tiles) {
      let r: number;
      const cx = r1(tile.x + t / 2), cy = r1(tile.y + t / 2);
      if (o.stamp) {
        // a postage stamp: cream paper with a perforated edge, the dish on dark wood inside
        const m = t * 0.065;
        nodes.push({ k: "rect", x: tile.x, y: tile.y, w: t, h: t, fill: PASS.panel, stroke: "#D9C7A2", sw: r1(Math.max(0.6, t * 0.006)) });
        stampEdge(tile.x, tile.y, t, Math.max(1.5, t * 0.018), o.stamp, nodes);
        nodes.push({ k: "rect", x: r1(tile.x + m), y: r1(tile.y + m), w: r1(t - 2 * m), h: r1(t - 2 * m), fill: PASS.wood });
        r = r1((t - 2 * m) * 0.46);
      } else {
        // a dark wooden tile with the dish on it, like a stamp in a passport
        nodes.push({ k: "rect", x: tile.x, y: tile.y, w: t, h: t, r: r1(t * 0.07), fill: o.tileFill ?? PASS.wood });
        nodes.push({ k: "rect", x: r1(tile.x + t * 0.03), y: r1(tile.y + t * 0.03), w: r1(t * 0.94), h: r1(t * 0.94), r: r1(t * 0.05), stroke: o.tileLine ?? "#8A5A3A", sw: r1(Math.max(0.6, t * 0.008)), o: 0.6 });
        r = r1(t * 0.44);
      }
      nodes.push({ k: "circle", cx, cy: r1(cy + r * 0.06), r: r1(r * 1.03), fill: "#000000", o: 0.4 });
      nodes.push({ k: "img", id: tile.id, cx, cy, r });
      if (L.labelH > 0) {
        const name = getDish(tile.id)![lang];
        const ls = fit(name, Math.round(L.labelH * 0.66), t + o.gap - 6);
        nodes.push({ k: "text", x: cx, y: r1(tile.y + t + L.labelH * 0.74), t: name, size: ls, font: "body", weight: 700, fill: o.labelFill ?? PASS.green, anchor: "middle" });
      }
    }
    if (cell.plus) {
      // the dishes of this country that did not fit, counted on a tile of their own
      const { x, y } = cell.plus;
      nodes.push({ k: "rect", x, y, w: t, h: t, r: r1(t * 0.07), fill: o.tileFill ?? PASS.wood });
      const label = `+${num(cell.hidden, lang)}`;
      nodes.push({ k: "text", x: r1(x + t / 2), y: r1(y + t / 2 + t * 0.12), t: label, size: fit(label, Math.round(t * 0.34), t * 0.8), font: "display", weight: 700, fill: PASS.cream, anchor: "middle" });
    }
  }
  return L;
}

/** Soft tint of each division on the local-food map. */
const DIVISION_TINT: Record<string, string> = {
  rangpur: "#EAD9A8", rajshahi: "#F2CBA4", mymensingh: "#D2E4C3", sylhet: "#C2DBD7",
  dhaka: "#F3D5C7", khulna: "#DACFE6", barishal: "#CBDDEB", chattogram: "#E5DFB9",
};

/** The local-food album: a map of Bangladesh with each tasted dish pinned to its district.
 *  headH > 0 adds a heading (flag and album name) at the top of the box. */
function drawMap(ids: string[], box: PassBox, o: MapOptions & { headH: number; label: string }, lang: Lang, nodes: Node[]) {
  let mb = box;
  if (o.headH > 0) {
    const fh = r1(o.headH * 0.56), fw = r1(fh * 1.6);
    drawFlag("bd", box.x + 4, r1(box.y + (o.headH - fh) / 2), fw, fh, nodes);
    const fs = fit(o.label, Math.round(o.headH * 0.5), box.w * 0.6);
    nodes.push({ k: "text", x: r1(box.x + 4 + fw + o.headH * 0.24), y: r1(box.y + o.headH / 2 + fs * 0.36), t: o.label, size: fs, font: "display", weight: 700, fill: PASS.green, anchor: "start" });
    mb = { x: box.x, y: box.y + o.headH, w: box.w, h: box.h - o.headH };
  }
  const pins = ids.flatMap((id) => {
    const p = getPlace(getDish(id)?.dt);
    return p ? [{ id, x: p.x, y: p.y }] : [];
  });
  const L = mapLayout(pins, mb, o);
  const { s, ox, oy, tile: t } = L;
  // the map: a dark outline round the country, tinted divisions, light lines between them
  const sw = r1(Math.max(2, 7 * s));
  for (const dv of BD_MAP.divisions) nodes.push({ k: "path", d: placePath(dv.d, s, ox, oy), stroke: PASS.green, sw: r1(sw * 2) });
  for (const dv of BD_MAP.divisions) nodes.push({ k: "path", d: placePath(dv.d, s, ox, oy), fill: DIVISION_TINT[dv.id] ?? PASS.panel });
  for (const dv of BD_MAP.divisions) nodes.push({ k: "path", d: placePath(dv.d, s, ox, oy), stroke: PASS.paper, sw: r1(Math.max(1, 2.4 * s)) });
  for (const dv of BD_MAP.divisions) {
    const name = lang === "bn" ? dv.bn : dv.en;
    nodes.push({ k: "text", x: r1(ox + dv.lx * s), y: r1(oy + dv.ly * s), t: name, size: Math.max(10, Math.round(34 * s)), font: "body", weight: 700, fill: PASS.green, anchor: "middle", o: 0.5 });
  }
  // leader lines from each district to its photos, then the district dots
  let lines = "";
  for (const tl of L.tiles) {
    const dx = tl.cx - tl.ax, dy = tl.cy - tl.ay, dist = Math.hypot(dx, dy);
    if (dist > t / 2) lines += `M${tl.ax} ${tl.ay}L${r1(tl.cx - (dx / dist) * (t / 2))} ${r1(tl.cy - (dy / dist) * (t / 2))}`;
  }
  if (lines) nodes.push({ k: "path", d: lines, stroke: PASS.maroon, sw: r1(Math.max(1.2, t * 0.022)), o: 0.85 });
  const dotR = r1(Math.max(3, t * 0.07));
  const dots = new Set<string>();
  for (const tl of L.tiles) {
    const k = `${tl.ax},${tl.ay}`;
    if (dots.has(k)) continue;
    dots.add(k);
    nodes.push({ k: "circle", cx: tl.ax, cy: tl.ay, r: dotR, fill: PASS.maroon, stroke: PASS.cream, sw: r1(Math.max(1, dotR * 0.4)) });
  }
  // the photos: round, on a cream mount with a brass rim
  for (const tl of L.tiles) {
    const R = t / 2;
    nodes.push({ k: "circle", cx: r1(tl.cx), cy: r1(tl.cy + R * 0.06), r: r1(R * 1.02), fill: "#000000", o: 0.28 });
    nodes.push({ k: "circle", cx: tl.cx, cy: tl.cy, r: r1(R), fill: PASS.panel, stroke: PASS.brass, sw: r1(Math.max(1.2, t * 0.03)) });
    nodes.push({ k: "img", id: tl.id, cx: tl.cx, cy: tl.cy, r: r1(R * 0.86) });
  }
  // names last, so no photo covers a name
  for (const tl of L.tiles) {
    const R = t / 2;
    if (L.labelH > 0) {
      const d = getDish(tl.id)!, place = getPlace(d.dt);
      const name = d[lang], where = place ? place[lang] : "";
      const n1 = fit(name, Math.round(L.labelH * 0.46), t * 1.28), n2 = fit(where, Math.round(L.labelH * 0.34), t * 1.2);
      const lw = Math.min(t * 1.32, Math.max(textUnits(name) * n1, textUnits(where) * n2) + 14);
      const ly = tl.cy + R + 3;
      nodes.push({ k: "rect", x: r1(tl.cx - lw / 2), y: r1(ly), w: r1(lw), h: r1(L.labelH - 4), r: 6, fill: PASS.panel, o: 0.92 });
      nodes.push({ k: "text", x: tl.cx, y: r1(ly + n1 * 1.05), t: name, size: n1, font: "body", weight: 700, fill: PASS.green, anchor: "middle" });
      if (where) nodes.push({ k: "text", x: tl.cx, y: r1(ly + n1 * 1.05 + n2 * 1.15), t: where, size: n2, font: "body", weight: 400, fill: PASS.maroon, anchor: "middle" });
    }
  }
  return { shown: L.tiles.map((x) => x.id), more: 0, clear: L.clear };
}

/** The rubber stamp in the top left corner: "FOOD ALBUM" for home food, "FOOD PASSPORT" with another country's food. */
function drawStamp(sx: number, sy: number, k: number, foreign: boolean, color: string, nodes: Node[]) {
  const sw2 = r1(132 * k), sh = r1(84 * k);
  nodes.push({ k: "rect", x: sx, y: sy, w: sw2, h: sh, r: 10, stroke: color, sw: 4, o: 0.75 });
  nodes.push({ k: "rect", x: sx + 7, y: sy + 7, w: r1(sw2 - 14), h: r1(sh - 14), r: 6, stroke: color, sw: 1.5, o: 0.75 });
  nodes.push({ k: "text", x: r1(sx + sw2 / 2), y: r1(sy + sh * 0.44), t: "FOOD", size: Math.round(25 * k), font: "body", weight: 700, fill: color, anchor: "middle", o: 0.8 });
  nodes.push({ k: "text", x: r1(sx + sw2 / 2), y: r1(sy + sh * 0.78), t: foreign ? "PASSPORT" : "ALBUM", size: Math.round((foreign ? 19 : 23) * k), font: "body", weight: 700, fill: color, anchor: "middle", o: 0.8 });
  return { w: sw2, h: sh };
}

/** Double rule around the page with a small diamond in each corner. */
function passFrame(w: number, h: number, nodes: Node[]) {
  nodes.push({ k: "rect", x: 12, y: 12, w: w - 24, h: h - 24, stroke: PASS.maroon, sw: 5 });
  nodes.push({ k: "rect", x: 23, y: 23, w: w - 46, h: h - 46, stroke: PASS.brass, sw: 2 });
  let d = "";
  for (const [x, y] of [[23, 23], [w - 23, 23], [23, h - 23], [w - 23, h - 23]]) d += `M${x} ${y - 9}L${x + 9} ${y}L${x} ${y + 9}L${x - 9} ${y}Z`;
  nodes.push({ k: "path", d, fill: PASS.maroon });
}

function domainMark(size: SizeId, w: number, h: number, pad: number, bg: string, fg: string, paper: string, nodes: Node[]) {
  const mfs = size === "og" ? 26 : size === "story" ? 34 : 30;
  // the domain has three wide "m"s, so it needs more room than the usual estimate
  const mw = textUnits(DOMAIN) * mfs * 1.17 + mfs * 1.5, mh = mfs * 1.75;
  const mx = w - pad - mw, my = (size === "story" ? h - 150 : size === "og" ? h - 46 : h - 60) - mh;
  nodes.push({ k: "rect", x: r1(mx), y: r1(my), w: r1(mw), h: r1(mh), r: r1(mh / 2), fill: bg, stroke: paper, sw: 4 });
  nodes.push({ k: "text", x: r1(mx + mw / 2), y: r1(my + mh / 2 + mfs * 0.33), t: DOMAIN, size: mfs, font: "body", weight: 700, fill: fg, anchor: "middle" });
  return { x: mx, y: my, h: mh };
}

/** A single foreign country's own album: its own colours, landmark and stamp-edged tiles. */
export const isForeignAlbum = (plate: PlateSpec): boolean =>
  plate.kind === "lifetime" && plate.category.kind === "cuisine" && plate.category.cc !== "" && plate.category.cc !== HOME_COUNTRY;

/** Double frame with mirrored botanical ornaments and a small flourish at top and bottom. */
function countryFrame(w: number, h: number, look: Look, nodes: Node[]) {
  nodes.push({ k: "rect", x: 12, y: 12, w: w - 24, h: h - 24, stroke: look.frame, sw: 6 });
  nodes.push({ k: "rect", x: 24, y: 24, w: w - 48, h: h - 48, stroke: look.gold, sw: 2 });
  let solid = "", line = "";
  const dia = (x: number, y: number, s: number) => (solid += `M${r1(x)} ${r1(y - s)}L${r1(x + s)} ${r1(y)}L${r1(x)} ${r1(y + s)}L${r1(x - s)} ${r1(y)}Z`);
  for (const [x, y, dx, dy] of [[24, 24, 1, 1], [w - 24, 24, -1, 1], [24, h - 24, 1, -1], [w - 24, h - 24, -1, -1]]) {
    dia(x, y, 8);
    const pt = (u: number, v: number) => `${x + u * dx} ${y + v * dy}`;
    line += `M${pt(4, 4)}Q${pt(24, 3)} ${pt(39, 22)}T${pt(78, 13)}M${pt(4, 4)}Q${pt(3, 24)} ${pt(22, 39)}T${pt(13, 78)}`;
    for (const offset of [22, 36, 50]) {
      solid += `M${pt(offset, 8)}Q${pt(offset + 5, 0)} ${pt(offset + 13, 6)}Q${pt(offset + 6, 14)} ${pt(offset, 8)}Z`;
      solid += `M${pt(8, offset)}Q${pt(0, offset + 5)} ${pt(6, offset + 13)}Q${pt(14, offset + 6)} ${pt(8, offset)}Z`;
    }
  }
  for (const [x, y] of [[w / 2, 24], [w / 2, h - 24]]) {
    dia(x, y, 7);
    for (const side of [-1, 1]) {
      line += `M${x + side * 14} ${y}Q${x + side * 35} ${y - 12} ${x + side * 54} ${y}T${x + side * 94} ${y}`;
      dia(x + side * 101, y, 3);
    }
  }
  nodes.push({ k: "path", d: line, stroke: look.frame, sw: 2.5 });
  nodes.push({ k: "path", d: solid, fill: look.frame });
}

/** The score box: "মোট স্কোর" on a pill, the ratio large, the percentage on a pill. */
function scoreBox(x: number, y: number, bw: number, bh: number, look: Look, label: string, ratioText: string, pctText: string, nodes: Node[]) {
  nodes.push({ k: "rect", x: r1(x), y: r1(y), w: r1(bw), h: r1(bh), r: 12, fill: PASS.panel, stroke: look.frame, sw: 3 });
  nodes.push({ k: "rect", x: r1(x + 6), y: r1(y + 6), w: r1(bw - 12), h: r1(bh - 12), r: 8, stroke: look.gold, sw: 1.5 });
  const ph = bh * 0.24, pw = bw * 0.8;
  const pill2 = (py: number, t: string, font: "display" | "body") => {
    nodes.push({ k: "rect", x: r1(x + (bw - pw) / 2), y: r1(py), w: r1(pw), h: r1(ph), r: r1(ph / 2), fill: look.ribbon });
    const fs = fit(t, Math.round(ph * 0.58), pw * 0.86);
    nodes.push({ k: "text", x: r1(x + bw / 2), y: r1(py + ph / 2 + fs * 0.36), t, size: fs, font, weight: 700, fill: PASS.cream, anchor: "middle" });
  };
  pill2(y + bh * 0.08, label, "body");
  const rs = fit(ratioText, Math.round(bh * 0.3), bw * 0.84);
  nodes.push({ k: "text", x: r1(x + bw / 2), y: r1(y + bh * 0.5 + rs * 0.36), t: ratioText, size: rs, font: "display", weight: 700, fill: look.title, anchor: "middle" });
  pill2(y + bh * 0.68, pctText, "display");
}

function buildForeign(input: CardInput, plate: Extract<PlateSpec, { kind: "lifetime" }>): Scene {
  const { lang, size, sample } = input;
  const { w, h } = SIZES[size];
  const S = STRINGS[lang];
  const cat = plate.category;
  const look = lookFor(cat.cc);
  const { ids, heads, sections, score } = passSections(plate, input.ids, lang);
  const facts = plateFacts(plate, ids, lang);
  const title = ownerTitle(input.displayName?.slice(0, 40), lang);
  const nodes: Node[] = [];
  const text = (x: number, y: number, t: string, sz: number, font: "display" | "body", weight: 400 | 700, fill: string, anchor: "start" | "middle" | "end" = "middle", o?: number) =>
    nodes.push({ k: "text", x: r1(x), y: r1(y), t, size: sz, font, weight, fill, anchor, o });
  const ratioText = ratio(score.tasted, score.total, lang);
  const pctText = pct1(score.tasted, score.total, lang);
  const countryName = cat[lang]; // "থাই খাবার"
  const ribbon = (cx: number, y: number, rs: number) => {
    const rh = Math.round(rs * 1.75), rw = textUnits(S.tastedName) * rs + rs * 2.4;
    nodes.push({ k: "rect", x: r1(cx - rw / 2), y: r1(y), w: r1(rw), h: rh, r: 6, fill: look.ribbon, stroke: look.gold, sw: 3 });
    // small notched ends, like a banner
    const m = rh * 0.32;
    nodes.push({ k: "path", d: `M${r1(cx - rw / 2 - m)} ${r1(y + rh / 2)}L${r1(cx - rw / 2)} ${r1(y + rh / 2 - m)}L${r1(cx - rw / 2)} ${r1(y + rh / 2 + m)}ZM${r1(cx + rw / 2 + m)} ${r1(y + rh / 2)}L${r1(cx + rw / 2)} ${r1(y + rh / 2 - m)}L${r1(cx + rw / 2)} ${r1(y + rh / 2 + m)}Z`, fill: look.gold });
    text(cx, y + rh / 2 + rs * 0.36, S.tastedName, rs, "display", 700, PASS.cream);
    return rh;
  };

  countryFrame(w, h, look, nodes);

  let box: PassBox;
  let sampleY = 0;

  if (size === "og") {
    // x = 78 keeps the heading clear of the corner ornament
    text(78, 94, title, fit(title, 50, 680), "display", 700, look.title, "start");
    const rs = 24, rw = textUnits(S.tastedName) * rs + rs * 2.4;
    ribbon(78 + rw / 2 + 10, 112, rs);
    const fh = 46, fw = 74;
    drawFlag(cat.cc, 78, 172, fw, fh, nodes);
    const ns = fit(countryName, 40, 330);
    text(78 + fw + 22, 195 + ns * 0.36, countryName, ns, "display", 700, look.title, "start");
    drawLandmark(cat.cc, 490, 112, 290, 110, look.ink, nodes);
    scoreBox(808, 40, 336, 182, look, S.totalScore, ratioText, pctText, nodes);
    box = { x: 48, y: 238, w: w - 96, h: h - 238 - 98 };
  } else {
    const top = size === "story" ? 230 : 0;
    const k = size === "square" ? 1 : size === "portrait" ? 1.12 : 1.22;
    const titleY = top + Math.round(114 * k);
    text(w / 2, titleY, title, fit(title, Math.round(76 * k), w - 152), "display", 700, look.title);
    const sx = 56, by = titleY + 28;
    const stamp = drawStamp(sx, by + 15, k * 0.83, true, look.frame, nodes);
    const bw = r1(204 * k), bh = r1(139 * k), bx = w - 56 - bw;
    scoreBox(bx, by, bw, bh, look, S.totalScore, ratioText, pctText, nodes);
    const left = sx + stamp.w + 28, right = bx - 28, cx = (left + right) / 2;
    ribbon(cx, by, fit(S.tastedName, Math.round(29 * k), right - left - 75));
    // the flag beside "<দেশ> খাবার", between two thin rules
    const fh = Math.round(62 * k), fw = Math.round(fh * 1.6);
    const ns = fit(countryName, Math.round(52 * k), right - left - fw - 112);
    // full estimated width: at 0.9 the closing rule touched longer names such as "কোরিয়ান খাবার"
    const nw = textUnits(countryName) * ns;
    const gap = Math.round(26 * k);
    const groupW = fw + gap + 3 + gap + nw + gap + 3;
    const gx = cx - groupW / 2, ly = by + Math.round(64 * k);
    drawFlag(cat.cc, r1(gx), ly, fw, fh, nodes);
    const bar1 = gx + fw + gap, bar2 = bar1 + 3 + gap + nw + gap;
    nodes.push({ k: "path", d: `M${r1(bar1)} ${ly + 4}L${r1(bar1)} ${ly + fh - 4}M${r1(bar2)} ${ly + 4}L${r1(bar2)} ${ly + fh - 4}`, stroke: look.frame, sw: 3 });
    text(bar1 + 3 + gap, ly + fh / 2 + ns * 0.36, countryName, ns, "display", 700, look.title, "start");
    const lh = size === "story" ? 180 : size === "portrait" ? 145 : 104;
    const lyTop = by + bh + 10;
    const bottom = size === "story" ? h - 250 : h - 122;
    const footerLandmark = cat.cc === "kr";
    const landmarkY = footerLandmark ? bottom - lh : lyTop;
    drawLandmark(cat.cc, 56, landmarkY, w - 112, lh, look.ink, nodes, true);
    sampleY = landmarkY + lh - 20;
    const boxY = footerLandmark ? lyTop + 6 : lyTop + lh + 14;
    const gridEnd = footerLandmark ? landmarkY - 14 : bottom;
    box = { x: 48, y: boxY, w: w - 96, h: gridEnd - boxY };
  }

  const showcase = size !== "og" && ids.length >= 4 && ids.length <= 9;
  const o: DrawOptions = {
    headH: 0, gap: size === "og" ? 10 : 14, pad: 0, bandGap: 0,
    minTile: size === "og" ? 52 : 80,
    maxTile: showcase ? Math.floor((box.w - 28) / 3) : size === "og" ? 280 : 270,
    maxColumns: showcase ? 3 : undefined,
    labelFrom: showcase ? Infinity : 150,
    headMinW: 0, bare: true, stamp: PASS.paper,
  };
  const L = drawSections(sections, heads, box, o, lang, nodes);
  if (ids.length === 0) {
    nodes.push({ k: "rect", x: box.x, y: box.y, w: box.w, h: box.h, r: 14, fill: PASS.panel, stroke: look.gold, sw: 2 });
    text(box.x + box.w / 2, box.y + box.h / 2 + 12, S.emptyPlateTitle, fit(S.emptyPlateTitle, 48, box.w * 0.7), "display", 700, look.title);
  }
  const pad = size === "og" ? 40 : 48;
  const mark = domainMark(size, w, h, pad, look.ribbon, PASS.cream, PASS.paper, nodes);
  if (sample) {
    // marks demo pictures; sits over the trees at the left of the landmark, or mid-bottom on the link preview
    const fs = size === "og" ? 22 : 28;
    const bw = textUnits(S.sample) * fs + fs * 1.9;
    if (size === "og") pill(r1(w / 2 + 60), r1(mark.y + mark.h / 2), S.sample, fs, PASS.cream, "#8F3322", nodes, "#A83E2A");
    else pill(r1(64 + bw / 2), r1(sampleY), S.sample, fs, PASS.cream, "#8F3322", nodes, "#A83E2A");
  }
  const foot = [facts.badge, L.more > 0 ? moreCount(L.more, lang) : ""].filter(Boolean).join(" · ");
  if (foot) {
    // starts right of the corner ornament, except on the story size where the line sits well above it
    const fx = size === "story" ? pad + 8 : 112;
    const fs = fit(foot, size === "og" ? 30 : size === "story" ? 42 : 38, mark.x - fx - 22);
    text(fx, mark.y + mark.h / 2 + fs * 0.34, foot, fs, "display", 700, look.title, "start");
  }
  const names = ids.map((id) => getDish(id)![lang]);
  const alt = [title, S.tastedName, countryName, `${S.totalScore} ${ratioText} (${pctText})`, facts.badge, names.slice(0, 8).join(", ")].filter(Boolean).join(". ");
  return { w, h, bg: PASS.paper, nodes, shown: L.shown, more: L.more, alt };
}

function buildPassport(input: CardInput, plate: Extract<PlateSpec, { kind: "lifetime" | "passport" }>): Scene {
  if (isForeignAlbum(plate)) return buildForeign(input, plate as Extract<PlateSpec, { kind: "lifetime" }>);
  const { lang, size, sample } = input;
  const { w, h } = SIZES[size];
  const S = STRINGS[lang];
  const { ids, heads, sections, score } = passSections(plate, input.ids, lang);
  const facts = plateFacts(plate, ids, lang);
  const title = ownerTitle(input.displayName?.slice(0, 40), lang);
  const nodes: Node[] = [];
  const text = (x: number, y: number, t: string, sz: number, font: "display" | "body", weight: 400 | 700, fill: string, anchor: "start" | "middle" | "end" = "middle", o?: number) =>
    nodes.push({ k: "text", x, y, t, size: sz, font, weight, fill, anchor, o });
  const ratioText = ratio(score.tasted, score.total, lang);
  const pctText = pct1(score.tasted, score.total, lang);
  const foreign = heads.some((hd) => hd.cc !== "" && hd.cc !== HOME_COUNTRY);

  passFrame(w, h, nodes);

  let box: PassBox;
  let o: DrawOptions;
  if (size === "og") {
    text(56, 100, title, fit(title, 54, 650), "display", 700, PASS.maroon, "start");
    const rs = 26, rw = textUnits(S.tastedName) * rs + rs * 1.8;
    nodes.push({ k: "rect", x: 56, y: 124, w: r1(rw), h: 46, r: 23, fill: PASS.green, stroke: PASS.brass, sw: 3 });
    text(r1(56 + rw / 2), 156, S.tastedName, rs, "display", 700, PASS.cream);
    // score box, top right
    nodes.push({ k: "rect", x: 772, y: 46, w: 372, h: 126, r: 14, fill: PASS.panel, stroke: PASS.brass, sw: 3 });
    text(958, 88, S.totalScore, 26, "body", 700, PASS.green);
    const line = `${ratioText} · ${pctText}`;
    text(958, 146, line, fit(line, 50, 330), "display", 700, PASS.maroon);
    box = { x: 44, y: 190, w: 1112, h: 356 };
    o = { headH: 48, gap: 8, pad: 12, bandGap: 12, minTile: 70, maxTile: 190, labelFrom: 150, headMinW: 300 };
  } else {
    const top = size === "story" ? 230 : 0;
    const k = size === "square" ? 1 : size === "portrait" ? 1.12 : 1.22;
    // stamps in the top corners: "FOOD ALBUM" for home food, "FOOD PASSPORT" once another country's food is on the page
    const sx = 48, sy = top + 46;
    const { w: sw2, h: sh } = drawStamp(sx, sy, k, foreign, "#A83E2A", nodes);
    const cr = r1(48 * k), ccx = r1(w - 48 - cr), ccy = r1(sy + sh / 2);
    nodes.push({ k: "circle", cx: ccx, cy: ccy, r: cr, stroke: "#A83E2A", sw: 4, o: 0.75 });
    nodes.push({ k: "circle", cx: ccx, cy: ccy, r: r1(cr - 8), stroke: "#A83E2A", sw: 1.5, o: 0.75, dash: [4, 4] });
    const countText = num(score.tasted, lang);
    text(ccx, r1(ccy + cr * 0.12), countText, fit(countText, Math.round(cr * 0.8), cr * 1.3), "display", 700, "#A83E2A", "middle", 0.85);
    const unit = lang === "bn" ? "পদ" : "dishes";
    text(ccx, r1(ccy + cr * 0.56), unit, Math.round(cr * 0.32), "body", 700, "#A83E2A", "middle", 0.85);

    const titleY = top + Math.round(112 * k);
    text(w / 2, titleY, title, fit(title, Math.round(62 * k), (w - 2 * (sx + sw2 + 24)) * (lang === "bn" ? 1 : 0.86)), "display", 700, PASS.maroon);
    // ribbon
    const rs = Math.round(30 * k), rh = Math.round(rs * 1.8), rw = textUnits(S.tastedName) * rs + rs * 2.2;
    const ry = titleY + Math.round(26 * k);
    nodes.push({ k: "rect", x: r1(w / 2 - rw / 2), y: ry, w: r1(rw), h: rh, r: r1(rh / 2), fill: PASS.green, stroke: PASS.brass, sw: 3 });
    text(w / 2, r1(ry + rh / 2 + rs * 0.36), S.tastedName, rs, "display", 700, PASS.cream);
    // score bar: label | ratio | percentage
    const fsL = Math.round(28 * k), fsN = Math.round(40 * k), bh = Math.round(66 * k), px = Math.round(26 * k);
    const segs = [
      { t: S.totalScore, fs: fsL, font: "body" as const, fill: PASS.green },
      { t: ratioText, fs: fsN, font: "display" as const, fill: PASS.maroon },
      { t: pctText, fs: fsN, font: "display" as const, fill: PASS.maroon },
    ].map((s) => ({ ...s, w: textUnits(s.t) * s.fs + px * 2 }));
    const bw = segs.reduce((a, s) => a + s.w, 0);
    const by = ry + rh + Math.round(18 * k);
    nodes.push({ k: "rect", x: r1(w / 2 - bw / 2), y: by, w: r1(bw), h: bh, r: 14, fill: PASS.panel, stroke: PASS.brass, sw: 3 });
    nodes.push({ k: "rect", x: r1(w / 2 - bw / 2 + 6), y: by + 6, w: r1(bw - 12), h: bh - 12, r: 9, stroke: PASS.maroon, sw: 1.2, o: 0.7 });
    let x = w / 2 - bw / 2;
    segs.forEach((s, i) => {
      text(r1(x + s.w / 2), r1(by + bh / 2 + s.fs * 0.36), s.t, s.fs, s.font, 700, s.fill);
      x += s.w;
      if (i < segs.length - 1) nodes.push({ k: "path", d: `M${r1(x)} ${by + 14}L${r1(x)} ${by + bh - 14}`, stroke: PASS.brass, sw: 2 });
    });
    const boxY = by + bh + Math.round(22 * k);
    const bottom = size === "story" ? h - 250 : h - 112;
    box = { x: 44, y: boxY, w: w - 88, h: bottom - boxY };
    o = { headH: Math.round(58 * k), gap: 8, pad: 12, bandGap: 14, minTile: 84, maxTile: size === "square" ? 220 : 250, labelFrom: 150, headMinW: Math.round(340 * k) };
  }
  if (plate.kind === "passport" && sections.length > 1) {
    // several countries sit side by side, each with its own share of the page
    // (one country alone keeps the existing look)
    const many = sections.length > 6;
    o.perRow = size === "og" ? (many ? 5 : 3) : size === "square" && many ? 3 : 2;
    o.landmarks = foreign;
    o.minTile = size === "og" ? 44 : size === "square" ? 56 : 64;
    o.headH = Math.round(o.headH * 0.86);
  }

  const region = plate.kind === "lifetime" && isRegion(plate.category);
  let L: { shown: string[]; more: number };
  if (region) {
    // the local-food album: the map of Bangladesh with each dish pinned to its district
    L = drawMap(ids, box, { headH: o.headH, label: plate.category[lang], gap: size === "og" ? 4 : 6, minTile: size === "og" ? 40 : size === "square" ? 56 : 64, maxTile: size === "og" ? 120 : size === "story" ? 190 : 170, labelFrom: size === "og" ? 9999 : 92 }, lang, nodes);
    if (ids.length === 0) pill(r1(box.x + box.w / 2), r1(box.y + box.h / 2), S.emptyPlateTitle, size === "og" ? 26 : 34, PASS.panel, PASS.green, nodes, PASS.brass);
  } else {
    L = drawSections(sections, heads, box, o, lang, nodes);
    if (ids.length === 0) {
      nodes.push({ k: "rect", x: box.x, y: box.y, w: box.w, h: box.h, r: 14, fill: PASS.panel, stroke: PASS.brass, sw: 2 });
      text(r1(box.x + box.w / 2), r1(box.y + box.h / 2 + 12), S.emptyPlateTitle, fit(S.emptyPlateTitle, 48, box.w * 0.7), "display", 700, PASS.green);
    }
  }
  if (sample) {
    const fs = size === "og" ? 22 : 28;
    const bw = textUnits(S.sample) * fs + fs * 1.9;
    pill(r1(box.x + box.w - bw / 2 - 10), r1(box.y + o.headH / 2), S.sample, fs, PASS.cream, "#8F3322", nodes, "#A83E2A");
  }

  // bottom row: explorer title and, when some dishes did not fit, an accurate "+N more"
  const pad = size === "og" ? 40 : 48;
  const mark = domainMark(size, w, h, pad, PASS.green, PASS.cream, PASS.paper, nodes);
  const foot = [facts.badge, L.more > 0 ? moreCount(L.more, lang) : ""].filter(Boolean).join(" · ");
  if (foot) {
    const fs = fit(foot, size === "og" ? 30 : size === "story" ? 42 : 38, mark.x - pad - 30);
    text(pad + 8, r1(mark.y + mark.h / 2 + fs * 0.34), foot, fs, "display", 700, PASS.maroon, "start");
  }

  const names = ids.map((id) => getDish(id)![lang]);
  const perCountry = plate.kind === "passport" ? heads.map((hd) => hd.label).join(", ") : "";
  const alt = [title, S.tastedName, plate.kind === "lifetime" ? facts.title : "", `${S.totalScore} ${ratioText} (${pctText})`, perCountry, facts.badge, names.slice(0, 8).join(", ")].filter(Boolean).join(". ");
  return { w, h, bg: PASS.paper, nodes, shown: L.shown, more: L.more, alt };
}

// ---------- the favourites album: an album page like the country albums, in its own wine-and-rose colours

/** Colours of the favourites album. Text colours pass 4.5:1 on its paper (tested). */
export const FAV = {
  paper: "#FBEEEA", panel: "#FFF8F4", frame: "#7E2A4A", gold: "#C49A52", title: "#6E2340",
  ribbon: "#9B3A5C", tile: "#4E1F33", tileLine: "#A2607A", heart: "#B8476A", cream: "#FFF7E9",
};

/** A small heart, point down, centred on (cx, cy), s wide. */
function heart(cx: number, cy: number, s: number): string {
  const h = s / 2;
  return `M${r1(cx)} ${r1(cy + h * 0.9)}C${r1(cx - h * 1.2)} ${r1(cy + h * 0.1)} ${r1(cx - h * 0.9)} ${r1(cy - h * 0.9)} ${r1(cx)} ${r1(cy - h * 0.35)}C${r1(cx + h * 0.9)} ${r1(cy - h * 0.9)} ${r1(cx + h * 1.2)} ${r1(cy + h * 0.1)} ${r1(cx)} ${r1(cy + h * 0.9)}Z`;
}

/** Double frame with a heart in each corner and a row of three small hearts at the top and bottom middle. */
function favFrame(w: number, h: number, nodes: Node[]) {
  nodes.push({ k: "rect", x: 12, y: 12, w: w - 24, h: h - 24, r: 6, stroke: FAV.frame, sw: 6 });
  nodes.push({ k: "rect", x: 24, y: 24, w: w - 48, h: h - 48, r: 4, stroke: FAV.gold, sw: 2 });
  let d = "", line = "";
  for (const [x, y] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) d += heart(x, y, 22);
  for (const y of [24, h - 24]) {
    d += heart(w / 2, y, 16) + heart(w / 2 - 26, y, 10) + heart(w / 2 + 26, y, 10);
    line += `M${r1(w / 2 - 110)} ${y}L${r1(w / 2 - 40)} ${y}M${r1(w / 2 + 40)} ${y}L${r1(w / 2 + 110)} ${y}`;
  }
  nodes.push({ k: "path", d: line, stroke: FAV.frame, sw: 2.5 });
  nodes.push({ k: "path", d, fill: FAV.heart, stroke: FAV.cream, sw: 1.5 });
}

/** Round badge with the number of dishes (the favourites album has no score). */
function favCount(cx: number, cy: number, r: number, n: number, lang: Lang, nodes: Node[]) {
  nodes.push({ k: "circle", cx: r1(cx), cy: r1(cy), r: r1(r), fill: FAV.panel, stroke: FAV.frame, sw: 4 });
  nodes.push({ k: "circle", cx: r1(cx), cy: r1(cy), r: r1(r - 8), stroke: FAV.gold, sw: 1.5, dash: [4, 4] });
  const t = num(n, lang);
  nodes.push({ k: "text", x: r1(cx), y: r1(cy + r * 0.14), t, size: fit(t, Math.round(r * 0.78), r * 1.3), font: "display", weight: 700, fill: FAV.title, anchor: "middle" });
  nodes.push({ k: "text", x: r1(cx), y: r1(cy + r * 0.58), t: lang === "bn" ? "পদ" : n === 1 ? "dish" : "dishes", size: Math.round(r * 0.3), font: "body", weight: 700, fill: FAV.title, anchor: "middle" });
}

function buildFavorites(input: CardInput): Scene {
  const { plate, lang, size, sample } = input;
  const { w, h } = SIZES[size];
  const S = STRINGS[lang];
  const ids = canonicalIds(input.ids).filter((id) => getDish(id));
  const title = ownerTitle(input.displayName?.slice(0, 40), lang);
  const albumName = plateName(plate, lang); // "আমার পছন্দের খাবার"
  const nodes: Node[] = [];
  const text = (x: number, y: number, t: string, sz: number, font: "display" | "body", weight: 400 | 700, fill: string, anchor: "start" | "middle" | "end" = "middle") =>
    nodes.push({ k: "text", x: r1(x), y: r1(y), t, size: sz, font, weight, fill, anchor });
  const ribbon = (cx: number, y: number, rs: number) => {
    const rh = Math.round(rs * 1.8), rw = textUnits(albumName) * rs + rs * 2.6;
    nodes.push({ k: "rect", x: r1(cx - rw / 2), y: r1(y), w: r1(rw), h: rh, r: r1(rh / 2), fill: FAV.ribbon, stroke: FAV.gold, sw: 3 });
    nodes.push({ k: "path", d: heart(cx - rw / 2 + rs * 0.85, y + rh / 2, rs * 0.62) + heart(cx + rw / 2 - rs * 0.85, y + rh / 2, rs * 0.62), fill: FAV.cream });
    text(cx, y + rh / 2 + rs * 0.36, albumName, rs, "display", 700, FAV.cream);
    return rh;
  };

  favFrame(w, h, nodes);

  let box: PassBox;
  let sampleAt: { x: number; y: number };
  if (size === "og") {
    text(64, 104, title, fit(title, 52, 720), "display", 700, FAV.title, "start");
    const rs = 26, rw = textUnits(albumName) * rs + rs * 2.6;
    ribbon(64 + rw / 2, 126, rs);
    favCount(1080, 112, 62, ids.length, lang, nodes);
    box = { x: 56, y: 206, w: w - 112, h: h - 206 - 100 };
    sampleAt = { x: w / 2 + 60, y: h - 68 };
  } else {
    const top = size === "story" ? 230 : 0;
    const k = size === "square" ? 1 : size === "portrait" ? 1.12 : 1.22;
    const cr = r1(52 * k);
    const titleY = top + Math.round(118 * k);
    text(w / 2, titleY, title, fit(title, Math.round(66 * k), w - 2 * (56 + cr * 2 + 20)), "display", 700, FAV.title);
    favCount(w - 64 - cr, titleY - Math.round(18 * k), cr, ids.length, lang, nodes);
    // a large heart opposite the count badge
    nodes.push({ k: "path", d: heart(64 + cr, titleY - Math.round(18 * k), cr * 1.5), fill: FAV.heart, stroke: FAV.gold, sw: 3 });
    const ry = titleY + Math.round(30 * k);
    const rh = ribbon(w / 2, ry, Math.round(32 * k));
    const boxY = ry + rh + Math.round(34 * k);
    const bottom = size === "story" ? h - 250 : h - 118;
    box = { x: 56, y: boxY, w: w - 112, h: bottom - boxY };
    sampleAt = { x: 0, y: boxY - Math.round(16 * k) };
  }

  const showcase = size !== "og" && ids.length >= 4 && ids.length <= 9;
  const o: DrawOptions = {
    headH: 0, gap: size === "og" ? 10 : 16, pad: 0, bandGap: 0,
    minTile: size === "og" ? 52 : 80,
    maxTile: showcase ? Math.floor((box.w - 32) / 3) : size === "og" ? 280 : 280,
    maxColumns: showcase ? 3 : undefined,
    labelFrom: size === "og" ? 9999 : 150,
    headMinW: 0, bare: true,
    tileFill: FAV.tile, tileLine: FAV.tileLine, labelFill: FAV.title,
  };
  const favSections = [{ id: "favorites", ids }];
  // centre the photos in the space they have (a few photos on the tall story size would otherwise sit at the top)
  const fitH = ids.length ? passportLayout(favSections, box, o).height : box.h;
  const gridBox = fitH < box.h ? { ...box, y: r1(box.y + (box.h - fitH) / 2), h: fitH } : box;
  const L = drawSections(favSections, [{ id: "favorites", label: "", cc: "" }], gridBox, o, lang, nodes);
  if (ids.length === 0) {
    nodes.push({ k: "rect", x: box.x, y: box.y, w: box.w, h: box.h, r: 16, fill: FAV.panel, stroke: FAV.gold, sw: 2 });
    nodes.push({ k: "path", d: heart(box.x + box.w / 2, box.y + box.h / 2 - 60, 70), fill: FAV.heart, o: 0.5 });
    text(box.x + box.w / 2, box.y + box.h / 2 + 40, S.emptyPlateTitle, fit(S.emptyPlateTitle, 48, box.w * 0.7), "display", 700, FAV.title);
  }
  const pad = size === "og" ? 40 : 48;
  const mark = domainMark(size, w, h, pad, FAV.frame, FAV.cream, FAV.paper, nodes);
  if (sample) {
    const fs = size === "og" ? 22 : 28;
    const bw = textUnits(S.sample) * fs + fs * 1.9;
    pill(r1(size === "og" ? sampleAt.x : box.x + box.w - bw / 2), r1(sampleAt.y), S.sample, fs, FAV.cream, FAV.title, nodes, FAV.ribbon);
  }
  // bottom left: how many dishes, and an accurate "+N more" when some did not fit
  const foot = [dishCount(ids.length, lang), L.more > 0 ? moreCount(L.more, lang) : ""].filter(Boolean).join(" · ");
  const fx = size === "story" ? pad + 8 : 80;
  const fs = fit(foot, size === "og" ? 30 : size === "story" ? 42 : 38, mark.x - fx - 22);
  text(fx, mark.y + mark.h / 2 + fs * 0.34, foot, fs, "display", 700, FAV.title, "start");

  const names = ids.map((id) => getDish(id)![lang]);
  const alt = [title, albumName, dishCount(ids.length, lang), names.slice(0, 8).join(", ")].filter(Boolean).join(". ");
  return { w, h, bg: FAV.paper, nodes, shown: L.shown, more: L.more, alt };
}

function selection(plate: PlateSpec, idsIn: string[]) {
  const ids = canonicalIds(idsIn).filter((id) => plate.kind !== "lifetime" || getDish(id)!.cats.includes(plate.category.id));
  const { shown, more } = representatives(ids);
  return { ids, shown, more, layout: slotsFor(shown.length) };
}

function drawPlate(theme: ThemeId, cx: number, cy: number, R: number, sel: ReturnType<typeof selection>, nodes: Node[]) {
  tableware(theme, cx, cy, R, sel.layout.ringCounts, nodes);
  sel.layout.slots.forEach((s, i) => {
    const x = r1(cx + s.x * R), y = r1(cy + s.y * R), r = r1(s.r * R);
    if (isPhoto(sel.shown[i])) {
      // a photo already shows its own plate or bowl: it sits straight on the thali with a soft shadow
      nodes.push({ k: "circle", cx: r1(x + r * 0.03), cy: r1(y + r * 0.07), r: r1(r * 1.01), fill: "#2A1D0A", o: 0.22 });
      nodes.push({ k: "circle", cx: x, cy: r1(y + r * 0.03), r: r1(r * 1.012), fill: "#2A1D0A", o: 0.3 });
      nodes.push({ k: "img", id: sel.shown[i], cx: x, cy: y, r });
      nodes.push({ k: "circle", cx: x, cy: y, r, stroke: "#FFFFFF", sw: r1(Math.max(1, r * 0.012)), o: 0.35 });
    } else {
      bowlRim(theme, x, y, r, nodes);
      nodes.push({ k: "img", id: sel.shown[i], cx: x, cy: y, r: r1(r * 0.93) });
    }
  });
}

function pill(cx: number, cy: number, label: string, fs: number, bg: string, fg: string, nodes: Node[], stroke?: string) {
  const w = textUnits(label) * fs + fs * 1.9, h = fs * 1.85;
  nodes.push({ k: "rect", x: r1(cx - w / 2), y: r1(cy - h / 2), w: r1(w), h: r1(h), r: r1(h / 2), fill: bg, stroke, sw: stroke ? 4 : undefined });
  nodes.push({ k: "text", x: cx, y: r1(cy + fs * 0.34), t: label, size: fs, font: "body", weight: 700, fill: fg, anchor: "middle" });
  return w;
}

export function buildCard(input: CardInput): Scene {
  const { plate, lang, size, sample } = input;
  if (isScored(plate)) return buildPassport(input, plate);
  if (plate.kind === "favorites") return buildFavorites(input);
  const theme = themeFor(plate);
  const T = THEMES[theme];
  const { w, h } = SIZES[size];
  const sel = selection(plate, input.ids);
  const { ids, shown, more } = sel;
  const facts = plateFacts(plate, ids, lang, input.date);
  const S = STRINGS[lang];
  const name = (input.displayName ?? "").trim().slice(0, 40);
  const nodes: Node[] = [];
  const text = (x: number, y: number, t: string, sz: number, font: "display" | "body", weight: 400 | 700, fill: string, anchor: "start" | "middle" | "end" = "middle", o?: number) =>
    nodes.push({ k: "text", x, y, t, size: sz, font, weight, fill, anchor, o });

  const G = {
    square: { cx: 540, cy: 596, R: 300, brandY: 74, titleY: 150, titleSize: 62, titleW: 800, pillY: 214, pillSize: 34, cloth: 210 },
    portrait: { cx: 540, cy: 690, R: 372, brandY: 96, titleY: 182, titleSize: 70, titleW: 800, pillY: 256, pillSize: 38, cloth: 230 },
    story: { cx: 540, cy: 930, R: 424, brandY: 276, titleY: 376, titleSize: 80, titleW: 880, pillY: 456, pillSize: 42, cloth: 250 },
    og: { cx: 318, cy: 318, R: 244, brandY: 0, titleY: 0, titleSize: 54, titleW: 520, pillY: 0, pillSize: 30, cloth: 150 },
  }[size];
  const pad = size === "og" ? 40 : 48;
  const bandY = size === "story" ? h - 252 : size === "og" ? h - 22 : h - 26;

  // paper, cloth corners, woven border
  if (size === "og") textile(w, 0, -1, 1, G.cloth, T, nodes);
  else {
    textile(0, 0, 1, 1, G.cloth, T, nodes);
    textile(w, 0, -1, 1, G.cloth * 0.62, T, nodes);
  }
  jamdani(size === "og" ? 0 : 0, w, bandY, size === "og" ? 8 : 10, T.cloth, T.cloth2, nodes);

  // plate
  drawPlate(theme, G.cx, G.cy, G.R, sel, nodes);
  if (ids.length === 0) {
    const onLeaf = theme === "special" || theme === "lifetime" || theme === "treat";
    text(G.cx, r1(G.cy + G.R * 0.03), S.emptyPlateTitle, fit(S.emptyPlateTitle, G.R * 0.17, G.R * 1.4), "display", 700, onLeaf ? "#FFF7E9" : "#173D32");
  }
  if (more > 0) pill(G.cx, r1(G.cy + G.R * 0.985), moreCount(more, lang), Math.round(G.R * 0.105), T.badgeBg, T.badgeText, nodes, T.bg);
  if (sample) {
    const fs = Math.round(G.R * 0.1);
    const bw = textUnits(S.sample) * fs + fs * 1.9;
    pill(r1(G.cx - G.R * 0.98 + bw / 2), r1(G.cy - G.R * 0.86), S.sample, fs, "#FFF7E9", "#8F3322", nodes, "#A83E2A");
  }

  // words
  // the heading carries the person's name: "ইমরান-এর খাবারের অ্যালবাম"
  const brand = ownerTitle(name, lang);
  const names = ids.map((id) => getDish(id)![lang]);
  const pillLabel = facts.countLine;
  const flourish = (cx: number, y: number, half: number, gap: number) => {
    // short brass rules either side of the pill, each ending in a small diamond
    let d = "", dm = "";
    for (const s of [-1, 1]) {
      const a = cx + s * gap, b = cx + s * (gap + half);
      d += `M${r1(a)} ${y}L${r1(b)} ${y}`;
      dm += `M${r1(b)} ${y - 6}L${r1(b + 6)} ${y}L${r1(b)} ${y + 6}L${r1(b - 6)} ${y}Z`;
    }
    nodes.push({ k: "path", d, stroke: "#B4862F", sw: 3 });
    nodes.push({ k: "path", d: dm, fill: "#B4862F" });
  };

  if (size === "og") {
    const x = 620, maxW = 520;
    text(x, 112, brand, fit(brand, 28, maxW), "body", 700, T.accent, "start");
    text(x, 184, facts.title, fit(facts.title, 58, maxW), "display", 700, T.title, "start");
    const pw = textUnits(pillLabel) * G.pillSize + G.pillSize * 1.9;
    pill(r1(x + pw / 2), 240, pillLabel, G.pillSize, T.pillBg, T.pillText, nodes);
    let y = 268;
    if (facts.badge) text(x, (y += 54), facts.badge, fit(facts.badge, 42, maxW), "display", 700, T.accent, "start");
    if (facts.detailLine) text(x, (y += 48), facts.detailLine, 30, "body", 400, T.text, "start");
    // the dish list is shown only when every dish fits: a partial list would misrepresent the plate
    const room = Math.floor((530 - y - 20) / 40);
    const list = names.length <= Math.min(4, room) ? names : [];
    list.forEach((n, i) => text(x, y + 48 + i * 40, "· " + n, fit("· " + n, 27, maxW), "body", 400, T.text, "start", 0.9));
  } else {
    const bs = size === "story" ? 38 : 34;
    text(w / 2, G.brandY, brand, fit(brand, bs, w - 2 * G.cloth * 0.9), "body", 700, T.accent);
    text(w / 2, G.titleY, facts.title, fit(facts.title, G.titleSize, G.titleW), "display", 700, T.title);
    const pw = pill(w / 2, G.pillY, pillLabel, G.pillSize, T.pillBg, T.pillText, nodes);
    flourish(w / 2, G.pillY, 70, pw / 2 + 22);

    const lines: { t: string; display: boolean }[] = [];
    if (facts.badge) lines.push({ t: facts.badge, display: true });
    if (facts.detailLine) lines.push({ t: facts.detailLine, display: false });

    if (size === "square") {
      // facts at bottom left, domain at bottom right
      lines.slice(0, 2).forEach((l, i) =>
        text(pad + 8, 968 + i * 46, l.t, fit(l.t, l.display ? 40 : 34, 620), l.display ? "display" : "body", l.display || i === 0 ? 700 : 400, l.display ? T.accent : T.text, "start")
      );
    } else {
      const big = size === "story";
      let y = G.cy + G.R + (big ? 70 : 52);
      for (const l of lines) {
        y += l.display ? (big ? 70 : 58) : big ? 56 : 46;
        text(w / 2, r1(y), l.t, fit(l.t, l.display ? (big ? 60 : 50) : big ? 40 : 34, 900), l.display ? "display" : "body", l.display ? 700 : 400, l.display ? T.accent : T.text);
      }
      // dish names in two columns, only when the whole list fits
      const rowH = big ? 54 : 46;
      const limitY = big ? h - 300 : h - 130;
      const rows = Math.max(0, Math.floor((limitY - (y + 30)) / rowH));
      const list = names.length <= rows * 2 ? names : [];
      const fs = big ? 34 : 30;
      list.forEach((n, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        text(col === 0 ? w / 2 - 30 : w / 2 + 30, r1(y + 60 + row * rowH), n, fit(n, fs, 440), "body", 400, T.text, col === 0 ? "end" : "start", 0.92);
      });
      if (list.length > 1) {
        const rowsUsed = Math.ceil(list.length / 2);
        nodes.push({ k: "path", d: `M${w / 2} ${r1(y + 32)}L${w / 2} ${r1(y + 32 + rowsUsed * rowH - 8)}`, stroke: "#B4862F", sw: 2, o: 0.7 });
      }
    }
  }

  // domain mark: bottom right, inset from the edge, on its own solid pill so it stays readable
  domainMark(size, w, h, pad, T.markBg, T.markText, T.bg, nodes);

  const alt = [brand, facts.title, facts.countLine, facts.detailLine, facts.badge, names.slice(0, 8).join(", ")].filter(Boolean).join(". ");
  return { w, h, bg: T.bg, nodes, shown, more, alt };
}

/** Just the thali, without card text: used for the small live preview. */
export function buildPlateOnly(plate: PlateSpec, idsIn: string[], lang: Lang): Scene {
  if (isScored(plate)) {
    // scored plates preview as the same tile sections the finished picture uses
    const { ids, heads, sections } = passSections(plate, idsIn, lang);
    const nodes: Node[] = [];
    const box = { x: 8, y: 8, w: 484, h: 484 };
    if (plate.kind === "lifetime" && isRegion(plate.category)) {
      const M = drawMap(ids, box, { headH: 0, label: "", gap: 4, minTile: 34, maxTile: 110, labelFrom: 9999 }, lang, nodes);
      if (ids.length === 0) pill(250, 250, STRINGS[lang].emptyPlateShort, 30, PASS.panel, PASS.green, nodes, PASS.brass);
      const alt = ids.length ? ids.map((id) => getDish(id)![lang]).join(", ") : STRINGS[lang].emptyPlateTitle;
      return { w: 500, h: 500, bg: "none", nodes, shown: M.shown, more: 0, alt };
    }
    const foreign = isForeignAlbum(plate);
    const L = drawSections(
      sections,
      heads,
      box,
      foreign
        ? { headH: 0, gap: 8, pad: 0, bandGap: 0, minTile: 40, maxTile: 150, labelFrom: 9999, headMinW: 0, bare: true, stamp: "#FFF7E9" }
        : { headH: 46, gap: 6, pad: 10, bandGap: 10, minTile: plate.kind === "passport" && sections.length > 1 ? 34 : 50, maxTile: 150, labelFrom: 9999, headMinW: 250, perRow: plate.kind === "passport" ? 2 : undefined },
      lang,
      nodes
    );
    if (ids.length === 0) {
      nodes.push({ k: "rect", x: box.x, y: box.y, w: box.w, h: box.h, r: 14, fill: PASS.panel, stroke: PASS.brass, sw: 3 });
      nodes.push({ k: "text", x: 250, y: 262, t: STRINGS[lang].emptyPlateShort, size: fit(STRINGS[lang].emptyPlateShort, 36, 400), font: "display", weight: 700, fill: PASS.green, anchor: "middle" });
    }
    if (L.more > 0) pill(250, 466, moreCount(L.more, lang), 26, "#A83E2A", "#FFFFFF", nodes, "#FFF7E9");
    const alt = ids.length ? ids.map((id) => getDish(id)![lang]).join(", ") : STRINGS[lang].emptyPlateTitle;
    return { w: 500, h: 500, bg: "none", nodes, shown: L.shown, more: L.more, alt };
  }
  if (plate.kind === "favorites") {
    // the favourites album previews as the same wine-coloured tiles its picture uses
    const ids = canonicalIds(idsIn).filter((id) => getDish(id));
    const nodes: Node[] = [];
    const box = { x: 8, y: 8, w: 484, h: 484 };
    const L = drawSections([{ id: "favorites", ids }], [{ id: "favorites", label: "", cc: "" }], box, { headH: 0, gap: 8, pad: 0, bandGap: 0, minTile: 40, maxTile: 150, labelFrom: 9999, headMinW: 0, bare: true, tileFill: FAV.tile, tileLine: FAV.tileLine }, lang, nodes);
    if (ids.length === 0) {
      nodes.push({ k: "rect", x: box.x, y: box.y, w: box.w, h: box.h, r: 14, fill: FAV.panel, stroke: FAV.gold, sw: 3 });
      nodes.push({ k: "path", d: heart(250, 200, 60), fill: FAV.heart, o: 0.5 });
      nodes.push({ k: "text", x: 250, y: 290, t: STRINGS[lang].emptyPlateShort, size: fit(STRINGS[lang].emptyPlateShort, 36, 400), font: "display", weight: 700, fill: FAV.title, anchor: "middle" });
    }
    if (L.more > 0) pill(250, 466, moreCount(L.more, lang), 26, FAV.ribbon, "#FFFFFF", nodes, FAV.cream);
    const alt = ids.length ? ids.map((id) => getDish(id)![lang]).join(", ") : STRINGS[lang].emptyPlateTitle;
    return { w: 500, h: 500, bg: "none", nodes, shown: L.shown, more: L.more, alt };
  }
  const theme = themeFor(plate);
  const sel = selection(plate, idsIn);
  const nodes: Node[] = [];
  const cx = 250, cy = 246, R = 230;
  drawPlate(theme, cx, cy, R, sel, nodes);
  if (sel.more > 0) pill(cx, r1(cy + R * 0.9), moreCount(sel.more, lang), 26, "#A83E2A", "#FFFFFF", nodes, "#FFF7E9");
  const alt = sel.ids.length ? sel.ids.map((id) => getDish(id)![lang]).join(", ") : STRINGS[lang].emptyPlateTitle;
  return { w: 500, h: 500, bg: "none", nodes, shown: sel.shown, more: sel.more, alt };
}
