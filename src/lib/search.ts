import type { Dish } from "./catalog";

/** Folds text so that different spellings of the same word compare equal.
 *  Works for Bangla ("বিরিয়ানি" typed with either form of য়) and for romanised
 *  Bangla ("kacchi", "kachchi", "kachi" → the same key). */
export function fold(input: string): string {
  let s = input.normalize("NFC").toLowerCase();
  // Bangla: drop joiners and nukta differences, merge long/short vowels and look-alike letters
  s = s
    .replace(/[‌‍]/g, "")
    .replace(/য়/g, "য") // য় → য
    .replace(/ড়/g, "ড") // ড় → ড
    .replace(/ঢ়/g, "ঢ") // ঢ় → ঢ
    .replace(/়/g, "")
    .replace(/ী/g, "ি") // ী → ি
    .replace(/ূ/g, "ু") // ূ → ু
    .replace(/ঈ/g, "ই") // ঈ → ই
    .replace(/ঊ/g, "উ") // ঊ → উ
    .replace(/ণ/g, "ন") // ণ → ন
    .replace(/[শষ]/g, "স") // শ ষ → স
    .replace(/[ঁংঃ]/g, ""); // ঁ ং ঃ
  // Romanised: common alternative spellings
  s = s
    .replace(/[^a-z0-9ঀ-৿]+/g, "")
    .replace(/chh|cch|chch/g, "ch")
    .replace(/sh/g, "s")
    .replace(/ph/g, "f")
    .replace(/bh|v/g, "b")
    .replace(/z/g, "j")
    .replace(/ee|y|ie/g, "i")
    .replace(/oo|ou/g, "u")
    .replace(/w/g, "o")
    .replace(/q/g, "k")
    .replace(/([a-z])\1+/g, "$1")
    .replace(/([bcdgjkpt])h/g, "$1")
    .replace(/a/g, "o"); // "morog"/"murog", "polao"/"pulao" differences are small; a≈o in romanised Bangla
  return s;
}

type Entry = { dish: Dish; keys: string[] };
const cache = new WeakMap<Dish[], Entry[]>();

function index(dishes: Dish[]): Entry[] {
  let idx = cache.get(dishes);
  if (!idx) {
    idx = dishes.map((dish) => ({ dish, keys: [dish.bn, dish.en, ...dish.al].map(fold).filter(Boolean) }));
    cache.set(dishes, idx);
  }
  return idx;
}

/** Returns dishes matching the query, best matches first. An empty query returns everything. */
export function searchDishes(dishes: Dish[], query: string): Dish[] {
  const q = fold(query);
  if (!q) return dishes;
  const hits: { dish: Dish; rank: number }[] = [];
  for (const { dish, keys } of index(dishes)) {
    let rank = 0;
    for (const k of keys) {
      if (k === q) rank = Math.max(rank, 3);
      else if (k.startsWith(q)) rank = Math.max(rank, 2);
      else if (k.includes(q)) rank = Math.max(rank, 1);
    }
    if (rank) hits.push({ dish, rank });
  }
  return hits.sort((a, b) => b.rank - a.rank).map((h) => h.dish);
}
