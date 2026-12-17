// Renders real PNGs with the server painter into .data/samples so a person can look at them:
// every export size with 5, 20, 50 and 100 dishes, plus the four demo plates.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DISHES, inAnyCuisine, parsePlateKey, type Dish } from "@/lib/catalog";
import { DEMO } from "@/lib/demo";
import { FLAG_CODES, drawFlag } from "@/lib/plate/flags";
import { LOOKS, drawLandmark } from "@/lib/plate/landmarks";
import { buildCard, SIZES, type Node, type SizeId } from "@/lib/plate/scene";
import { sceneToPng } from "@/server/render";

const out = path.join(process.cwd(), ".data", "samples");
fs.mkdirSync(out, { recursive: true });

// spread picks across the catalog so large plates mix every kind of dish
function pick(n: number, pool: Dish[] = DISHES): string[] {
  const ids: string[] = [];
  for (let i = 0; ids.length < Math.min(n, pool.length); i++) ids.push(pool[(i * 37) % pool.length].id);
  return [...new Set(ids)];
}
// everyday dishes (rice, dal…) are in no album, so the album pages pick from their own dishes
const bdPool = DISHES.filter((d) => d.cats.includes("bangladeshi"));
const cuisinePool = DISHES.filter(inAnyCuisine);
const pngSize = (png: Uint8Array) => ({ w: Buffer.from(png).readUInt32BE(16), h: Buffer.from(png).readUInt32BE(20) });

describe("server renders", () => {
  for (const size of Object.keys(SIZES) as SizeId[]) {
    for (const n of [5, 20, 50, 100]) {
      it(`${size} with ${n} dishes`, () => {
        const count = Math.min(n, DISHES.length);
        const plate = parsePlateKey(n === 20 ? "c-bangladeshi" : n === 50 ? "party" : n === 100 ? "favorites" : "special")!;
        const scene = buildCard({ plate, ids: pick(n, n === 20 ? bdPool : DISHES), lang: "bn", size, displayName: "ইমরান", date: "2026-11-13" });
        expect(scene.shown.length + scene.more).toBe(count);
        const png = sceneToPng(scene);
        expect(pngSize(png)).toEqual(SIZES[size]);
        fs.writeFileSync(path.join(out, `${size}-${n}.png`), png);
      });
    }
  }
  for (const key of Object.keys(DEMO) as (keyof typeof DEMO)[]) {
    it(`demo plate: ${key}`, () => {
      const scene = buildCard({ plate: parsePlateKey(key)!, ids: DEMO[key], lang: "bn", size: "portrait", sample: true });
      expect(scene.shown).toHaveLength(DEMO[key].length);
      fs.writeFileSync(path.join(out, `demo-${key}.png`), sceneToPng(scene));
    });
  }
  for (const size of Object.keys(SIZES) as SizeId[]) {
    for (const n of [1, 12, 40, 100]) {
      it(`foods-I-have-eaten page: ${size} with ${n} dishes`, () => {
        const count = Math.min(n, cuisinePool.length);
        const scene = buildCard({ plate: parsePlateKey("tasted")!, ids: pick(n, cuisinePool), lang: n === 40 ? "en" : "bn", size, displayName: n === 40 ? "Imran" : "ইমরান" });
        expect(scene.shown.length + scene.more).toBe(count);
        const png = sceneToPng(scene);
        expect(pngSize(png)).toEqual(SIZES[size]);
        fs.writeFileSync(path.join(out, `tasted-${size}-${n}.png`), png);
      });
    }
  }
  it("flag check sheet: every flag large and at heading size", () => {
    const nodes: Node[] = [];
    FLAG_CODES.forEach((code, i) => {
      const col = i % 5, row = Math.floor(i / 5);
      expect(drawFlag(code, 30 + col * 250, 30 + row * 220, 208, 130, nodes)).toBe(true);
      drawFlag(code, 30 + col * 250, 180 + row * 220, 51, 32, nodes);
      nodes.push({ k: "text", x: 100 + col * 250, y: 206 + row * 220, t: code, size: 26, font: "body", weight: 700, fill: "#173D32", anchor: "start" });
    });
    fs.writeFileSync(path.join(out, "flags.png"), sceneToPng({ w: 1280, h: 470, bg: "#F8EBD2", nodes, shown: [], more: 0, alt: "" }));
  });
  it("landmark check sheet: every country, large with scenery and at heading size", () => {
    const nodes: Node[] = [];
    const codes = Object.keys(LOOKS);
    codes.forEach((code, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 30 + col * 640, y = 30 + row * 250;
      expect(drawLandmark(code, x, y, 600, 160, LOOKS[code].ink, nodes, true)).toBe(true);
      drawLandmark(code, x + 440, y + 180, 120, 50, LOOKS[code].ink, nodes);
      nodes.push({ k: "text", x, y: y + 215, t: code, size: 30, font: "body", weight: 700, fill: LOOKS[code].title, anchor: "start" });
    });
    fs.writeFileSync(path.join(out, "landmarks.png"), sceneToPng({ w: 1300, h: 30 + Math.ceil(codes.length / 2) * 250, bg: "#F8EBD2", nodes, shown: [], more: 0, alt: "" }));
  });
  it("Bangla shaping check sheet", () => {
    const words = ["স্পেশাল", "ট্রিট", "অ্যালবাম", "বিরিয়ানি", "কাচ্চি বিরিয়ানি", "চিংড়ি মালাইকারি", "শুঁটকি ভর্তা", "৪২টির মধ্যে ১৮টি · ৪২%", "myfoodalbum.com", "আমার খাবারের অ্যালবাম · ৩টি পদ | % – , ! ( ) : /"];
    const nodes = words.flatMap((t, i) => [
      { k: "text" as const, x: 40, y: 90 + i * 100, t, size: 64, font: "display" as const, weight: 700 as const, fill: "#173D32", anchor: "start" as const },
      { k: "text" as const, x: 640, y: 90 + i * 100, t, size: 56, font: "body" as const, weight: 400 as const, fill: "#173D32", anchor: "start" as const },
    ]);
    fs.writeFileSync(path.join(out, "shaping.png"), sceneToPng({ w: 1300, h: 1060, bg: "#FFF7E9", nodes, shown: [], more: 0, alt: "" }));
  });
});
