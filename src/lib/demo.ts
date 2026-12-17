/** Dish sets for the labelled sample plates. They go through the same rules as a real plate. */
export const DEMO: Record<"tasted" | "favorites" | "special" | "party" | "treat", string[]> = {
  // only dishes that count in the Bangladeshi album (common dishes such as fuchka count in no album)
  tasted: ["kacchi-biryani", "tehari", "panta-ilish", "shorshe-ilish", "mezbani-beef", "kala-bhuna", "nihari", "haleem", "chap", "patishapta", "chomchom", "roshmalai"],
  favorites: ["kacchi-biryani", "ilish-bhaja", "mishti-doi"],
  party: ["chicken-roast", "morog-polao", "borhani", "firni"],
  special: ["plain-rice", "dal", "aloo-bhorta", "mach-bhaja", "shak-bhaji"],
  treat: ["fuchka", "chotpoti", "singara", "jilapi", "dudh-cha"],
};

/** The mini favourites album on the chooser card: home favourites and a few from abroad, six fill its 3 × 2 grid. */
export const DEMO_FAV_CARD = ["kacchi-biryani", "ilish-bhaja", "fuchka", "pad-thai", "margherita-pizza", "mishti-doi"];

/** "Foods I have eaten" with dishes from several countries: shows the side-by-side country
 *  sections and a total score counted over just these countries. */
export const DEMO_WORLD = [
  "kacchi-biryani", "shorshe-ilish", "mezbani-beef", "roshmalai", // Bangladeshi
  "pad-thai", "tom-yum", // Thai
  "sushi", "ramen", // Japanese
  "butter-chicken", "masala-dosa", // Indian
  "margherita-pizza", "tiramisu", // Italian
  "bibimbap", "tteokbokki", // Korean
];

/** One foreign country's own album each, in that country's look. */
export const DEMO_COUNTRY: { plate: string; ids: string[] }[] = [
  { plate: "c-thai", ids: ["pad-thai", "tom-yum", "green-curry", "som-tam", "mango-sticky-rice", "thai-iced-tea"] },
  { plate: "c-japanese", ids: ["sushi", "ramen", "tempura", "gyoza", "matcha-tea"] },
];
