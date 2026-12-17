// The numbers people see must be right: counts, "আরও Xটি পদ", completion, the
// overall score that counts each dish once, and the explorer title rules.
import { describe, expect, it } from "vitest";
import { CATEGORIES, CUISINES, DISHES, canonicalIds, parsePlateKey, pickerOrder, type Category, type Dish } from "@/lib/catalog";
import { DEMO, DEMO_COUNTRY, DEMO_WORLD } from "@/lib/demo";
import { dishCount, formatDate, moreCount, num, outOf, ownerTitle, pct1, ratio } from "@/lib/i18n";
import { MAX_SHOWN, representatives, slotsFor } from "@/lib/plate/layout";
import { passportLayout } from "@/lib/plate/passport";
import { buildCard, plateFacts, SIZES, type SizeId } from "@/lib/plate/scene";
import { TITLE_RULES, categoryCompletion, explorerTitle, overallCompletion, percent, subcategoryCompletion } from "@/lib/score";
import { fold, searchDishes } from "@/lib/search";

const allIds = DISHES.map((d) => d.id);
const dish = (id: string, cats: string[], sub = "rice"): Dish => ({ id, bn: id, en: id, al: [], sub, cats, occ: [], pop: 0, img: "", th: "", rv: true });
const cat = (id: string): Category => ({ id, kind: "cuisine", bn: id, en: id, blurbBn: "", blurbEn: "", cc: "", sbn: id, sen: id });

