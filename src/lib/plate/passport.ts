// Layout of the passport-style plates: one framed section per country (or category),
// each with a heading and a grid of square photo tiles. Pure arithmetic, no drawing,
// so the numbers can be tested on their own.
import { canonicalIds } from "../catalog";
import { representatives } from "./layout";

export type PassSection = { id: string; ids: string[] };
export type PassBox = { x: number; y: number; w: number; h: number };
export type PassOptions = {
  /** Height of a section heading (flag + name + ratio). */
  headH: number;
  /** Space between tiles. */
  gap: number;
  /** Space between a section's frame and its tiles. */
  pad: number;
  /** Space between sections. */
  bandGap: number;
  /** Tiles are never drawn smaller than this; dishes that do not fit are counted in `more`. */
  minTile: number;
  maxTile: number;
  /** Dish names are written under tiles of at least this size. */
  labelFrom: number;
  /** Room a heading needs, so narrow sections still fit their flag and name. */
  headMinW: number;
  maxColumns?: number;
};
export type PassTile = { id: string; x: number; y: number };
/** plus: where the "+N" tile goes when some of this section's dishes did not fit (side-by-side layout only). */
export type PassCell = { id: string; x: number; y: number; w: number; h: number; tiles: PassTile[]; hidden: number; plus?: { x: number; y: number } };
export type PassLayout = { cells: PassCell[]; tile: number; labelH: number; height: number; shown: string[]; more: number };

type Item = { i: number; cols: number; rows: number; w: number };
type Band = { items: Item[]; rows: number; h: number };

const labelHeight = (t: number, o: PassOptions) => (t >= o.labelFrom ? Math.round(t * 0.2) : 0);

/** Sections flow left to right like words in a paragraph: small ones share a row, big ones take a full row. */
function arrange(caps: number[], box: PassBox, t: number, o: PassOptions): { bands: Band[]; H: number } {
  const step = t + o.gap;
  const C = Math.max(1, Math.min(o.maxColumns ?? Infinity, Math.floor((box.w - 2 * o.pad + o.gap) / step)));
  const headCols = Math.min(C, Math.ceil((o.headMinW + o.gap) / step));
  const rowH = t + labelHeight(t, o) + o.gap;
  const bands: Band[] = [];
  let cur: Band | null = null;
  let used = 0;
  caps.forEach((cap, i) => {
    const cols = Math.max(headCols, Math.min(cap, C));
    const rows = Math.ceil(cap / cols);
    const w = cols * step - o.gap + 2 * o.pad;
    if (!cur || used + o.bandGap + w > box.w) {
      cur = { items: [], rows: 0, h: 0 };
      bands.push(cur);
      used = 0;
    } else used += o.bandGap;
    cur.items.push({ i, cols, rows, w });
    cur.rows = Math.max(cur.rows, rows);
    used += w;
  });
  let H = 0;
  for (const b of bands) {
    b.h = o.headH + b.rows * rowH - o.gap + o.pad;
    H += b.h;
  }
  H += Math.max(0, bands.length - 1) * o.bandGap;
  return { bands, H };
}

/** Finds the biggest tile size at which everything fits the box. If even the smallest size
 *  is not enough, the longest sections are shortened and the left-out dishes are counted. */
export function passportLayout(sectionsIn: PassSection[], box: PassBox, o: PassOptions): PassLayout {
  const sections = sectionsIn.filter((s) => s.ids.length > 0);
  if (sections.length === 0) return { cells: [], tile: o.minTile, labelH: 0, height: 0, shown: [], more: 0 };
  const caps = sections.map((s) => s.ids.length);
  let t = o.maxTile;
  let fit = arrange(caps, box, t, o);
  while (fit.H > box.h && t > o.minTile) {
    t = Math.max(o.minTile, t - 2);
    fit = arrange(caps, box, t, o);
  }
  if (fit.H > box.h) {
    const C = Math.max(1, Math.min(o.maxColumns ?? Infinity, Math.floor((box.w - 2 * o.pad + o.gap) / (t + o.gap))));
    // With very many countries even one tile each may not fit: then headings are allowed
    // less room, so more sections share a row, and the shortening starts again.
    for (const narrow of [1, 0.75, 0.55, 0.4, 0.25]) {
      const on = { ...o, headMinW: o.headMinW * narrow };
      sections.forEach((s, i) => (caps[i] = s.ids.length));
      fit = arrange(caps, box, t, on);
      for (let guard = 0; guard < 5000 && fit.H > box.h; guard++) {
        let big = 0;
        for (let i = 1; i < caps.length; i++) if (caps[i] > caps[big]) big = i;
        if (caps[big] <= 1) break;
        // drop one whole row from a multi-row section, otherwise one tile
        caps[big] = caps[big] > C ? (Math.ceil(caps[big] / C) - 1) * C : caps[big] - 1;
        fit = arrange(caps, box, t, on);
      }
      if (fit.H <= box.h) break;
    }
  }

  const step = t + o.gap;
  const labelH = labelHeight(t, o);
  const rowH = t + labelH + o.gap;
  const cells: PassCell[] = [];
  let y = box.y + Math.max(0, (box.h - fit.H) * 0.4);
  for (const band of fit.bands) {
    const usedW = band.items.reduce((a, it) => a + it.w, 0) + (band.items.length - 1) * o.bandGap;
    const extra = Math.max(0, box.w - usedW) / band.items.length;
    let x = box.x;
    for (const it of band.items) {
      const s = sections[it.i];
      const cap = caps[it.i];
      const picked = cap < s.ids.length ? canonicalIds(representatives(s.ids, cap).shown) : s.ids;
      const w = it.w + extra;
      const alone = band.items.length === 1;
      const tiles: PassTile[] = picked.map((id, k) => {
        const row = Math.floor(k / it.cols), col = k % it.cols;
        const inRow = Math.min(it.cols, picked.length - row * it.cols);
        // a section on its own row centres its tiles; sections sharing a row start under their heading
        const left = alone ? x + (w - (inRow * step - o.gap)) / 2 : x + o.pad;
        return { id, x: Math.round(left + col * step), y: Math.round(y + o.headH + row * rowH) };
      });
      cells.push({ id: s.id, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(band.h), tiles, hidden: s.ids.length - picked.length });
      x += w + o.bandGap;
    }
    y += band.h + o.bandGap;
  }
  const shown = [...new Set(cells.flatMap((c) => c.tiles.map((tile) => tile.id)))];
  const all = new Set(sections.flatMap((s) => s.ids));
  return { cells, tile: t, labelH, height: fit.H, shown: canonicalIds(shown), more: all.size - shown.length };
}

