import { CATEGORIES, CUISINES, DISHES, SUBCATEGORIES, type Category, type Dish } from "./catalog";

/** Countries the person has at least one dish from, in catalog order. */
export function addedCuisines(tasted: Set<string>, dishes: Dish[] = DISHES, cuisines: Category[] = CUISINES): Category[] {
  const hit = new Set(dishes.filter((d) => tasted.has(d.id)).flatMap((d) => d.cats));
  return cuisines.filter((c) => hit.has(c.id));
}

/** Total score of the "Foods I have eaten" plate. It counts only the countries in the album:
 *  with Bangladeshi dishes alone it is out of the Bangladeshi dishes; add Thai dishes and it is
 *  out of Bangladeshi + Thai, and so on. Each dish is counted once. An album with no country
 *  yet is scored against every country (0 of all), so it never reads "0/0". */
export function cuisineCompletion(tasted: Set<string>, dishes: Dish[] = DISHES, cuisines: Category[] = CUISINES): Completion {
  const added = addedCuisines(tasted, dishes, cuisines);
  return overallCompletion(tasted, dishes, added.length ? added : cuisines);
}

/** Explorer titles for lifetime-tasted plates. The same table is shown on /rules.
 *  A title is earned when the completion percentage (rounded down) reaches `min`. */
export const TITLE_RULES = [
  { min: 90, id: "legend", bn: "খাবারের কিংবদন্তি", en: "Food Legend" },
  { min: 75, id: "ustad", bn: "স্বাদের ওস্তাদ", en: "Master of Taste" },
  { min: 50, id: "pro", bn: "পাকা ভোজনরসিক", en: "Seasoned Foodie" },
  { min: 25, id: "explorer", bn: "খাদ্য অভিযাত্রী", en: "Food Explorer" },
  { min: 10, id: "traveller", bn: "স্বাদের পথিক", en: "Taste Traveller" },
  { min: 0, id: "new", bn: "নতুন ভোজনরসিক", en: "New Foodie" },
] as const;

export type TitleRule = (typeof TITLE_RULES)[number];

/** Whole-number percentage, always rounded down so nobody is shown a level they have not reached. */
export function percent(tasted: number, total: number): number {
  if (total <= 0) return 0;
  return Math.floor((tasted * 100) / total);
}

/** No title until at least one dish is tasted. */
export function explorerTitle(tasted: number, total: number): TitleRule | null {
  if (tasted <= 0 || total <= 0) return null;
  const p = percent(tasted, total);
  return TITLE_RULES.find((r) => p >= r.min) ?? null;
}

export type Completion = { tasted: number; total: number; percent: number };

function completion(pool: Dish[], tasted: Set<string>): Completion {
  const n = pool.reduce((acc, d) => acc + (tasted.has(d.id) ? 1 : 0), 0);
  return { tasted: n, total: pool.length, percent: percent(n, pool.length) };
}

/** Completion of one category: dishes of that category the person has tasted. */
export function categoryCompletion(categoryId: string, tasted: Set<string>, dishes: Dish[] = DISHES): Completion {
  return completion(dishes.filter((d) => d.cats.includes(categoryId)), tasted);
}

/** Completion per subcategory inside one category (only subcategories that have dishes there). */
export function subcategoryCompletion(categoryId: string, tasted: Set<string>, dishes: Dish[] = DISHES) {
  const pool = dishes.filter((d) => d.cats.includes(categoryId));
  return SUBCATEGORIES.map((s) => ({ sub: s, ...completion(pool.filter((d) => d.sub === s.id), tasted) })).filter((r) => r.total > 0);
}

/** Overall score across every published lifetime category. Each dish is one record,
 *  so a dish that sits in several categories is counted once. */
export function overallCompletion(tasted: Set<string>, dishes: Dish[] = DISHES, categories: Category[] = CATEGORIES): Completion {
  const ids = new Set(categories.map((c) => c.id));
  return completion(dishes.filter((d) => d.cats.some((c) => ids.has(c))), tasted);
}
