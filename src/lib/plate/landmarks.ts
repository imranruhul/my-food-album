// Line drawings of one landmark per country, and the colours of each country's album page.
// Drawn with the same instructions as everything else (paths only), so the page, the
// downloads and the server-made image show exactly the same picture.
import type { Node } from "./scene";

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Colours of a country's album page, taken from the owner's design images. */
export type Look = {
  /** outer frame rule and the stamp */
  frame: string;
  /** headings on the paper */
  title: string;
  /** ribbon and score-box pills (cream text on top) */
  ribbon: string;
  /** thin second rule and ornaments */
  gold: string;
  /** landmark line colour */
  ink: string;
};

export const LOOKS: Record<string, Look> = {
  bd: { frame: "#7A2318", title: "#173D32", ribbon: "#173D32", gold: "#B4862F", ink: "#8A4A2E" },
  th: { frame: "#5E2A6E", title: "#5E2A6E", ribbon: "#2F5A34", gold: "#B8964A", ink: "#6E4A8A" },
  jp: { frame: "#28336E", title: "#28336E", ribbon: "#28336E", gold: "#C46A8A", ink: "#3A4A8A" },
  in: { frame: "#C76A1E", title: "#0F5747", ribbon: "#0F5747", gold: "#C9A040", ink: "#8A6A3A" },
  it: { frame: "#9E1E22", title: "#9E1E22", ribbon: "#2F5A2F", gold: "#B8964A", ink: "#6E6A3A" },
  tr: { frame: "#7E1D2A", title: "#7E1D2A", ribbon: "#1E5E5E", gold: "#B8964A", ink: "#7A4A3A" },
  cn: { frame: "#A3161B", title: "#9E1A1F", ribbon: "#1F5A3A", gold: "#C9A040", ink: "#5E6A3A" },
  kr: { frame: "#2E3A8C", title: "#2E3A8C", ribbon: "#3A4A9A", gold: "#C83A4A", ink: "#4A5AA8" },
  us: { frame: "#1F3A6B", title: "#A21D2B", ribbon: "#1F3A6B", gold: "#B22234", ink: "#2F4A7A" },
  gb: { frame: "#7A1E2A", title: "#7A1E2A", ribbon: "#2F5A3A", gold: "#B8964A", ink: "#6E6A4A" },
};
export const lookFor = (cc: string): Look => LOOKS[cc] ?? LOOKS.bd;

/** A pen that draws in a 200 × 100 design space (ground at y = 100), scaled into place. */
function pen(ox: number, oy: number, s: number) {
  const X = (x: number) => r1(ox + x * s), Y = (y: number) => r1(oy + y * s);
  return {
    M: (x: number, y: number) => `M${X(x)} ${Y(y)}`,
    L: (x: number, y: number) => `L${X(x)} ${Y(y)}`,
    Q: (cx: number, cy: number, x: number, y: number) => `Q${X(cx)} ${Y(cy)} ${X(x)} ${Y(y)}`,
    C: (ax: number, ay: number, bx: number, by: number, x: number, y: number) => `C${X(ax)} ${Y(ay)} ${X(bx)} ${Y(by)} ${X(x)} ${Y(y)}`,
    A: (r: number, sweep: 0 | 1, x: number, y: number) => `A${r1(r * s)} ${r1(r * s)} 0 0 ${sweep} ${X(x)} ${Y(y)}`,
    /** closed rectangle */
    R: (x0: number, y0: number, x1: number, y1: number) => `M${X(x0)} ${Y(y0)}L${X(x1)} ${Y(y0)}L${X(x1)} ${Y(y1)}L${X(x0)} ${Y(y1)}Z`,
    /** round arch opening standing on the ground line y1 */
    arch: (cx: number, w: number, top: number, y1: number) => `M${X(cx - w / 2)} ${Y(y1)}L${X(cx - w / 2)} ${Y(top + w / 2)}A${r1((w / 2) * s)} ${r1((w / 2) * s)} 0 0 1 ${X(cx + w / 2)} ${Y(top + w / 2)}L${X(cx + w / 2)} ${Y(y1)}`,
    /** small circle */
    O: (cx: number, cy: number, r: number) => `M${X(cx - r)} ${Y(cy)}A${r1(r * s)} ${r1(r * s)} 0 1 0 ${X(cx + r)} ${Y(cy)}A${r1(r * s)} ${r1(r * s)} 0 1 0 ${X(cx - r)} ${Y(cy)}Z`,
  };
}
type Pen = ReturnType<typeof pen>;

