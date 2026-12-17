import data from "@/generated/catalog.json";

export type Lang = "bn" | "en";
export type Dish = {
  id: string;
  bn: string;
  en: string;
  al: string[];
  sub: string;
  cats: string[];
  occ: string[];
  pop: number;
  /** Full-size image, used for downloads and share images. */
  img: string;
  /** Small image for the screen. */
  th: string;
  rv: boolean;
  /** District of a local-food dish (আঞ্চলিক খাবার), an id from PLACES. */
  dt?: string;
};
/** A district on the local-food map; x, y in the drawing units of plate/bd-map.json. */
export type Place = { id: string; bn: string; en: string; div: string; x: number; y: number };
/** cc: country code for the flag (cuisines only). sbn/sen: short name, e.g. "বাংলাদেশি". */
export type Category = { id: string; kind: string; bn: string; en: string; blurbBn: string; blurbEn: string; cc: string; sbn: string; sen: string };
export type Subcategory = { id: string; bn: string; en: string };

export const catalog = data as { draft: boolean; placeholders: boolean; categories: Category[]; subcategories: Subcategory[]; dishes: Dish[]; places?: Place[] };
export const PLACES: Place[] = catalog.places ?? [];
export const getPlace = (id: string | undefined) => PLACES.find((p) => p.id === id);
/** The local-food album: dishes pinned to their district on a map of Bangladesh. */
export const isRegion = (c: Category) => c.kind === "region";

/** Dishes in canonical catalog order (subcategory order, then popularity). */
export const DISHES: Dish[] = catalog.dishes;
export const CATEGORIES: Category[] = catalog.categories;
export const SUBCATEGORIES: Subcategory[] = catalog.subcategories;
/** Country cuisines: each is one section of the "Foods I have eaten" plate. */
export const CUISINES: Category[] = CATEGORIES.filter((c) => c.kind === "cuisine");
const cuisineIds = new Set(CUISINES.map((c) => c.id));
export const inAnyCuisine = (d: Dish) => d.cats.some((c) => cuisineIds.has(c));

const byId = new Map(DISHES.map((d) => [d.id, d]));
const order = new Map(DISHES.map((d, i) => [d.id, i]));

export const getDish = (id: string) => byId.get(id);
export const getCategory = (id: string) => CATEGORIES.find((c) => c.id === id);
export const dishName = (d: Dish, lang: Lang) => (lang === "bn" ? d.bn : d.en);

/** Removes unknown and duplicate ids and puts the rest in catalog order, so the
 *  same selection always gives the same plate no matter the order of taps. */
export function canonicalIds(ids: Iterable<string>): string[] {
  const set = new Set<string>();
  for (const id of ids) if (byId.has(id)) set.add(id);
  return [...set].sort((a, b) => order.get(a)! - order.get(b)!);
}

// ---------- plates

export type OccasionVariant = "special" | "party" | "treat";
export type PlateSpec =
  | { kind: "favorites"; key: "favorites" }
  | { kind: "occasion"; key: OccasionVariant; variant: OccasionVariant }
  | { kind: "lifetime"; key: string; category: Category }
  /** "Foods I have eaten": every cuisine together, one section per country. */
  | { kind: "passport"; key: "tasted" };

export const OCCASIONS: OccasionVariant[] = ["special", "party", "treat"];

/** URL key → plate. Lifetime plates are "c-<category id>", so new categories need no code. */
export function parsePlateKey(key: string): PlateSpec | null {
  if (key === "favorites") return { kind: "favorites", key };
  if (key === "special" || key === "party" || key === "treat") return { kind: "occasion", key, variant: key };
  if (key === "tasted") return { kind: "passport", key };
  if (key.startsWith("c-")) {
    const category = getCategory(key.slice(2));
    if (category) return { kind: "lifetime", key, category };
  }
  return null;
}

/** Every dish that may be chosen for a plate, in catalog order. */
export function dishesForPlate(plate: PlateSpec): Dish[] {
  if (plate.kind === "lifetime") return DISHES.filter((d) => d.cats.includes(plate.category.id));
  if (plate.kind === "passport") return DISHES.filter(inAnyCuisine);
  return DISHES;
}

/** Picker order: familiar dishes first. For occasion plates, dishes that suit the occasion lead. */
export function pickerOrder(plate: PlateSpec): Dish[] {
  const list = [...dishesForPlate(plate)];
  const boost = (d: Dish) => (plate.kind === "occasion" && d.occ.includes(plate.variant) ? 1000 : 0);
  return list.sort((a, b) => boost(b) + b.pop - (boost(a) + a.pop) || a.id.localeCompare(b.id));
}

export const FAMILIAR_COUNT = 12;
