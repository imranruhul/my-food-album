// The shorter Bangladeshi album, the everyday dishes, and the local-food map album (আঞ্চলিক খাবার).
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CATEGORIES, CUISINES, DISHES, PLACES, dishesForPlate, getPlace, parsePlateKey } from "@/lib/catalog";
import { BD_MAP, mapLayout, placePath } from "@/lib/plate/maplayout";
import { buildCard, buildPlateOnly, SIZES, type SizeId } from "@/lib/plate/scene";
import { categoryCompletion, cuisineCompletion, overallCompletion } from "@/lib/score";
import { sceneToPng } from "@/server/render";

const of = (cat: string) => DISHES.filter((d) => d.cats.includes(cat)).map((d) => d.id);
const local = of("local");
const EVERYDAY = ["plain-rice", "dal", "paratha", "ruti", "dim-bhaji", "aloo-bhaji", "dudh-cha", "rong-cha", "luchi", "singara",
  // second round, chosen by Imran
  "mishti-doi", "fuchka", "chotpoti", "jhalmuri", "velpuri", "piyaju", "jilapi", "roshogolla", "shemai", "rui-jhol", "beef-bhuna", "begun-bhorta", "bhuna-khichuri", "borhani", "bhapa-pitha"];

/** Is (x, y) inside the shape of a map path ("M x yL…Z", several rings)? Even–odd rule. */
function inside(d: string, x: number, y: number) {
  let hit = false;
  for (const ring of d.split("M").filter(Boolean)) {
    const p = ring.replace("Z", "").split("L").map((s) => s.trim().split(" ").map(Number));
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [xi, yi] = p[i], [xj, yj] = p[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
  }
  return hit;
}

describe("Bangladeshi album without everyday dishes", () => {
  it("everyday dishes no longer count in the Bangladeshi album", () => {
    const bd = new Set(of("bangladeshi"));
    for (const id of EVERYDAY) expect(bd.has(id), id).toBe(false);
    expect(bd.size).toBe(66);
    expect(categoryCompletion("bangladeshi", new Set(EVERYDAY)).tasted).toBe(0);
  });
  it("everyday dishes stay on the site for Today's Special, Party, Treat and Favourites", () => {
    for (const key of ["special", "party", "treat", "favorites"]) {
      const ids = new Set(dishesForPlate(parsePlateKey(key)!).map((d) => d.id));
      for (const id of EVERYDAY) expect(ids.has(id), `${key}: ${id}`).toBe(true);
    }
  });
  it("the everyday group is not an album and counts in no score", () => {
    expect(CATEGORIES.some((c) => c.id === "everyday")).toBe(false);
    const tasted = new Set(EVERYDAY);
    expect(overallCompletion(tasted).tasted).toBe(EVERYDAY.filter((id) => DISHES.find((d) => d.id === id)!.cats.some((c) => CATEGORIES.some((k) => k.id === c))).length);
    expect(cuisineCompletion(tasted).tasted).toBe(0);
  });
});

describe("local-food album", () => {
  it("is an album of its own with 41 dishes, each pinned to a known district", () => {
    const cat = CATEGORIES.find((c) => c.id === "local")!;
    expect(cat.kind).toBe("region");
    expect(local).toHaveLength(41);
    for (const id of local) expect(getPlace(DISHES.find((d) => d.id === id)!.dt), id).toBeTruthy();
  });
  it("every district pin lies inside its own division on the map", () => {
    expect(PLACES.length).toBeGreaterThan(20);
    for (const p of PLACES) {
      const div = BD_MAP.divisions.find((d) => d.id === p.div)!;
      expect(inside(div.d, p.x, p.y), `${p.id} in ${p.div}`).toBe(true);
    }
  });
  it("is not a country: local dishes count once, as Bangladeshi, on 'Foods I have eaten'", () => {
    expect(CUISINES.some((c) => c.id === "local")).toBe(false);
    // every local dish also counts as Bangladeshi, except মিষ্টি দই, which Imran moved to the common dishes
    for (const id of local) if (id !== "mishti-doi") expect(DISHES.find((d) => d.id === id)!.cats, id).toContain("bangladeshi");
    const c = cuisineCompletion(new Set(local));
    expect(c.tasted).toBe(40);
    expect(categoryCompletion("local", new Set(local))).toEqual({ tasted: 41, total: 41, percent: 100 });
  });
  it("shows every chosen local dish on the map, at every size, inside the page", () => {
    const cases = [[], local.slice(0, 1), local.filter((id) => DISHES.find((d) => d.id === id)!.dt === "puran-dhaka"), local];
    for (const size of Object.keys(SIZES) as SizeId[])
      for (const ids of cases) {
        const scene = buildCard({ plate: parsePlateKey("c-local")!, ids, lang: "bn", size });
        expect(scene.more).toBe(0);
        expect([...scene.shown].sort()).toEqual([...ids].sort());
        for (const n of scene.nodes) if (n.k === "img") {
          expect(n.cx - n.r).toBeGreaterThanOrEqual(0);
          expect(n.cx + n.r).toBeLessThanOrEqual(SIZES[size].w);
          expect(n.cy - n.r).toBeGreaterThanOrEqual(0);
          expect(n.cy + n.r).toBeLessThanOrEqual(SIZES[size].h);
        }
      }
  });
  it("photos do not overlap each other, even with all 41 dishes", () => {
    const pins = local.map((id) => ({ ...getPlace(DISHES.find((d) => d.id === id)!.dt)!, id }));
    for (const box of [{ x: 44, y: 400, w: 992, h: 830 }, { x: 44, y: 340, w: 992, h: 620 }, { x: 44, y: 238, w: 1112, h: 308 }]) {
      const L = mapLayout(pins, box, { minTile: 40, maxTile: 170, labelFrom: 92, gap: 6 });
      expect(L.tiles).toHaveLength(41);
      expect(L.clear, `box ${box.h}`).toBe(true);
      for (let i = 0; i < L.tiles.length; i++)
        for (let j = i + 1; j < L.tiles.length; j++) expect(Math.hypot(L.tiles[i].cx - L.tiles[j].cx, L.tiles[i].cy - L.tiles[j].cy)).toBeGreaterThanOrEqual(L.tile - 0.5);
    }
  });
  it("same dishes, same picture", () => {
    const a = buildCard({ plate: parsePlateKey("c-local")!, ids: local.slice(0, 12), lang: "bn", size: "portrait" });
    const b = buildCard({ plate: parsePlateKey("c-local")!, ids: [...local.slice(0, 12)].reverse(), lang: "bn", size: "portrait" });
    expect(JSON.stringify(a.nodes)).toBe(JSON.stringify(b.nodes));
  });
  it("the small preview shows the map too", () => {
    const s = buildPlateOnly(parsePlateKey("c-local")!, local.slice(0, 6), "bn");
    expect(s.shown).toHaveLength(6);
    expect(s.nodes.filter((n) => n.k === "path").length).toBeGreaterThanOrEqual(BD_MAP.divisions.length);
  });
  it("placePath moves and scales every point", () => {
    expect(placePath("M10 20L30.5 40Z", 2, 100, 50)).toBe("M120 90L161 130Z");
  });
  it("writes sample pictures: local album at every size", () => {
    const out = path.join(process.cwd(), ".data", "samples", "local");
    fs.mkdirSync(out, { recursive: true });
    for (const size of Object.keys(SIZES) as SizeId[])
      for (const [name, ids] of [["12", local.filter((_, i) => i % 3 === 0).slice(0, 12)], ["all", local], ["0", []]] as const) {
        const scene = buildCard({ plate: parsePlateKey("c-local")!, ids: [...ids], lang: "bn", size, displayName: "ইমরান", sample: name === "12" });
        fs.writeFileSync(path.join(out, `local-${name}-${size}.png`), sceneToPng(scene));
      }
  });
});