/** Returns [outline, solid] path data: the outline is stroked over a light tint, solid parts are filled. */
const DRAW: Record<string, (p: Pen) => [string, string]> = {
  // Shaheed Smriti Soudho: seven triangular walls, the innermost tallest
  bd: (p) => {
    let d = "";
    for (let i = 0; i < 7; i++) d += p.M(100 - (10 + i * 12), 100) + p.L(100, 100 - (88 - i * 9)) + p.L(100 + 10 + i * 12, 100);
    return [d + p.M(14, 100) + p.L(186, 100), ""];
  },
  // Wat Arun: a tall central prang with smaller ones beside it
  th: (p) => {
    let d = p.R(18, 92, 182, 100);
    const prang = (cx: number, H: number, W: number) => {
      const N = 10, hw = (t: number) => (W / 2) * Math.pow(1 - t, 0.7);
      let out = "";
      for (let i = 0; i <= N; i++) out += (i ? p.L : p.M)(cx - hw(i / N), 92 - (H * i) / N);
      for (let i = N; i >= 0; i--) out += p.L(cx + hw(i / N), 92 - (H * i) / N);
      out += "Z";
      for (let i = 1; i < N - 1; i += 2) out += p.M(cx - hw(i / N), 92 - (H * i) / N) + p.L(cx + hw(i / N), 92 - (H * i) / N);
      return out + p.M(cx, 92 - H) + p.L(cx, 92 - H * 1.14);
    };
    d += prang(100, 74, 44) + prang(62, 42, 24) + prang(138, 42, 24) + prang(32, 26, 15) + prang(168, 26, 15);
    return [d, ""];
  },
  // Mount Fuji with a torii gate and a small pagoda
  jp: (p) => {
    let d = p.M(40, 100) + p.C(66, 92, 80, 60, 88, 30) + p.L(112, 30) + p.C(120, 60, 134, 92, 160, 100);
    d += p.M(80, 52) + p.L(85, 57) + p.L(90, 50) + p.L(96, 58) + p.L(102, 50) + p.L(108, 58) + p.L(114, 50) + p.L(120, 55);
    d += p.M(22, 100) + p.L(22, 58) + p.M(44, 100) + p.L(44, 58) + p.M(15, 67) + p.L(51, 67);
    const solid = p.M(10, 55) + p.Q(33, 49, 56, 55) + p.L(55, 59) + p.Q(33, 53, 11, 59) + "Z" + p.R(31, 59, 35, 67);
    for (let i = 0; i < 3; i++) {
      const y = 98 - i * 13;
      d += p.M(166, y - 2) + p.L(166, y - 10) + p.M(186, y - 2) + p.L(186, y - 10);
      d += p.M(160 + i * 2, y - 10) + p.Q(176, y - 14, 192 - i * 2, y - 10);
    }
    d += p.M(176, 59) + p.L(176, 48);
    return [d, solid];
  },
  // India Gate
  in: (p) => {
    let d = p.M(70, 100) + p.L(70, 36) + p.L(130, 36) + p.L(130, 100);
    d += p.arch(100, 28, 56, 100) + p.R(66, 32, 134, 36) + p.R(78, 20, 122, 32) + p.M(70, 44) + p.L(130, 44);
    d += p.M(90, 20) + p.Q(100, 10, 110, 20) + p.arch(78, 6, 70, 100) + p.arch(122, 6, 70, 100);
    for (const x of [36, 164]) d += p.M(x, 100) + p.L(x, 74) + p.O(x, 71, 3);
    return [d, ""];
  },
  // the Colosseum, with its broken upper ring on one side
  it: (p) => {
    let d = p.M(16, 100) + p.L(16, 40) + p.Q(80, 26, 150, 32) + p.L(150, 44) + p.L(184, 50) + p.L(184, 100);
    const tierTop = (x: number, base: number) => base - 6 * Math.sin((Math.PI * (x - 16)) / 168);
    for (const [y0, y1, maxX] of [[100, 80, 184], [80, 62, 184], [62, 46, 150]] as const) {
      d += p.M(16, tierTop(16, y1)) + p.Q(100, y1 - 12, maxX, tierTop(maxX, y1));
      for (let x = 24; x + 8 <= maxX; x += 16) {
        const top = tierTop(x + 4, y1) + 3;
        d += p.arch(x + 4, 9, top, tierTop(x + 4, y0) - (y0 === 100 ? 0 : 1));
      }
    }
    for (let x = 26; x < 146; x += 14) d += p.R(x, tierTop(x, 46) - 8, x + 4, tierTop(x, 46) - 4);
    return [d, ""];
  },
  // a mosque with a great dome and four minarets
  tr: (p) => {
    let d = p.R(32, 72, 168, 100) + p.R(70, 58, 130, 72) + p.M(68, 58) + p.A(32, 1, 132, 58);
    d += p.M(40, 72) + p.A(12, 1, 64, 72) + p.M(136, 72) + p.A(12, 1, 160, 72) + p.M(100, 26) + p.L(100, 14) + p.O(100, 12, 2);
    for (let x = 80; x <= 120; x += 10) d += p.arch(x, 5, 62, 72);
    for (const x of [12, 26, 174, 188]) d += p.R(x - 3, 30, x + 3, 100) + p.M(x - 5, 52) + p.L(x + 5, 52) + p.M(x - 5, 40) + p.L(x + 5, 40) + p.M(x - 3, 30) + p.L(x, 12) + p.L(x + 3, 30);
    return [d, ""];
  },
  // the Great Wall over the hills, with two watchtowers
  cn: (p) => {
    let d = p.M(0, 74) + p.Q(30, 50, 62, 66) + p.Q(100, 40, 140, 58) + p.Q(170, 46, 200, 70);
    const top = (x: number) => 84 - 16 * Math.sin((x / 200) * Math.PI * 1.2);
    let a = "", b = "", cren = "";
    for (let x = 0; x <= 200; x += 4) {
      a += (x ? p.L : p.M)(x, top(x));
      b += (x ? p.L : p.M)(x, top(x) + 8);
      if (x % 8 === 0 && x < 200) cren += p.R(x, top(x) - 3, x + 3, top(x));
    }
    d += a + b + cren;
    for (const x of [58, 150]) {
      const y = top(x + 7);
      d += p.R(x, y - 18, x + 14, y + 4) + p.arch(x + 7, 5, y - 13, y - 2);
      for (let k = 0; k < 4; k++) d += p.R(x + k * 4, y - 21, x + k * 4 + 2, y - 18);
    }
    return [d, ""];
  },
  // Big Ben and the Houses of Parliament
  gb: (p) => {
    let d = p.R(90, 40, 110, 100) + p.R(87, 22, 113, 40) + p.O(100, 31, 7) + p.M(100, 31) + p.L(100, 26) + p.M(100, 31) + p.L(104, 31);
    d += p.R(90, 14, 110, 22) + p.M(90, 14) + p.L(100, 0) + p.L(110, 14) + p.arch(95, 4, 15, 22) + p.arch(105, 4, 15, 22);
    for (const x of [87, 113]) d += p.M(x, 22) + p.L(x, 17);
    d += p.R(110, 70, 196, 100) + p.R(20, 80, 90, 100);
    for (let x = 114; x <= 192; x += 8) d += p.M(x, 70) + p.L(x, 64) + p.L(x + 1, 60) + p.L(x + 2, 64) + p.L(x + 2, 70) + p.M(x + 4, 76) + p.L(x + 4, 96);
    for (let x = 24; x <= 86; x += 8) d += p.M(x, 84) + p.L(x, 96);
    return [d, ""];
  },
  // the palace gate: a stone base with three arches and a two-tier roof, and Namsan Tower
  kr: (p) => {
    let d = p.M(30, 100) + p.L(34, 72) + p.L(166, 72) + p.L(170, 100) + p.arch(100, 16, 80, 100) + p.arch(70, 12, 84, 100) + p.arch(130, 12, 84, 100);
    d += p.R(52, 56, 148, 72) + p.R(64, 40, 136, 48);
    for (let x = 60; x <= 140; x += 10) d += p.M(x, 58) + p.L(x, 72);
    const roof1 = p.M(30, 50) + p.Q(40, 58, 60, 56) + p.L(140, 56) + p.Q(160, 58, 170, 50) + p.L(150, 46) + p.L(50, 46) + "Z";
    const roof2 = p.M(42, 34) + p.Q(52, 42, 70, 40) + p.L(130, 40) + p.Q(148, 42, 158, 34) + p.L(140, 28) + p.L(60, 28) + "Z";
    d += roof1 + roof2 + p.M(60, 28) + p.L(140, 28);
    d += p.M(186, 100) + p.L(186, 34) + p.M(180, 36) + p.Q(186, 26, 192, 36) + "Z" + p.M(186, 28) + p.L(186, 8);
    return [d, ""];
  },
  // the Capitol
  us: (p) => {
    let d = p.R(12, 78, 188, 100) + p.R(70, 64, 130, 78) + p.M(76, 64) + p.L(100, 54) + p.L(124, 64);
    for (let x = 16; x <= 184; x += 6) if (x < 70 || x > 130) d += p.M(x, 82) + p.L(x, 98);
    for (let x = 74; x <= 126; x += 6) d += p.M(x, 68) + p.L(x, 78);
    d += p.R(80, 44, 120, 54);
    for (let x = 83; x <= 117; x += 4) d += p.M(x, 46) + p.L(x, 54);
    d += p.M(80, 44) + p.C(80, 18, 120, 18, 120, 44) + p.M(90, 42) + p.Q(92, 28, 98, 25) + p.M(110, 42) + p.Q(108, 28, 102, 25);
    d += p.R(96, 17, 104, 24) + p.M(100, 17) + p.L(100, 8) + p.O(100, 7, 1.6);
    return [d, ""];
  },
};

