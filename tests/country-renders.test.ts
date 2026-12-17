// Sample pictures of the foreign-country pages. They need the hidden countries, so they only run
// through `npm run country-samples`, which builds a preview catalog with drawn stand-ins for the
// missing photos, renders, and then rebuilds the normal catalog. Output: .data/samples/countries
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CUISINES, DISHES, parsePlateKey } from "@/lib/catalog";
import { buildCard, SIZES, type SizeId } from "@/lib/plate/scene";
import { sceneToPng } from "@/server/render";

const out = path.join(process.cwd(), ".data", "samples", "countries");
const ready = CUISINES.length > 1;
const of = (cat: string) => DISHES.filter((d) => d.cats.includes(cat)).map((d) => d.id);
const sizes = Object.keys(SIZES) as SizeId[];

describe.runIf(ready)("foreign country pages (preview catalog)", () => {
  fs.mkdirSync(out, { recursive: true });
  const save = (name: string, scene: ReturnType<typeof buildCard>) => {
    const png = sceneToPng(scene);
    expect(Buffer.from(png).readUInt32BE(16)).toBe(scene.w);
    fs.writeFileSync(path.join(out, name + ".png"), png);
  };
  for (const size of sizes) {
    it(`Thai album, 6 dishes, ${size}`, () => save(`thai-6-${size}`, buildCard({ plate: parsePlateKey("c-thai")!, ids: of("thai").filter((_, i) => i % 4 === 0), lang: "bn", size, displayName: "ইমরান", sample: true })));
    it(`all countries, 3 each, ${size}`, () => save(`all-3-${size}`, buildCard({ plate: parsePlateKey("tasted")!, ids: CUISINES.flatMap((c) => of(c.id).slice(0, 3)), lang: "bn", size, displayName: "ইমরান" })));
    it(`all countries, every dish (too many to fit), ${size}`, () => {
      const scene = buildCard({ plate: parsePlateKey("tasted")!, ids: DISHES.filter((d) => CUISINES.some((c) => d.cats.includes(c.id))).map((d) => d.id), lang: "bn", size, displayName: "ইমরান" });
      expect(scene.more).toBeGreaterThan(0);
      save(`all-every-${size}`, scene);
    });
    it(`Chinese album, every dish, ${size}`, () => save(`chinese-all-${size}`, buildCard({ plate: parsePlateKey("c-chinese")!, ids: of("chinese"), lang: "bn", size, displayName: "ইমরান", sample: true })));
  }
  for (const c of CUISINES) {
    it(`${c.id} album, 9 dishes, portrait`, () => save(`look-${c.id}`, buildCard({ plate: parsePlateKey("c-" + c.id)!, ids: of(c.id).slice(0, 9), lang: "bn", size: "portrait", sample: true })));
  }
});
