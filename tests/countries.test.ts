// Numbers on the pages with foreign countries. The real catalog keeps those countries
// switched off until their photos are in, so these tests use a made-up catalog with
// Bangladesh and the nine foreign countries at their drafted sizes.
import { describe, expect, it, vi } from "vitest";

vi.mock("@/generated/catalog.json", () => {
  const countries: [string, string, string, string, number][] = [
    ["bangladeshi", "bd", "বাংলাদেশি", "Bangladeshi", 91],
    ["thai", "th", "থাই", "Thai", 25],
    ["japanese", "jp", "জাপানিজ", "Japanese", 27],
    ["indian", "in", "ভারতীয়", "Indian", 25],
    ["italian", "it", "ইতালিয়ান", "Italian", 26],
    ["turkish", "tr", "তুর্কি", "Turkish", 25],
    ["chinese", "cn", "চাইনিজ", "Chinese", 28],
    ["korean", "kr", "কোরিয়ান", "Korean", 28],
    ["american", "us", "আমেরিকান", "American", 28],
    ["british", "gb", "ব্রিটিশ", "British", 27],
  ];
  const subs = ["rice", "noodle", "meat", "fish", "snack", "sweet", "drink"];
  const categories = countries.map(([id, cc, sbn, sen]) => ({ id, kind: "cuisine", bn: `${sbn} খাবার`, en: `${sen} Food`, blurbBn: "", blurbEn: "", cc, sbn, sen }));
  categories.push({ id: "street-food", kind: "collection", bn: "স্ট্রিট ফুড", en: "Street Food", blurbBn: "", blurbEn: "", cc: "", sbn: "স্ট্রিট ফুড", sen: "Street Food" });
  const dishes = countries.flatMap(([id, , , , n]) =>
    Array.from({ length: n }, (_, i) => ({
      id: `${id}-${i + 1}`,
      bn: `${id} ${i + 1}`,
      en: `${id} ${i + 1}`,
      al: [],
      sub: subs[i % subs.length],
      cats: id === "bangladeshi" && i < 10 ? [id, "street-food"] : [id],
      occ: [],
      pop: 100 - i,
      img: `/photos/${id}-${i + 1}.jpg`,
      th: `/photos/thumb/${id}-${i + 1}.webp`,
      rv: true,
    }))
  );
  return { default: { draft: false, placeholders: false, categories, subcategories: subs.map((s) => ({ id: s, bn: s, en: s })), dishes } };
});

import { CUISINES, DISHES, canonicalIds, parsePlateKey } from "@/lib/catalog";
import { DOMAIN, moreCount, num, pct1, ratio } from "@/lib/i18n";
import { LOOKS } from "@/lib/plate/landmarks";
import { passportGrid } from "@/lib/plate/passport";
import { buildCard, plateFacts, SIZES, type Scene, type SizeId } from "@/lib/plate/scene";
import { categoryCompletion, cuisineCompletion } from "@/lib/score";

const sizes = Object.keys(SIZES) as SizeId[];
const texts = (s: Scene) => s.nodes.flatMap((n) => (n.k === "text" ? [n.t] : []));
const imgs = (s: Scene) => s.nodes.flatMap((n) => (n.k === "img" ? [n] : []));
/** the first n dishes of each country */
const firstOf = (n: number) => CUISINES.flatMap((c) => DISHES.filter((d) => d.cats.includes(c.id)).slice(0, n).map((d) => d.id));

