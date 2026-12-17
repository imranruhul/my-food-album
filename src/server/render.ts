// Server painter: the same scene the browser draws, turned into a PNG.
// Bangla needs real text shaping (conjuncts, vowel signs that move in front of a letter).
// The rasteriser's built-in text engine gets this wrong, so text is shaped here with
// HarfBuzz, the same engine browsers use, and handed over as finished outlines.
import fs from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import * as hb from "harfbuzzjs";
import type { Node, Scene } from "@/lib/plate/scene";
import { circleClipped, dishSrc, sceneToSvg } from "@/lib/plate/svg";

const dishCache = new Map<string, string>();

/** A dish drawing, nested straight into the big SVG so no network or file lookups happen at render time. */
function dishSvg(id: string, x: number, y: number, size: number): string {
  const src = dishSrc(id).split("?")[0];
  let cached = dishCache.get(id);
  if (cached === undefined) {
    try {
      const file = path.join(process.cwd(), "public", ...src.split("/").filter((p) => p && p !== ".."));
      if (src.endsWith(".svg")) cached = fs.readFileSync(file, "utf8").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
      else {
        const mime = src.endsWith(".png") ? "image/png" : src.endsWith(".webp") ? "image/webp" : "image/jpeg";
        cached = `data:${mime};base64,${fs.readFileSync(file).toString("base64")}`;
      }
    } catch {
      cached = `<circle cx="100" cy="100" r="96" fill="#E9DEC6"/>`;
    }
    dishCache.set(id, cached);
  }
  if (cached.startsWith("data:")) return circleClipped(cached, x, y, size);
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 200 200">${cached}</svg>`;
}

type TextNode = Extract<Node, { k: "text" }>;
type Shaper = { font: hb.Font; upem: number; glyphs: Map<number, string> };
const shapers = new Map<string, Shaper>();

function shaper(node: TextNode): Shaper {
  const file = node.font === "display" ? "NotoSerifBengali_700Bold.ttf" : node.weight === 700 ? "NotoSansBengali_700Bold.ttf" : "NotoSansBengali_400Regular.ttf";
  let s = shapers.get(file);
  if (!s) {
    const face = new hb.Face(new hb.Blob(new Uint8Array(fs.readFileSync(path.join(process.cwd(), "assets", "fonts", file)))));
    s = { font: new hb.Font(face), upem: face.upem, glyphs: new Map() };
    shapers.set(file, s);
  }
  return s;
}

const n2 = (v: number) => Math.round(v * 100) / 100;

const BENGALI = /[ঀ-৿‌‍]/u;
const LETTER = /\p{L}|\p{M}/u;

/** Splits a line into Bangla and non-Bangla runs. HarfBuzz picks one script per buffer from
 *  its first letter, so "Imran-এর খাবারের" shaped whole is treated as Latin and the Bangla
 *  vowel signs never move into place. Spaces, digits and punctuation stay with the run they
 *  follow (or the next run, at the start of the line). Exported for tests. */
export function scriptRuns(text: string): string[] {
  const runs: { bengali: boolean | null; t: string }[] = [];
  for (const ch of text) {
    const kind = BENGALI.test(ch) ? true : LETTER.test(ch) ? false : null;
    const last = runs[runs.length - 1];
    if (!last) runs.push({ bengali: kind, t: ch });
    else if (kind === null || last.bengali === null || last.bengali === kind) {
      last.t += ch;
      if (last.bengali === null) last.bengali = kind;
    } else runs.push({ bengali: kind, t: ch });
  }
  return runs.map((r) => r.t);
}

/** One line of text → SVG outlines, positioned like <text> with the same anchor. */
export function textToPaths(node: TextNode): string {
  const s = shaper(node);
  let pen = 0;
  let out = "";
  for (const run of scriptRuns(node.t)) {
    const buffer = new hb.Buffer();
    buffer.addText(run);
    buffer.guessSegmentProperties();
    hb.shape(s.font, buffer);
    const infos = buffer.getGlyphInfos();
    const positions = buffer.getGlyphPositions();
    infos.forEach((info, i) => {
      const pos = positions[i];
      let d = s.glyphs.get(info.codepoint);
      if (d === undefined) {
        d = s.font.glyphToPath(info.codepoint);
        s.glyphs.set(info.codepoint, d);
      }
      if (d) out += `<path transform="translate(${pen + pos.xOffset} ${pos.yOffset})" d="${d}"/>`;
      pen += pos.xAdvance;
    });
  }
  const scale = node.size / s.upem;
  const width = pen * scale;
  const x = node.anchor === "middle" ? node.x - width / 2 : node.anchor === "end" ? node.x - width : node.x;
  const op = node.o !== undefined ? ` opacity="${node.o}"` : "";
  return `<g transform="translate(${n2(x)} ${node.y}) scale(${scale} ${-scale})" fill="${node.fill}"${op}>${out}</g>`;
}

export function sceneToServerSvg(scene: Scene): string {
  return sceneToSvg(scene, { image: dishSvg, fixedSize: true, text: textToPaths });
}

export function sceneToPng(scene: Scene): Uint8Array {
  const resvg = new Resvg(sceneToServerSvg(scene), { font: { loadSystemFonts: false }, fitTo: { mode: "original" } });
  return resvg.render().asPng();
}