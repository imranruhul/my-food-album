// Download painter: draws a scene on a canvas using the fonts the page already has,
// so Bangla text is shaped by the browser itself.
import type { Scene } from "./scene";
import { FONT_BODY, FONT_DISPLAY, dishSrc, isDrawing } from "./svg";

export type ExportFormat = "png" | "jpeg" | "webp";
export const MIME: Record<ExportFormat, string> = { png: "image/png", jpeg: "image/jpeg", webp: "image/webp" };

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image failed: " + src));
    img.src = src;
  });
}

const fontOf = (n: { font: "display" | "body"; weight: number; size: number }) =>
  `${n.weight} ${n.size}px "${n.font === "display" ? FONT_DISPLAY : FONT_BODY}"`;

export async function sceneToCanvas(scene: Scene): Promise<HTMLCanvasElement> {
  // fonts first: every distinct font + the actual text, so the right subsets are fetched
  const texts = scene.nodes.filter((n) => n.k === "text");
  await Promise.all(texts.map((n) => document.fonts.load(fontOf(n), n.t)));
  const ids = [...new Set(scene.nodes.filter((n) => n.k === "img").map((n) => n.id))];
  const images = new Map<string, HTMLImageElement>();
  await Promise.all(ids.map(async (id) => images.set(id, await loadImage(dishSrc(id)))));

  const canvas = document.createElement("canvas");
  canvas.width = scene.w;
  canvas.height = scene.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");
  if (scene.bg !== "none") {
    ctx.fillStyle = scene.bg;
    ctx.fillRect(0, 0, scene.w, scene.h);
  }
  for (const n of scene.nodes) {
    ctx.save();
    ctx.globalAlpha = "o" in n && n.o !== undefined ? n.o : 1;
    if (n.k === "rect" || n.k === "circle" || n.k === "path") {
      let p: Path2D;
      if (n.k === "path") p = new Path2D(n.d);
      else {
        p = new Path2D();
        if (n.k === "circle") p.arc(n.cx, n.cy, n.r, 0, Math.PI * 2);
        else if (n.r) p.roundRect(n.x, n.y, n.w, n.h, n.r);
        else p.rect(n.x, n.y, n.w, n.h);
      }
      if (n.k === "circle" && n.rg) {
        const grad = ctx.createRadialGradient(n.cx, n.cy, 0, n.cx, n.cy, n.r);
        n.rg.forEach((c, i) => grad.addColorStop(i / (n.rg!.length - 1), c));
        ctx.fillStyle = grad;
        ctx.fill(p);
      } else if (n.fill) {
        ctx.fillStyle = n.fill;
        ctx.fill(p);
      }
      if (n.stroke) {
        ctx.strokeStyle = n.stroke;
        ctx.lineWidth = n.sw ?? 1;
        if (n.k === "circle" && n.dash) ctx.setLineDash(n.dash);
        ctx.stroke(p);
      }
    } else if (n.k === "img") {
      const img = images.get(n.id)!;
      if (isDrawing(dishSrc(n.id))) ctx.drawImage(img, n.cx - n.r, n.cy - n.r, n.r * 2, n.r * 2);
      else {
        // a photo: crop to the centre square and clip to the bowl circle
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        ctx.beginPath();
        ctx.arc(n.cx, n.cy, n.r, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, n.cx - n.r, n.cy - n.r, n.r * 2, n.r * 2);
      }
    } else {
      ctx.font = fontOf(n);
      ctx.fillStyle = n.fill;
      ctx.textAlign = n.anchor === "middle" ? "center" : n.anchor;
      ctx.textBaseline = "alphabetic";
      ctx.fillText(n.t, n.x, n.y);
    }
    ctx.restore();
  }
  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement, format: ExportFormat): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        // browsers silently fall back to PNG when they cannot encode a format
        if (!blob || blob.type !== MIME[format]) reject(new Error("format unsupported"));
        else resolve(blob);
      },
      MIME[format],
      0.92
    );
  });
}

/** Which formats this browser can really encode. PNG always works. */
export function supportedFormats(): ExportFormat[] {
  const c = document.createElement("canvas");
  c.width = c.height = 2;
  const ok = (f: ExportFormat) => c.toDataURL(MIME[f]).startsWith("data:" + MIME[f]);
  return (["png", "jpeg", "webp"] as ExportFormat[]).filter((f) => f === "png" || ok(f));
}
