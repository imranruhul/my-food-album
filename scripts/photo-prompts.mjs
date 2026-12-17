// Writes the list of dish photo prompts (DISH-PHOTO-PROMPTS.md) from the catalog.
// Run: npm run photo-prompts
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = process.argv[2] || path.join(root, "DISH-PHOTO-PROMPTS.md");

/** Every dish in photo-number order, with its cuisine style. Each dish keeps its own permanent
 *  "photoNo", so adding a file or a dish never renumbers the prompts. */
export function allDishes() {
  const dir = path.join(root, "catalog", "dishes");
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .flatMap((f) => {
      const data = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      return data.dishes.map((d) => ({ ...d, _style: data.style ?? "Bangladeshi" }));
    })
    .sort((a, b) => a.photoNo - b.photoNo);
}

const VESSEL = {
  plate: "served on a round white ceramic plate",
  bowl: "served in a round ceramic bowl",
  clay: "served in a round terracotta clay pot",
  glass: "in a clear glass, seen from above",
  cup: "in a white cup on a saucer",
  leaf: "served on a round piece of banana leaf",
  steamer: "served in a round bamboo steamer basket",
};

export const STYLE =
  "Photorealistic food photo, square 1:1, shot from directly above (top-down). One dish only, centred, with the whole round vessel visible and filling about 85% of the frame. Plain warm cream background, soft natural daylight, gentle shadow. No text, no hands, no cutlery, no other dishes, no table decorations.";

const dishes = allDishes();
const has = (d) => d.rights?.status === "owner-supplied";
const row = (d) => {
  const vessel = VESSEL[d.image.vessel ?? d.image.placeholderRecipe?.[0]] ?? "served in a round dish";
  const desc = d.description.en.replace(/\.$/, "");
  const n = String(d.photoNo).padStart(2, "0");
  return `| ${n} | ${d.name.bn} | \`${d.id}\` | ${d.name.en}, ${d._style} style: ${desc.charAt(0).toLowerCase() + desc.slice(1)}; ${vessel}. |`;
};
const styles = [...new Set(dishes.map((d) => d._style))];
/** [164, 165, …, 183, 209, …, 213] → "164–183 and 209–213" */
function ranges(nums) {
  const out = [];
  for (const n of [...nums].sort((a, b) => a - b)) {
    const last = out[out.length - 1];
    if (last && n === last[1] + 1) last[1] = n;
    else out.push([n, n]);
  }
  return out.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(" and ");
}
const head = "| No. | বাংলা নাম | File id | Prompt |\n|---|---|---|---|";
const need = styles
  .map((s) => ({ s, list: dishes.filter((d) => d._style === s && !has(d)) }))
  .filter((g) => g.list.length)
  .map((g) => `### ${g.s}: ${g.list.length} photos needed (numbers ${ranges(g.list.map((d) => d.photoNo))})\n\n${head}\n${g.list.map(row).join("\n")}`)
  .join("\n\n");
const done = dishes.filter(has);

const md = `# Dish photo prompts: ${dishes.length - done.length} needed, ${done.length} done

## How to use this list

1. In ChatGPT, start a chat and paste the **style line** below once. Ask it to use that style for every image in the chat.
2. Then paste one dish prompt at a time (the last column). One image per dish.
3. Save each image into that country's folder:
   \`D:\\OneDrive\\Website_Social_Media\\My_Food_Album\\ChatGPT_images\\<country>-food\` (for example \`bangladeshi-food\`, \`thai-food\`)
4. Name the file by its **number** or its **id**. Either works: \`92.png\` or \`masala-dosa.png\`. PNG, JPG and WebP are all fine.
5. Tell me when some or all are in the folder. I run the import, which crops each to a square, resizes it, and puts it on the site.

**Numbers never change.** Every dish keeps its number for good, even when dishes or countries are added later. New dishes get the next free number.

**A country stays hidden until you say it is complete.** You can import a country's photos in several rounds. When all of them are in, say so and its switch in \`catalog\\categories.json\` is turned from \`"hidden"\` to \`"published"\`. A published country with a missing photo stops the site from starting and names the missing dishes, so a total ("থাই ৩/২০") is never too small.

**What makes a photo work:** each dish is shown inside a circle. So the dish must be centred, seen from straight above, with its whole bowl or plate inside the frame. A side-angle photo, or one where the bowl is cut off at the edge, will look wrong.

## Style line (paste once)

> ${STYLE}

## Photos still needed

${need || "None. Every dish has a photo."}

## Already done (${done.length})

${head}
${done.map(row).join("\n")}
`;
fs.writeFileSync(out, md);
console.log(`Wrote ${dishes.length - done.length} needed and ${done.length} done prompts to ${out}`);
