// Small country flags, drawn with the same instructions as everything else on a card,
// so they look identical in the page, in downloads and in the server-made image.
import type { Node } from "./scene";

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Flags that can be drawn. A cuisine with any other country code simply gets no flag. */
export const FLAG_CODES = ["bd", "th", "jp", "in", "it", "tr", "cn", "kr", "us", "gb"] as const;
export const hasFlag = (code: string) => (FLAG_CODES as readonly string[]).includes(code);

function star(cx: number, cy: number, R: number, rotation: number): string {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = rotation + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? R : R * 0.382;
    d += `${i === 0 ? "M" : "L"}${r1(cx + Math.cos(a) * rad)} ${r1(cy + Math.sin(a) * rad)}`;
  }
  return d + "Z";
}

/** Draws the flag in the box (x, y, w, h). Flags are drawn 8:5 whatever their official ratio. */
export function drawFlag(code: string, x: number, y: number, w: number, h: number, nodes: Node[]): boolean {
  if (!hasFlag(code)) return false;
  const rect = (rx: number, ry: number, rw: number, rh: number, fill: string) => nodes.push({ k: "rect", x: r1(rx), y: r1(ry), w: r1(rw), h: r1(rh), fill });
  // soft shadow so pale flags stand off the paper
  nodes.push({ k: "rect", x: r1(x + h * 0.04), y: r1(y + h * 0.06), w: r1(w), h: r1(h), fill: "#3A2A10", o: 0.25 });
  switch (code) {
    case "bd":
      rect(x, y, w, h, "#006A4E");
      nodes.push({ k: "circle", cx: r1(x + w * 0.45), cy: r1(y + h / 2), r: r1(h * 0.32), fill: "#F42A41" });
      break;
    case "jp":
      rect(x, y, w, h, "#FFFFFF");
      nodes.push({ k: "circle", cx: r1(x + w / 2), cy: r1(y + h / 2), r: r1(h * 0.3), fill: "#BC002D" });
      break;
    case "th":
      rect(x, y, w, h, "#A51931");
      rect(x, y + h / 6, w, (h * 4) / 6, "#F4F5F8");
      rect(x, y + h / 3, w, h / 3, "#2D2A4A");
      break;
    case "in": {
      rect(x, y, w, h, "#FFFFFF");
      rect(x, y, w, h / 3, "#FF9933");
      rect(x, y + (h * 2) / 3, w, h / 3, "#138808");
      const cx = x + w / 2, cy = y + h / 2, rad = h * 0.13;
      let spokes = "";
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 12;
        spokes += `M${r1(cx - Math.cos(a) * rad)} ${r1(cy - Math.sin(a) * rad)}L${r1(cx + Math.cos(a) * rad)} ${r1(cy + Math.sin(a) * rad)}`;
      }
      nodes.push({ k: "path", d: spokes, stroke: "#000080", sw: r1(Math.max(0.5, h * 0.012)) });
      nodes.push({ k: "circle", cx: r1(cx), cy: r1(cy), r: r1(rad), stroke: "#000080", sw: r1(Math.max(0.8, h * 0.025)) });
      break;
    }
    case "it":
      rect(x, y, w, h, "#FFFFFF");
      rect(x, y, w / 3, h, "#009246");
      rect(x + (w * 2) / 3, y, w / 3, h, "#CE2B37");
      break;
    case "tr":
      rect(x, y, w, h, "#E30A17");
      nodes.push({ k: "circle", cx: r1(x + w * 0.36), cy: r1(y + h / 2), r: r1(h * 0.26), fill: "#FFFFFF" });
      nodes.push({ k: "circle", cx: r1(x + w * 0.4), cy: r1(y + h / 2), r: r1(h * 0.21), fill: "#E30A17" });
      nodes.push({ k: "path", d: star(x + w * 0.56, y + h / 2, h * 0.13, Math.PI), fill: "#FFFFFF" });
      break;
    case "cn": {
      // the official 30 × 20 grid, stretched to the box
      rect(x, y, w, h, "#EE1C25");
      const gx = (v: number) => x + (v * w) / 30, gy = (v: number) => y + (v * h) / 20;
      let d = star(gx(5), gy(5), (h * 3) / 20, -Math.PI / 2);
      for (const [sx, sy] of [[10, 2], [12, 4], [12, 7], [10, 9]]) d += star(gx(sx), gy(sy), h / 20, Math.atan2(gy(5) - gy(sy), gx(5) - gx(sx)) + Math.PI);
      nodes.push({ k: "path", d, fill: "#FFDE00" });
      break;
    }
    case "us": {
      for (let i = 0; i < 13; i++) rect(x, y + (i * h) / 13, w, h / 13 + (i < 12 ? 0.3 : 0), i % 2 === 0 ? "#B22234" : "#FFFFFF");
      const cw = w * 0.4, ch = (h * 7) / 13;
      rect(x, y, cw, ch, "#3C3B6E");
      let d = "";
      for (let row = 0; row < 9; row++)
        for (let j = 0; j < (row % 2 === 0 ? 6 : 5); j++) d += star(x + ((row % 2 === 0 ? 2 * j + 1 : 2 * j + 2) * cw) / 12, y + ((row + 1) * ch) / 10, ch * 0.065, -Math.PI / 2);
      nodes.push({ k: "path", d, fill: "#FFFFFF" });
      break;
    }
    case "gb": {
      rect(x, y, w, h, "#012169");
      // a diagonal band of half-width t from corner to corner, kept inside the box
      const L = Math.hypot(w, h);
      const band = (t: number) => {
        const a = (t * L) / h, b = (t * L) / w;
        const P = (px: number, py: number) => `${r1(px)} ${r1(py)}`;
        return (
          `M${P(x, y)}L${P(x + a, y)}L${P(x + w, y + h - b)}L${P(x + w, y + h)}L${P(x + w - a, y + h)}L${P(x, y + b)}Z` +
          `M${P(x + w, y)}L${P(x + w, y + b)}L${P(x + a, y + h)}L${P(x, y + h)}L${P(x, y + h - b)}L${P(x + w - a, y)}Z`
        );
      };
      nodes.push({ k: "path", d: band((h * 3) / 30), fill: "#FFFFFF" });
      nodes.push({ k: "path", d: band(h / 30), fill: "#C8102E" });
      rect(x + w / 2 - h / 6, y, h / 3, h, "#FFFFFF");
      rect(x, y + h / 3, w, h / 3, "#FFFFFF");
      rect(x + w / 2 - h / 10, y, h / 5, h, "#C8102E");
      rect(x, y + h * 0.4, w, h / 5, "#C8102E");
      break;
    }
    case "kr": {
      rect(x, y, w, h, "#FFFFFF");
      const cx = x + w / 2, cy = y + h / 2, R = h / 4;
      const th = Math.atan2(h, w); // the circle is split along the flag's diagonal
      const ux = Math.cos(th), uy = Math.sin(th);
      const P = (k: number) => `${r1(cx + ux * R * k)} ${r1(cy + uy * R * k)}`;
      nodes.push({ k: "circle", cx: r1(cx), cy: r1(cy), r: r1(R), fill: "#0047A0" });
      // red: the upper half, plus the small head on the left, minus the blue head on the right
      nodes.push({ k: "path", d: `M${P(-1)}A${r1(R)} ${r1(R)} 0 0 1 ${P(1)}A${r1(R / 2)} ${r1(R / 2)} 0 0 0 ${P(0)}A${r1(R / 2)} ${r1(R / 2)} 0 0 1 ${P(-1)}Z`, fill: "#CD2E3A" });
      // the four trigrams, each three bars (whole or broken) set across the diagonals
      const bars = (ang: number, pattern: number[][][]) => {
        const dx = Math.cos(ang), dy = Math.sin(ang); // direction out from the centre
        const px = -dy, py = dx; // along a bar
        const bw = h * 0.25 / 2, bh = h / 24, gap = h / 48;
        let d = "";
        pattern.forEach((segs, i) => {
          const dist = h * 0.34 + i * (bh + gap);
          for (const [s0, s1] of segs) {
            const ax = cx + dx * dist, ay = cy + dy * dist;
            const c = (along: number, out: number) => `${r1(ax + px * along * bw + dx * out)} ${r1(ay + py * along * bw + dy * out)}`;
            d += `M${c(s0, 0)}L${c(s1, 0)}L${c(s1, bh)}L${c(s0, bh)}Z`;
          }
        });
        nodes.push({ k: "path", d, fill: "#000000" });
      };
      const whole = [[-1, 1]], broken = [[-1, -0.08], [0.08, 1]];
      bars(Math.PI + th, [whole, whole, whole]); // geon, upper left
      bars(-th, [broken, whole, broken]); // gam, upper right
      bars(Math.PI - th, [whole, broken, whole]); // ri, lower left
      bars(th, [broken, broken, broken]); // gon, lower right
      break;
    }
  }
  nodes.push({ k: "rect", x: r1(x), y: r1(y), w: r1(w), h: r1(h), stroke: "#3A2A10", sw: r1(Math.max(0.6, h * 0.02)), o: 0.35 });
  return true;
}