export const hasLandmark = (cc: string) => cc in DRAW;

/** Draws the country's landmark centred in the box, keeping its 2:1 shape. With `scenery`,
 *  a ground line and small trees fill the rest of the width, as in the design images. */
export function drawLandmark(cc: string, x: number, y: number, w: number, h: number, ink: string, nodes: Node[], scenery = false): boolean {
  const draw = DRAW[cc];
  if (!draw) return false;
  const s = Math.min(h / 100, w / 200);
  const ox = x + w / 2 - 100 * s, oy = y + h - 100 * s;
  const sw = r1(Math.max(0.7, s * 0.9));
  const [outline, solid] = draw(pen(ox, oy, s));
  if (scenery) {
    const g = pen(x, oy, s);
    let d = `M${r1(x)} ${r1(y + h)}L${r1(x + w)} ${r1(y + h)}`;
    // trees: rounded crowns on short trunks, both sides of the landmark
    const leftEnd = (ox - x) / s - 6, rightStart = (ox + 200 * s - x) / s + 6, end = w / s;
    let k = 0;
    for (const [from, to] of [[6, leftEnd], [rightStart, end - 6]]) {
      for (let tx = from + 8; tx + 8 <= to; tx += 19, k++) {
        const r = 6 + ((k * 7) % 5);
        d += g.M(tx, 100) + g.L(tx, 100 - r) + g.O(tx, 100 - r * 1.9, r);
      }
    }
    nodes.push({ k: "path", d, stroke: ink, sw, o: 0.75 });
  }
  nodes.push({ k: "path", d: outline, fill: ink, o: 0.08 });
  nodes.push({ k: "path", d: outline, stroke: ink, sw });
  if (solid) nodes.push({ k: "path", d: solid, fill: ink });
  return true;
}
