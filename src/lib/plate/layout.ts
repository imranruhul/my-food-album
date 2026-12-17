import { getDish, SUBCATEGORIES } from "../catalog";

/** The most dish thumbnails a thali ever shows: 1 centre + 6 inner + 12 outer. */
export const MAX_SHOWN = 19;

export type Slot = { x: number; y: number; r: number };
export type PlateLayout = {
  /** Slots in a unit circle (plate radius = 1, centre = 0,0). slots[i] holds shown[i]. */
  slots: Slot[];
  /** Number of rings around the centre bowl, used to draw the thali's dividers. */
  ringCounts: number[];
};

function ring(count: number, radius: number, r: number, startDeg = -90): Slot[] {
  const out: Slot[] = [];
  for (let i = 0; i < count; i++) {
    const a = ((startDeg + (360 * i) / count) * Math.PI) / 180;
    out.push({ x: Math.cos(a) * radius, y: Math.sin(a) * radius, r });
  }
  return out;
}

/** Where the bowls sit for a given number of shown dishes (0..MAX_SHOWN). Pure and deterministic. */
export function slotsFor(shown: number): PlateLayout {
  const n = Math.max(0, Math.min(MAX_SHOWN, Math.floor(shown)));
  if (n === 0) return { slots: [], ringCounts: [] };
  if (n === 1) return { slots: [{ x: 0, y: 0, r: 0.56 }], ringCounts: [] };
  if (n === 2) return { slots: [{ x: -0.45, y: 0, r: 0.4 }, { x: 0.45, y: 0, r: 0.4 }], ringCounts: [] };
  if (n === 3) return { slots: ring(3, 0.49, 0.39), ringCounts: [3] };
  if (n === 4) return { slots: ring(4, 0.53, 0.35, -45), ringCounts: [4] };
  if (n <= 13) {
    const k = n - 1;
    const s = Math.sin(Math.PI / k) * 0.93;
    const rad = 0.94 / (1 + s);
    const r = Math.min(0.29, rad * s);
    const centre = Math.min(0.44, rad - r - 0.035);
    return { slots: [{ x: 0, y: 0, r: centre }, ...ring(k, rad, r)], ringCounts: [k] };
  }
  const k = n - 7;
  const outerR = Math.min(0.175, 0.76 * Math.sin(Math.PI / k) * 0.93);
  return {
    slots: [{ x: 0, y: 0, r: 0.2 }, ...ring(6, 0.4, 0.175), ...ring(k, 0.76, outerR, -90 + 180 / k)],
    ringCounts: [6, k],
  };
}

/** Chooses which dishes get a thumbnail. Input must be canonical ids (catalog order).
 *  Up to MAX_SHOWN all are shown. Beyond that, dishes are taken turn by turn from each
 *  subcategory so the plate represents the whole selection, not just its first rows. */
export function representatives(ids: string[], max: number = MAX_SHOWN): { shown: string[]; more: number } {
  const MAX_SHOWN = Math.max(0, max);
  if (ids.length <= MAX_SHOWN) return { shown: ids, more: 0 };
  const groups = new Map<string, string[]>();
  for (const s of SUBCATEGORIES) groups.set(s.id, []);
  for (const id of ids) {
    const sub = getDish(id)?.sub ?? "";
    if (!groups.has(sub)) groups.set(sub, []);
    groups.get(sub)!.push(id);
  }
  const queues = [...groups.values()].filter((q) => q.length);
  const shown: string[] = [];
  for (let round = 0; shown.length < MAX_SHOWN; round++) {
    for (const q of queues) {
      if (round < q.length && shown.length < MAX_SHOWN) shown.push(q[round]);
    }
  }
  return { shown, more: ids.length - shown.length };
}