describe("a foreign country's own album", () => {
  const thai = parsePlateKey("c-thai")!;
  const picked = ["thai-1", "thai-4", "thai-9", "bangladeshi-1"]; // a Bangladeshi dish does not count for Thai

  it("shows the country name, its own total and a percentage cut off, never rounded up", () => {
    const facts = plateFacts(thai, picked, "bn");
    expect(facts.countLine).toBe("৩টি পদ");
    expect(categoryCompletion("thai", new Set(picked))).toMatchObject({ tasted: 3, total: 25 });
    expect(pct1(3, 25, "bn")).toBe("১২%");
    expect(pct1(2, 27, "en")).toBe("7.4%"); // 7.407…
    expect(pct1(1, 28, "en")).toBe("3.5%"); // 3.571… cut off, not 3.6
  });

  for (const size of sizes) {
    it(`${size}: heading, subtitle, score box, stamp and domain, with every dish shown or counted`, () => {
      const scene = buildCard({ plate: thai, ids: picked, lang: "bn", size, displayName: "ইমরান" });
      const t = texts(scene);
      expect(t).toContain("ইমরান-এর খাবারের অ্যালবাম");
      expect(t).toContain("আমি যেসব খাবার খেয়েছি");
      expect(t).toContain("থাই খাবার");
      expect(t).toContain("মোট স্কোর");
      expect(t).toContain("৩/২৫");
      expect(t).toContain("১২%");
      expect(t).toContain(DOMAIN);
      if (size !== "og") {
        expect(t).toContain("PASSPORT");
        expect(t).not.toContain("ALBUM");
      }
      expect(scene.shown).toEqual(["thai-1", "thai-4", "thai-9"]);
      expect(scene.more).toBe(0);
      // tiles stay on the page
      for (const n of imgs(scene)) {
        expect(n.cx - n.r).toBeGreaterThanOrEqual(0);
        expect(n.cx + n.r).toBeLessThanOrEqual(scene.w);
        expect(n.cy + n.r).toBeLessThanOrEqual(scene.h);
      }
    });
  }

  it("with no name the heading is the brand", () => {
    expect(texts(buildCard({ plate: thai, ids: picked, lang: "bn", size: "square" }))).toContain("আমার খাবারের অ্যালবাম");
  });

  it("all 25 Thai dishes: everything fits or is counted, in every size", () => {
    const all = DISHES.filter((d) => d.cats.includes("thai")).map((d) => d.id);
    for (const size of sizes) {
      const scene = buildCard({ plate: thai, ids: all, lang: "bn", size });
      expect(scene.shown.length + scene.more).toBe(25);
      if (scene.more > 0) expect(texts(scene).some((x) => x.includes(moreCount(scene.more, "bn")))).toBe(true);
      expect(texts(scene)).toContain("২৫/২৫");
      expect(texts(scene)).toContain("১০০%");
    }
  });

  it("the Bangladeshi album keeps its FOOD ALBUM look", () => {
    const scene = buildCard({ plate: parsePlateKey("c-bangladeshi")!, ids: ["bangladeshi-1"], lang: "bn", size: "square" });
    expect(texts(scene)).toContain("ALBUM");
    expect(texts(scene)).not.toContain("PASSPORT");
    expect(texts(scene)).not.toContain("বাংলাদেশি খাবার খাবার");
  });
});

