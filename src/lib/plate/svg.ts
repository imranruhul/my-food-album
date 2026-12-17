import { getDish } from "../catalog";
import type { Node, Scene } from "./scene";

export const FONT_DISPLAY = "Noto Serif Bengali";
export const FONT_BODY = "Noto Sans Bengali";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export type SvgOptions = {
  /** How a dish image is put into the SVG. In the browser: an <image> pointing at the file.
   *  On the server: the dish drawing itself, nested, so no network is needed. */
  image: (id: string, x: number, y: number, size: number) => string;
  /** Adds width/height attributes (needed when the SVG is turned into a PNG). */
  fixedSize?: boolean;
  /** Replaces <text> with ready-made outlines (server only). */
  text?: (node: Extract<Node, { k: "text" }>) => string;
  title?: string;
};

/** Ids are derived from what they describe, so the server and the browser produce the same markup.
 *  Two identical gradients sharing an id is harmless. */
function hashId(prefix: string, s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return `${prefix}${(h >>> 0).toString(36)}`;
}
function paint(n: Node, o: SvgOptions): string {
  const op = "o" in n && n.o !== undefined ? ` opacity="${n.o}"` : "";
  switch (n.k) {
    case "rect":
      return `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}"${n.r ? ` rx="${n.r}"` : ""} fill="${n.fill ?? "none"}"${n.stroke ? ` stroke="${n.stroke}" stroke-width="${n.sw ?? 1}"` : ""}${op}/>`;
    case "circle":
      if (n.rg) {
        const id = hashId("mfp-g", `${n.cx},${n.cy},${n.r},${n.rg.join()}`);
        const stops = n.rg.map((c, i) => `<stop offset="${i / (n.rg!.length - 1)}" stop-color="${c}"/>`).join("");
        return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${n.cx}" cy="${n.cy}" r="${n.r}">${stops}</radialGradient><circle cx="${n.cx}" cy="${n.cy}" r="${n.r}" fill="url(#${id})"${op}/>`;
      }
      return `<circle cx="${n.cx}" cy="${n.cy}" r="${n.r}" fill="${n.fill ?? "none"}"${n.stroke ? ` stroke="${n.stroke}" stroke-width="${n.sw ?? 1}"` : ""}${n.dash ? ` stroke-dasharray="${n.dash.join(" ")}"` : ""}${op}/>`;
    case "path":
      return `<path d="${n.d}" fill="${n.fill ?? "none"}"${n.stroke ? ` stroke="${n.stroke}" stroke-width="${n.sw ?? 1}"` : ""}${op}/>`;
    case "img":
      return o.image(n.id, n.cx - n.r, n.cy - n.r, n.r * 2);
    case "text":
      if (o.text) return o.text(n);
      return `<text x="${n.x}" y="${n.y}" font-family="'${n.font === "display" ? FONT_DISPLAY : FONT_BODY}'" font-size="${n.size}" font-weight="${n.weight}" fill="${n.fill}" text-anchor="${n.anchor}"${op}>${esc(n.t)}</text>`;
  }
}

export function sceneToSvg(scene: Scene, o: SvgOptions): string {
  const size = o.fixedSize ? ` width="${scene.w}" height="${scene.h}"` : "";
  const bg = scene.bg === "none" ? "" : `<rect width="${scene.w}" height="${scene.h}" fill="${scene.bg}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${scene.w} ${scene.h}"${size} ${o.title === "" ? 'aria-hidden="true"' : `role="img" aria-label="${esc(o.title ?? scene.alt)}"`}>${bg}${scene.nodes.map((n) => paint(n, o)).join("")}</svg>`;
}

/** Browser painter: dish images are loaded by URL. */
/** Photos (anything that is not one of the round SVG drawings) are cropped to a circle so they sit in the bowl. */
export function circleClipped(href: string, x: number, y: number, size: number): string {
  const id = hashId("mfp-c", `${x},${y},${size}`);
  return `<clipPath id="${id}"><circle cx="${x + size / 2}" cy="${y + size / 2}" r="${size / 2}"/></clipPath><image href="${href}" x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`;
}
/** True for the round SVG drawings, false for photos. */
export const isDrawing = (src: string) => src.split("?")[0].endsWith(".svg");
export const dishSrc = (id: string) => getDish(id)?.img ?? `/dishes/${id}.svg`;
/** On screen the small image is enough; downloads and the server use the full one. */
export const browserImage = (id: string, x: number, y: number, size: number) => {
  const src = getDish(id)?.th ?? dishSrc(id);
  return isDrawing(src) ? `<image href="${src}" x="${x}" y="${y}" width="${size}" height="${size}"/>` : circleClipped(src, x, y, size);
};