/** Side-by-side layout for the page with several countries (the owner's "food_passport-4"):
 *  `perRow` equal sections in each row, each with its own grid of tiles. A section with more
 *  dishes than its share of the space shows as many as fit and a "+N" tile for the rest. */
export function passportGrid(sectionsIn: PassSection[], box: PassBox, o: PassOptions, perRow: number): PassLayout {
  const sections = sectionsIn.filter((s) => s.ids.length > 0);
  if (sections.length === 0) return { cells: [], tile: o.minTile, labelH: 0, height: 0, shown: [], more: 0 };
  const bands: PassSection[][] = [];
  for (let i = 0; i < sections.length; i += perRow) bands.push(sections.slice(i, i + perRow));
  const rowH = (t: number) => t + labelHeight(t, o) + o.gap;
  const geo = (t: number) =>
    bands.map((b) => {
      const cellW = (box.w - (b.length - 1) * o.bandGap) / b.length;
      const cols = Math.max(1, Math.floor((cellW - 2 * o.pad + o.gap) / (t + o.gap)));
      return { cellW, cols, want: Math.max(...b.map((s) => Math.ceil(s.ids.length / cols))) };
    });
  const fixed = bands.length * (o.headH + o.pad - o.gap) + (bands.length - 1) * o.bandGap;
  const height = (t: number, rows: number[]) => fixed + rows.reduce((a, r) => a + r * rowH(t), 0);

  let t = o.maxTile;
  let g = geo(t);
  let rows = g.map((b) => b.want);
  while (height(t, rows) > box.h && t > o.minTile) {
    t = Math.max(o.minTile, t - 2);
    g = geo(t);
    rows = g.map((b) => b.want);
  }
  if (height(t, rows) > box.h) {
    // even the smallest tiles do not fit everything: every row of sections keeps one row of
    // tiles, and the rows left over go to the sections that need them most
    let spare = Math.floor((box.h - fixed) / rowH(t)) - bands.length;
    if (spare < 0) {
      // not even one row each at the smallest size: tiles get smaller still, so every country stays on the page
      t = Math.max(16, Math.floor((box.h - fixed) / bands.length - o.gap - 1));
      while (t > 16 && height(t, bands.map(() => 1)) > box.h) t--;
      g = geo(t);
      spare = 0;
    }
    rows = bands.map(() => 1);
    while (spare > 0) {
      let best = -1;
      for (let i = 0; i < rows.length; i++) if (rows[i] < g[i].want && (best < 0 || g[i].want - rows[i] > g[best].want - rows[best])) best = i;
      if (best < 0) break;
      rows[best]++;
      spare--;
    }
  }

  const step = t + o.gap;
  const labelH = labelHeight(t, o);
  const H = height(t, rows);
  const cells: PassCell[] = [];
  let y = box.y + Math.max(0, (box.h - H) * 0.4);
  bands.forEach((band, bi) => {
    const { cellW, cols } = g[bi];
    const bandH = o.headH + rows[bi] * rowH(t) - o.gap + o.pad;
    band.forEach((s, k) => {
      const x = box.x + k * (cellW + o.bandGap);
      const cap = rows[bi] * cols;
      // with room for one tile only, that tile shows a dish (the rest are still counted)
      const picked = s.ids.length <= cap ? s.ids : canonicalIds(representatives(s.ids, Math.max(1, cap - 1)).shown);
      const plus = picked.length < s.ids.length && cap > 1;
      const slots = picked.length + (plus ? 1 : 0);
      const used = Math.min(cols, slots);
      const left = x + (cellW - (used * step - o.gap)) / 2;
      const at = (n: number) => ({ x: Math.round(left + (n % cols) * step), y: Math.round(y + o.headH + Math.floor(n / cols) * rowH(t)) });
      cells.push({
        id: s.id,
        x: Math.round(x),
        y: Math.round(y),
        w: Math.round(cellW),
        h: Math.round(bandH),
        tiles: picked.map((id, n) => ({ id, ...at(n) })),
        hidden: s.ids.length - picked.length,
        plus: plus ? at(picked.length) : undefined,
      });
    });
    y += bandH + o.bandGap;
  });
  const shown = [...new Set(cells.flatMap((c) => c.tiles.map((tile) => tile.id)))];
  const all = new Set(sections.flatMap((s) => s.ids));
  return { cells, tile: t, labelH, height: H, shown: canonicalIds(shown), more: all.size - shown.length };
}