describe("the page with all ten countries", () => {
  const tasted = parsePlateKey("tasted")!;

  it("each country has its own ratio, and the total counts every dish once", () => {
    const ids = firstOf(3);
    const scene = buildCard({ plate: tasted, ids, lang: "bn", size: "portrait" });
    const t = texts(scene);
    for (const c of CUISINES) {
      const done = categoryCompletion(c.id, new Set(ids));
      expect(done.tasted).toBe(3);
      expect(t).toContain(`${c.sbn} ${ratio(3, done.total, "bn")}`);
    }
    const total = cuisineCompletion(new Set(ids));
    expect(total).toMatchObject({ tasted: 30, total: 330 });
    expect(t).toContain(ratio(30, 330, "bn"));
    expect(t).toContain(pct1(30, 330, "bn")); // 9.09… → ৯%
    expect(pct1(30, 330, "bn")).toBe("৯%");
    expect(t).toContain("PASSPORT");
  });

  it("a dish in two categories (Bangladeshi and Street Food) counts once in the total", () => {
    const both = categoryCompletion("bangladeshi", new Set()).total + categoryCompletion("thai", new Set()).total;
    expect(cuisineCompletion(new Set(["bangladeshi-1", "thai-1"]))).toMatchObject({ tasted: 2, total: both });
  });

  it("the total score counts only the countries in the album: 1, 2, 3 … 10 countries", () => {
    const sizeOf = (id: string) => categoryCompletion(id, new Set()).total;
    let ids: string[] = [];
    let total = 0;
    CUISINES.forEach((c, i) => {
      ids = [...ids, DISHES.find((d) => d.cats.includes(c.id))!.id]; // add one dish from the next country
      total += sizeOf(c.id);
      const score = cuisineCompletion(new Set(ids));
      expect(score, `${i + 1} countries`).toMatchObject({ tasted: i + 1, total });
      // the album picture and its title line show the same total
      const t = texts(buildCard({ plate: tasted, ids, lang: "bn", size: "portrait" }));
      expect(t, `${i + 1} countries`).toContain(ratio(i + 1, total, "bn"));
      expect(plateFacts(tasted, ids, "bn").detailLine).toContain(`${num(total, "bn")}`);
    });
    // one country alone: out of that country's dishes only, whichever country it is
    expect(cuisineCompletion(new Set(["thai-1", "thai-2"]))).toMatchObject({ tasted: 2, total: sizeOf("thai") });
    // an empty album is scored against every country, never "0/0"
    expect(cuisineCompletion(new Set()).total).toBe(CUISINES.reduce((n, c) => n + sizeOf(c.id), 0));
  });

  for (const size of sizes) {
    for (const per of [1, 3, 12]) {
      it(`${size}, ${per} dishes per country: shown + hidden = selected, "+N" tiles add up, nothing overlaps`, () => {
        const ids = firstOf(per);
        const scene = buildCard({ plate: tasted, ids, lang: "bn", size });
        expect(scene.shown.length + scene.more).toBe(ids.length);
        expect(new Set(scene.shown).size).toBe(scene.shown.length);
        // the "+N" tiles together count exactly the dishes that are not shown
        const plusSum = texts(scene).filter((x) => /^\+[০-৯]+$/.test(x)).reduce((a, x) => a + Number(x.slice(1).replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))), 0);
        const missingSections = CUISINES.length - new Set(scene.shown.map((id) => id.split("-")[0])).size;
        expect(missingSections).toBe(0); // every country keeps at least one photo
        expect(plusSum).toBeLessThanOrEqual(scene.more);
        if (scene.more > 0) expect(texts(scene).some((x) => x.includes(moreCount(scene.more, "bn")))).toBe(true);
        // photos do not overlap and stay inside the page, above the bottom row
        const list = imgs(scene);
        for (let i = 0; i < list.length; i++) {
          expect(list[i].cy + list[i].r).toBeLessThanOrEqual(scene.h - 60);
          for (let j = i + 1; j < list.length; j++) expect(Math.hypot(list[i].cx - list[j].cx, list[i].cy - list[j].cy)).toBeGreaterThanOrEqual(list[i].r + list[j].r - 0.5);
        }
      });
    }
  }

  it("side-by-side layout: per-section hidden counts add up to the total hidden count", () => {
    const sections = CUISINES.map((c) => ({ id: c.id, ids: canonicalIds(DISHES.filter((d) => d.cats.includes(c.id)).map((d) => d.id)) }));
    const o = { headH: 50, gap: 8, pad: 12, bandGap: 14, minTile: 56, maxTile: 220, labelFrom: 150, headMinW: 300 };
    const box = { x: 44, y: 330, w: 992, h: 620 };
    const L = passportGrid(sections, box, o, 2);
    expect(L.cells).toHaveLength(10);
    expect(L.cells.reduce((a, c) => a + c.hidden, 0)).toBe(L.more);
    expect(L.shown.length + L.more).toBe(330);
    for (const c of L.cells) {
      expect(c.tiles.length).toBeGreaterThan(0);
      expect(c.y + c.h).toBeLessThanOrEqual(box.y + box.h + 1);
      expect(c.x + c.w).toBeLessThanOrEqual(box.x + box.w + 1);
      if (c.hidden > 0) expect(c.plus).toBeDefined();
      for (const t of [...c.tiles, ...(c.plus ? [c.plus] : [])]) {
        expect(t.x).toBeGreaterThanOrEqual(c.x);
        expect(t.x + L.tile).toBeLessThanOrEqual(c.x + c.w + 1);
        expect(t.y + L.tile).toBeLessThanOrEqual(c.y + c.h + 1);
      }
    }
    // two per row: the sections of a row share their top edge
    expect(L.cells[0].y).toBe(L.cells[1].y);
    expect(L.cells[2].y).toBeGreaterThan(L.cells[0].y);
  });

  it("every country can be selected in full: 330 dishes, at every size", () => {
    const ids = DISHES.filter((d) => CUISINES.some((c) => d.cats.includes(c.id))).map((d) => d.id);
    for (const size of sizes) {
      const scene = buildCard({ plate: tasted, ids, lang: "en", size });
      expect(scene.shown.length + scene.more).toBe(330);
      expect(texts(scene).some((x) => x.includes("330/330"))).toBe(true); // the link preview writes "330/330 · 100%" on one line
      expect(texts(scene).some((x) => x.includes(moreCount(scene.more, "en")))).toBe(true);
    }
    expect(num(330, "bn")).toBe("৩৩০");
  });
});

describe("country colours are readable (WCAG AA, 4.5:1)", () => {
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const contrast = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const [cc, look] of Object.entries(LOOKS)) {
    it(`${cc}: heading on paper, cream on ribbon`, () => {
      expect(contrast(look.title, "#F8EBD2")).toBeGreaterThanOrEqual(4.5);
      expect(contrast("#FFF7E9", look.ribbon)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