describe("selection and counts", () => {
  it("removes duplicates and unknown ids, and ignores tap order", () => {
    const a = canonicalIds(["dal", "kacchi-biryani", "dal", "not-a-dish", "fuchka"]);
    const b = canonicalIds(["fuchka", "kacchi-biryani", "dal"]);
    expect(a).toEqual(b);
    expect(a).toHaveLength(3);
  });

  it("shown thumbnails + 'more' always equals the number selected", () => {
    for (let n = 0; n <= allIds.length; n++) {
      const ids = canonicalIds(allIds.slice(0, n));
      const { shown, more } = representatives(ids);
      expect(shown.length + more).toBe(n);
      expect(shown.length).toBe(Math.min(n, MAX_SHOWN));
      expect(new Set(shown).size).toBe(shown.length);
      for (const id of shown) expect(ids).toContain(id); // only dishes the user selected
    }
  });

  it("the card prints exactly that 'more' number, in every size", () => {
    for (const size of Object.keys(SIZES) as SizeId[]) {
      for (const n of [5, 19, 20, 50, allIds.length]) {
        const scene = buildCard({ plate: parsePlateKey("party")!, ids: allIds.slice(0, n), lang: "bn", size });
        const texts = scene.nodes.filter((x) => x.k === "text").map((x) => (x as { t: string }).t);
        expect(scene.more).toBe(Math.max(0, n - MAX_SHOWN));
        if (scene.more > 0) expect(texts).toContain(moreCount(n - MAX_SHOWN, "bn"));
        else expect(texts.some((t) => t.startsWith("আরও"))).toBe(false);
        expect(texts).toContain("myfoodalbum.com");
        expect(scene.nodes.filter((x) => x.k === "img")).toHaveLength(Math.min(n, MAX_SHOWN));
      }
    }
  });

  it("the same selection gives the same plate regardless of order", () => {
    const ids = allIds.slice(0, 40);
    const a = buildCard({ plate: parsePlateKey("party")!, ids, lang: "bn", size: "square" });
    const b = buildCard({ plate: parsePlateKey("party")!, ids: [...ids].reverse(), lang: "bn", size: "square" });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("large plates represent many kinds of dish, not just the first rows", () => {
    const { shown } = representatives(canonicalIds(allIds));
    const subs = new Set(shown.map((id) => DISHES.find((d) => d.id === id)!.sub));
    expect(subs.size).toBeGreaterThanOrEqual(8);
  });

  it("favourites and occasion plates show a count and no score", () => {
    const fav = plateFacts(parsePlateKey("favorites")!, DEMO.favorites, "bn");
    expect(fav).toMatchObject({ countLine: "৩টি পদ", detailLine: "", badge: "" });
    const party = plateFacts(parsePlateKey("party")!, DEMO.party, "bn", "2026-11-13");
    expect(party).toMatchObject({ countLine: "৪টি পদ", detailLine: "১৩ নভেম্বর ২০২৬", badge: "" });
  });

  it("a lifetime plate counts only dishes of its own category", () => {
    const street = parsePlateKey("c-street-food")!;
    const total = DISHES.filter((d) => d.cats.includes("street-food")).length;
    const facts = plateFacts(street, ["fuchka", "kacchi-biryani"], "bn"); // kacchi is not street food
    expect(facts.countLine).toBe("১টি পদ");
    expect(facts.detailLine.startsWith(outOf(1, total, "bn"))).toBe(true);
    const scene = buildCard({ plate: street, ids: ["fuchka", "kacchi-biryani"], lang: "bn", size: "square" });
    expect(scene.shown).toEqual(["fuchka"]);
  });
});

describe("layout", () => {
  it("bowls never overlap and stay inside the plate, for every count", () => {
    for (let n = 1; n <= MAX_SHOWN; n++) {
      const { slots } = slotsFor(n);
      expect(slots).toHaveLength(n);
      slots.forEach((a, i) => {
        expect(Math.hypot(a.x, a.y) + a.r).toBeLessThanOrEqual(0.97);
        slots.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(a.r + b.r - 1e-9));
      });
    }
  });
});

describe("completion and the overall score", () => {
  const dishes = [dish("a", ["x"]), dish("b", ["x", "y"]), dish("c", ["y"]), dish("d", ["y"], "fish"), dish("e", ["draft-only"])];
  const cats = [cat("x"), cat("y")];

  it("each category has its own completion with its own denominator", () => {
    const tasted = new Set(["a", "b"]);
    expect(categoryCompletion("x", tasted, dishes)).toEqual({ tasted: 2, total: 2, percent: 100 });
    expect(categoryCompletion("y", tasted, dishes)).toEqual({ tasted: 1, total: 3, percent: 33 });
  });

  it("a dish in several categories counts once in the overall score", () => {
    const o = overallCompletion(new Set(["b"]), dishes, cats);
    expect(o).toEqual({ tasted: 1, total: 4, percent: 25 }); // b is in x and y but is one dish; e is in no published category
    expect(overallCompletion(new Set(["a", "b", "c", "d"]), dishes, cats).percent).toBe(100);
  });

  it("overall is separate from, and never larger than, the sum of categories", () => {
    const tasted = new Set(allIds.slice(0, 30));
    const overall = overallCompletion(tasted);
    const sum = CATEGORIES.reduce((n, c) => n + categoryCompletion(c.id, tasted).tasted, 0);
    expect(overall.tasted).toBeLessThanOrEqual(sum);
    expect(overall.total).toBe(new Set(DISHES.filter((d) => d.cats.some((c) => CATEGORIES.some((k) => k.id === c))).map((d) => d.id)).size);
  });

  it("subcategory rows add up to the category", () => {
    const tasted = new Set(allIds.filter((_, i) => i % 3 === 0));
    for (const c of CATEGORIES) {
      const rows = subcategoryCompletion(c.id, tasted);
      const whole = categoryCompletion(c.id, tasted);
      expect(rows.reduce((n, r) => n + r.tasted, 0)).toBe(whole.tasted);
      expect(rows.reduce((n, r) => n + r.total, 0)).toBe(whole.total);
    }
  });

  it("percentages round down", () => {
    expect(percent(18, 42)).toBe(42); // 42.86 → 42
    expect(percent(89, 90)).toBe(98);
    expect(percent(0, 0)).toBe(0);
    expect(percent(91, 91)).toBe(100);
  });
});

describe("explorer title rules", () => {
  it("no title with nothing selected", () => {
    expect(explorerTitle(0, 91)).toBeNull();
  });
  it("each published threshold gives its title, and one below gives the previous one", () => {
    const at = (p: number) => explorerTitle(p, 100)!.id;
    expect(at(1)).toBe("new");
    expect(at(9)).toBe("new");
    expect(at(10)).toBe("traveller");
    expect(at(24)).toBe("traveller");
    expect(at(25)).toBe("explorer");
    expect(at(49)).toBe("explorer");
    expect(at(50)).toBe("pro");
    expect(at(74)).toBe("pro");
    expect(at(75)).toBe("ustad");
    expect(at(89)).toBe("ustad");
    expect(at(90)).toBe("legend");
    expect(at(100)).toBe("legend");
  });
  it("uses the rounded-down percentage, so 9.9% is not yet 10%", () => {
    expect(explorerTitle(9, 91)!.id).toBe("new"); // 9.89%
    expect(explorerTitle(10, 91)!.id).toBe("traveller"); // 10.99%
  });
  it("rules are ordered and every title exists in both languages", () => {
    const mins = TITLE_RULES.map((r) => r.min);
    expect(mins).toEqual([...mins].sort((a, b) => b - a));
    for (const r of TITLE_RULES) expect(r.bn && r.en).toBeTruthy();
  });
});

describe("search", () => {
  const find = (q: string) => searchDishes(DISHES, q).map((d) => d.id);
  it("finds kacchi by Bangla, English and romanised spellings", () => {
    for (const q of ["কাচ্চি", "kacchi", "kachchi", "Kachi", "KACCHI BIRIYANI", "কাচ্চি বিরিয়ানি"]) expect(find(q)[0]).toBe("kacchi-biryani");
  });
  it("is forgiving about common spelling differences", () => {
    expect(find("fuska")).toContain("fuchka");
    expect(find("phuchka")).toContain("fuchka");
    expect(find("vorta")).toContain("aloo-bhorta");
    expect(find("jalebi")).toContain("jilapi");
    expect(find("পিয়াজু")).toContain("piyaju");
    expect(find("মিস্টি দই")).toContain("mishti-doi");
  });
  it("returns nothing for nonsense and everything for an empty query", () => {
    expect(find("pizza xyz")).toEqual([]);
    expect(find("   ")).toHaveLength(DISHES.length);
  });
  it("fold treats both written forms of য় the same", () => {
    expect(fold("বিরিয়ানি")).toBe(fold("বিরিয়ানি".normalize("NFD")));
  });
});

describe("names on pictures and the foods-I-have-eaten plate", () => {
  const opt = { headH: 58, gap: 8, pad: 12, bandGap: 14, minTile: 84, maxTile: 220, labelFrom: 150, headMinW: 340 };
  const box = { x: 44, y: 300, w: 992, h: 660 };
  const some = (from: number, n: number) => canonicalIds(allIds.slice(from, from + n));

  it("puts the person's name in the heading, and falls back to the brand", () => {
    expect(ownerTitle("ইমরান", "bn")).toBe("ইমরান-এর খাবারের অ্যালবাম");
    expect(ownerTitle("  ", "bn")).toBe("আমার খাবারের অ্যালবাম");
    expect(ownerTitle(undefined, "bn")).toBe("আমার খাবারের অ্যালবাম");
    expect(ownerTitle("Imran", "en")).toBe("Imran's Food Album");
    for (const key of ["tasted", "c-bangladeshi", "favorites", "party"]) {
      const named = buildCard({ plate: parsePlateKey(key)!, ids: DEMO.tasted, lang: "bn", size: "square", displayName: "ইমরান" });
      const texts = named.nodes.flatMap((n) => (n.k === "text" ? [n.t] : []));
      expect(texts).toContain("ইমরান-এর খাবারের অ্যালবাম");
      expect(texts).toContain("myfoodalbum.com");
      const anon = buildCard({ plate: parsePlateKey(key)!, ids: DEMO.tasted, lang: "bn", size: "square" });
      expect(anon.nodes.flatMap((n) => (n.k === "text" ? [n.t] : []))).toContain("আমার খাবারের অ্যালবাম");
    }
  });

  it("shows the score to one decimal place without rounding up", () => {
    expect(pct1(12, 91, "bn")).toBe("১৩.১%"); // 13.18…
    expect(pct1(14, 145, "en")).toBe("9.6%"); // 9.65…
    expect(pct1(6, 30, "en")).toBe("20%");
    expect(pct1(91, 91, "bn")).toBe("১০০%");
    expect(pct1(0, 0, "en")).toBe("0%");
    expect(ratio(12, 91, "bn")).toBe("১২/৯১");
  });

  it("the plate shows each country's ratio and the total", () => {
    const plate = parsePlateKey("tasted")!;
    expect(plate.kind).toBe("passport");
    const scene = buildCard({ plate, ids: DEMO.tasted, lang: "bn", size: "portrait" });
    const texts = scene.nodes.flatMap((n) => (n.k === "text" ? [n.t] : []));
    const total = DISHES.filter((d) => d.cats.includes("bangladeshi")).length;
    expect(texts).toContain("আমি যেসব খাবার খেয়েছি");
    expect(texts).toContain(`বাংলাদেশি ${ratio(DEMO.tasted.length, total, "bn")}`);
    expect(texts).toContain("মোট স্কোর");
    // Bangladeshi food is local: the page is stamped FOOD ALBUM, not FOOD PASSPORT
    expect(texts).toContain("ALBUM");
    expect(texts).not.toContain("PASSPORT");
    expect(texts).toContain("myfoodalbum.com");
    // the sample holds only Bangladeshi dishes, so the total score is out of the Bangladeshi dishes alone
    expect(texts).toContain(ratio(DEMO.tasted.length, total, "bn"));
    expect(scene.shown).toHaveLength(DEMO.tasted.length);
    expect(scene.more).toBe(0);
    const facts = plateFacts(plate, DEMO.tasted, "bn");
    expect(facts.title).toBe("আমি যেসব খাবার খেয়েছি");
    expect(facts.countLine).toBe(dishCount(DEMO.tasted.length, "bn"));
    expect(CUISINES.map((c) => c.cc)).toContain("bd");
  });

  it("every dish is either shown or counted in the 'more' number, at every size", () => {
    for (const size of Object.keys(SIZES) as SizeId[]) {
      // only dishes of a country count on this page (everyday dishes such as rice and dal are in no album)
      const pool = DISHES.filter((d) => CUISINES.some((c) => d.cats.includes(c.id))).map((d) => d.id);
      for (const n of [0, 1, 7, 30, pool.length]) {
        const scene = buildCard({ plate: parsePlateKey("tasted")!, ids: pool.slice(0, n), lang: "bn", size });
        expect(scene.shown.length + scene.more).toBe(n);
        expect(new Set(scene.shown).size).toBe(scene.shown.length);
      }
    }
  });

  it("several countries: small sections share a row, tiles stay inside the box and never overlap", () => {
    const sections = [
      { id: "bd", ids: some(0, 12) },
      { id: "th", ids: some(20, 1) },
      { id: "jp", ids: some(30, 1) },
      { id: "it", ids: some(40, 3) },
    ];
    const L = passportLayout(sections, box, opt);
    expect(L.cells.map((c) => c.id)).toEqual(["bd", "th", "jp", "it"]);
    expect(L.more).toBe(0);
    expect(L.shown).toHaveLength(17);
    const [, th, jp] = L.cells;
    expect(th.y).toBe(jp.y); // the two one-dish countries sit side by side
    const tiles = L.cells.flatMap((c) => c.tiles);
    for (const c of L.cells) {
      expect(c.x).toBeGreaterThanOrEqual(box.x);
      expect(c.x + c.w).toBeLessThanOrEqual(box.x + box.w + 1);
      expect(c.y + c.h).toBeLessThanOrEqual(box.y + box.h + 1);
      for (const t of c.tiles) {
        expect(t.x).toBeGreaterThanOrEqual(c.x);
        expect(t.x + L.tile).toBeLessThanOrEqual(c.x + c.w + 1);
        expect(t.y + L.tile + L.labelH).toBeLessThanOrEqual(c.y + c.h + 1);
      }
    }
    for (let i = 0; i < tiles.length; i++)
      for (let j = i + 1; j < tiles.length; j++) expect(Math.abs(tiles[i].x - tiles[j].x) >= L.tile || Math.abs(tiles[i].y - tiles[j].y) >= L.tile).toBe(true);
  });

  it("too many dishes for the space: every country keeps a section and the hidden count is exact", () => {
    const sections = ["a", "b", "c", "d", "e", "f"].map((id, i) => ({ id, ids: some(i * 15, 15) }));
    const L = passportLayout(sections, { ...box, h: 420 }, opt);
    expect(L.cells).toHaveLength(6);
    expect(L.tile).toBe(opt.minTile);
    expect(L.more).toBeGreaterThan(0);
    expect(L.shown.length + L.more).toBe(90);
    expect(L.cells.reduce((a, c) => a + c.hidden, 0)).toBe(L.more);
    for (const c of L.cells) {
      expect(c.tiles.length).toBeGreaterThan(0);
      expect(c.y + c.h).toBeLessThanOrEqual(box.y + 420 + 1);
    }
  });
});

describe("the favourites album page", () => {
  const fav = parsePlateKey("favorites")!;
  const all = DISHES.map((d) => d.id);
  it("every chosen dish is shown or counted in 'আরও N', at every size, and tiles never overlap", () => {
    for (const size of Object.keys(SIZES) as SizeId[]) {
      for (const n of [0, 1, 3, 6, 9, 20, 60, all.length]) {
        const scene = buildCard({ plate: fav, ids: all.slice(0, n), lang: "bn", size });
        const texts = scene.nodes.flatMap((x) => (x.k === "text" ? [x.t] : []));
        expect(scene.shown.length + scene.more, `${size} ${n}`).toBe(n);
        expect(scene.nodes.filter((x) => x.k === "img"), `${size} ${n}`).toHaveLength(scene.shown.length);
        if (scene.more > 0) expect(texts.some((t) => t.includes(moreCount(scene.more, "bn")))).toBe(true);
        else expect(texts.some((t) => t.includes("আরও"))).toBe(false);
        expect(texts.some((t) => t.startsWith(dishCount(n, "bn"))), `${size} ${n}`).toBe(true);
        expect(texts).toContain("myfoodalbum.com");
        expect(texts).toContain("আমার পছন্দের খাবার");
        // no score on this album
        expect(texts).not.toContain("মোট স্কোর");
        const imgs = scene.nodes.flatMap((x) => (x.k === "img" ? [x] : []));
        for (let i = 0; i < imgs.length; i++)
          for (let j = i + 1; j < imgs.length; j++) expect(Math.hypot(imgs[i].cx - imgs[j].cx, imgs[i].cy - imgs[j].cy), `${size} ${n}`).toBeGreaterThanOrEqual(imgs[i].r + imgs[j].r - 0.5);
      }
    }
  });
  it("a handful of dishes is shown large, all of them, with their names", () => {
    const ids = DEMO.favorites;
    const scene = buildCard({ plate: fav, ids, lang: "bn", size: "square" });
    expect(scene.shown).toHaveLength(ids.length);
    const texts = scene.nodes.flatMap((x) => (x.k === "text" ? [x.t] : []));
    for (const id of ids) expect(texts).toContain(DISHES.find((d) => d.id === id)!.bn);
  });
});

describe("homepage samples ('দেখতে যেমন হবে')", () => {
  const countryOf = (id: string) => DISHES.find((d) => d.id === id)?.cats.find((c) => CUISINES.some((k) => k.id === c));

  it("the several-countries sample uses real dishes from six countries and is scored over just those", () => {
    for (const id of DEMO_WORLD) expect(countryOf(id), id).toBeTruthy();
    const countries = [...new Set(DEMO_WORLD.map(countryOf))];
    expect(countries).toHaveLength(6);
    const scene = buildCard({ plate: parsePlateKey("tasted")!, ids: DEMO_WORLD, lang: "bn", size: "portrait", sample: true });
    const texts = scene.nodes.flatMap((n) => (n.k === "text" ? [n.t] : []));
    const total = countries.reduce((n, c) => n + categoryCompletion(c!, new Set()).total, 0);
    expect(texts).toContain(ratio(DEMO_WORLD.length, total, "bn"));
    expect(texts).toContain("PASSPORT");
    expect(scene.shown.length + scene.more).toBe(DEMO_WORLD.length);
  });

  it("each foreign-country sample holds only that country's dishes and shows them all", () => {
    for (const d of DEMO_COUNTRY) {
      const plate = parsePlateKey(d.plate)!;
      expect(plate.kind, d.plate).toBe("lifetime");
      for (const id of d.ids) expect(countryOf(id), `${d.plate}: ${id}`).toBe(d.plate.slice(2));
      const scene = buildCard({ plate, ids: d.ids, lang: "bn", size: "portrait", sample: true });
      expect(scene.shown, d.plate).toHaveLength(d.ids.length);
      expect(scene.more).toBe(0);
    }
  });
});

describe("catalog and wording", () => {
  it("every dish has one record and the demo plates use real dishes", () => {
    expect(new Set(allIds).size).toBe(allIds.length);
    for (const ids of Object.values(DEMO)) expect(canonicalIds(ids)).toHaveLength(ids.length);
  });
  it("occasion pickers lead with dishes that suit the occasion", () => {
    expect(pickerOrder(parsePlateKey("treat")!).slice(0, 12).every((d) => d.occ.includes("treat"))).toBe(true);
    expect(pickerOrder(parsePlateKey("favorites")!)[0].id).toBe("kacchi-biryani");
  });
  it("Bangla numbers and dates", () => {
    expect(num(1890, "bn")).toBe("১৮৯০");
    expect(dishCount(18, "bn")).toBe("১৮টি পদ");
    expect(outOf(18, 42, "bn")).toBe("৪২টির মধ্যে ১৮টি");
    expect(moreCount(81, "bn")).toBe("আরও ৮১টি পদ");
    expect(formatDate("2026-11-13", "bn")).toBe("১৩ নভেম্বর ২০২৬");
    expect(dishCount(1, "en")).toBe("1 dish");
  });
});

describe("colour contrast of the text pairs in use (WCAG AA, 4.5:1)", () => {
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  const pairs: [string, string, string][] = [
    ["green on cream", "#173D32", "#FFF7E9"],
    ["cream on green", "#FFF7E9", "#173D32"],
    ["white on terracotta button", "#FFFFFF", "#A83E2A"],
    ["deep terracotta on cream", "#8F3322", "#FFF7E9"],
    ["brass ink on cream", "#7A5518", "#FFF7E9"],
    ["light brass on green", "#E2C285", "#173D32"],
    ["cream on party red", "#FFF7E9", "#8F3322"],
    ["treat brown on treat cream", "#5A2114", "#F7E6C8"],
    ["green on draft banner", "#173D32", "#EBD8AE"],
    ["favourites title on favourites paper", "#6E2340", "#FBEEEA"],
    ["favourites title on its panel", "#6E2340", "#FFF8F4"],
    ["cream on favourites ribbon", "#FFF7E9", "#9B3A5C"],
    ["cream on favourites frame (domain mark)", "#FFF7E9", "#7E2A4A"],
  ];
  for (const [name, fg, bg] of pairs) it(name, () => expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5));
  it("plain brass on cream fails, which is why it is not used for text", () => expect(ratio("#C69C5D", "#FFF7E9")).toBeLessThan(4.5));
});
