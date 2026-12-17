// Layout of the local-food map album: a map of Bangladesh with a round photo of each
// tasted dish, pinned to its district. Pure arithmetic, no drawing, so it can be tested.
import MAP from "./bd-map.json";
import type { PassBox } from "./passport";

export const BD_MAP = MAP as { source: string; w: number; h: number; proj: unknown; divisions: { id: string; bn: string; en: string; d: string; lx: number; ly: number }[] };

/** A dish to pin: (x, y) is its district on the map, in map drawing units. */
export type MapPin = { id: string; x: number; y: number };
export type MapOptions = {
  /** Photos are never drawn smaller than this; below it they may overlap a little. */
  minTile: number;
  maxTile: number;
  /** Dish names are written under photos of at least this size. */
  labelFrom: number;
  /** Space kept between two photos. */
  gap: number;
};
/** cx, cy: centre of the photo. ax, ay: its district on the page. */
export type MapTile = { id: string; cx: number; cy: number; ax: number; ay: number };
export type MapLayout = {
  /** where the map sits: page = map * s + (ox, oy) */
  s: number;
  ox: number;
  oy: number;
  /** photo diameter */
  tile: number;
  /** room under each photo for its name (0 when names are not shown) */
  labelH: number;
  tiles: MapTile[];
  /** true when every photo sits clear of the others */
  clear: boolean;
};

/** Fits the map in the box and spreads the photos around their districts so they do not overlap.
 *  Same pins in, same picture out: no randomness. */
export function mapLayout(pins: MapPin[], box: PassBox, o: MapOptions): MapLayout {
  const s = Math.min(box.w / BD_MAP.w, box.h / BD_MAP.h);
  const ox = box.x + (box.w - BD_MAP.w * s) / 2, oy = box.y + (box.h - BD_MAP.h * s) / 2;
  const anchors = pins.map((p) => ({ id: p.id, ax: ox + p.x * s, ay: oy + p.y * s }));
  if (pins.length === 0) return { s, ox, oy, tile: o.maxTile, labelH: 0, tiles: [], clear: true };

  // start from a size that covers about a sixth of the box, so the map still shows, then shrink until nothing overlaps
  let t = Math.min(o.maxTile, Math.max(o.minTile, Math.sqrt((box.w * box.h * 0.16) / pins.length)));
  for (;;) {
    const labelH = t >= o.labelFrom ? Math.round(t * 0.34) : 0;
    const res = spread(anchors, box, t, labelH, o.gap);
    if (res.clear || t <= o.minTile) return { s, ox, oy, tile: Math.round(t * 10) / 10, labelH, tiles: res.tiles, clear: res.clear };
    t = Math.max(o.minTile, t * 0.93);
  }
}

function spread(anchors: { id: string; ax: number; ay: number }[], box: PassBox, t: number, labelH: number, gap: number) {
  // each photo (with its name) takes a box W × H; the photo is at the top of it
  const W = labelH ? t * 1.3 : t, H = t + labelH;
  const k = W / H, need = W + gap;
  // dishes from the same district start on a small ring around it
  const seen = new Map<string, number>();
  const key = (a: { ax: number; ay: number }) => `${Math.round(a.ax)},${Math.round(a.ay)}`;
  const count = new Map<string, number>();
  for (const a of anchors) count.set(key(a), (count.get(key(a)) ?? 0) + 1);
  const pts = anchors.map((a) => {
    const k = key(a), n = count.get(k)!, i = seen.get(k) ?? 0;
    seen.set(k, i + 1);
    const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
    const r = n > 1 ? t * 0.6 : 0;
    return { id: a.id, ax: a.ax, ay: a.ay, x: a.ax + Math.cos(ang) * r, y: a.ay + Math.sin(ang) * r + labelH / 2 };
  });
  const clamp = (p: { x: number; y: number }) => {
    p.x = Math.min(box.x + box.w - W / 2, Math.max(box.x + W / 2, p.x));
    p.y = Math.min(box.y + box.h - H / 2, Math.max(box.y + H / 2, p.y));
  };
  pts.forEach(clamp);
  let clear = false;
  for (let it = 0; it < 900 && !clear; it++) {
    clear = true;
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j];
        // each photo with its name is an oval W × H: measured in a space where it is a circle
        let dx = b.x - a.x, dy = (b.y - a.y) * k;
        let d = Math.hypot(dx, dy);
        if (d >= need - 0.01) continue;
        clear = false;
        if (d < 0.01) {
          // exactly on top of each other: part them in a fixed direction
          const ang = ((i * 7 + j * 3) % 12) * (Math.PI / 6);
          (dx = Math.cos(ang)), (dy = Math.sin(ang)), (d = 1);
        }
        // push both apart along the line between them
        const m = (need - d) / 2 + 0.2;
        const ux = dx / d, uy = dy / d;
        a.x -= ux * m;
        b.x += ux * m;
        a.y -= (uy * m) / k;
        b.y += (uy * m) / k;
      }
    // a gentle pull back towards each photo's own district, easing off so crowded pages can settle
    const pull = 0.02 * Math.max(0, 1 - it / 400);
    for (const p of pts) {
      p.x += (p.ax - p.x) * pull;
      p.y += (p.ay + labelH / 2 - p.y) * pull;
      clamp(p);
    }
  }
  // the photo's centre: the top part of its W × H box
  const tiles = pts.map((p) => ({ id: p.id, cx: Math.round(p.x * 10) / 10, cy: Math.round((p.y - labelH / 2) * 10) / 10, ax: Math.round(p.ax * 10) / 10, ay: Math.round(p.ay * 10) / 10 }));
  return { tiles, clear: clear || overlapFree(tiles, W, k) };
}

function overlapFree(tiles: MapTile[], W: number, k: number) {
  for (let i = 0; i < tiles.length; i++)
    for (let j = i + 1; j < tiles.length; j++) {
      const a = tiles[i], b = tiles[j];
      if (Math.hypot(a.cx - b.cx, (a.cy - b.cy) * k) < W - 0.5) return false;
    }
  return true;
}

/** Moves and scales a map path ("M x yL x y…Z") onto the page. */
export function placePath(d: string, s: number, ox: number, oy: number): string {
  return d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${Math.round((ox + Number(x) * s) * 10) / 10} ${Math.round((oy + Number(y) * s) * 10) / 10}`);
}
