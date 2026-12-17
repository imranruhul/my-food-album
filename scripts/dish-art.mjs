// Placeholder dish illustrations, drawn by code from a small "recipe" in the catalog.
// These are NOT production images. Each dish record says so in its rights metadata.
// Output: a 200x200 overhead-view SVG with no ids, gradients or clip paths, so the
// same file can be used as an <img>, drawn on a canvas, or nested inside a larger SVG.

const f = (n) => Math.round(n * 10) / 10;

function rng(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  const r = ch(n >> 16), g = ch((n >> 8) & 255), b = ch(n & 255);
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

const VESSELS = {
  plate: {
    well: 72,
    draw: () =>
      `<circle cx="100" cy="100" r="98" fill="#D8D0BE"/><circle cx="100" cy="100" r="95" fill="#FCFAF4"/><circle cx="100" cy="100" r="77" fill="none" stroke="#E4DCCA" stroke-width="2"/><circle cx="100" cy="100" r="72" fill="#F3EEE2"/>`,
  },
  bowl: {
    well: 82,
    draw: () =>
      `<circle cx="100" cy="100" r="98" fill="#CFC7B4"/><circle cx="100" cy="100" r="94" fill="#FFFDF8"/><circle cx="100" cy="100" r="84" fill="#DDD5C3"/><circle cx="100" cy="100" r="82" fill="#EFE9DC"/>`,
  },
  clay: {
    well: 80,
    draw: () =>
      `<circle cx="100" cy="100" r="98" fill="#7E3F24"/><circle cx="100" cy="100" r="94" fill="#B5643C"/><circle cx="100" cy="100" r="83" fill="#8A4728"/><circle cx="100" cy="100" r="80" fill="#9C5330"/>`,
  },
  glass: {
    well: 60,
    draw: () =>
      `<circle cx="100" cy="100" r="96" fill="#E9DEC6"/><circle cx="100" cy="100" r="92" fill="#F4ECDA"/><circle cx="100" cy="100" r="72" fill="#C9DADC"/><circle cx="100" cy="100" r="68" fill="#F2F8F8"/><circle cx="100" cy="100" r="60" fill="#E3EEEE"/>`,
  },
  cup: {
    well: 52,
    draw: () =>
      `<circle cx="100" cy="100" r="96" fill="#D8D0BE"/><circle cx="100" cy="100" r="93" fill="#FCFAF4"/><circle cx="100" cy="100" r="70" fill="none" stroke="#E4DCCA" stroke-width="2"/><rect x="150" y="89" width="34" height="22" rx="11" fill="#FFFFFF" stroke="#D8D0BE" stroke-width="3"/><circle cx="100" cy="100" r="60" fill="#FFFFFF" stroke="#D8D0BE" stroke-width="2"/><circle cx="100" cy="100" r="52" fill="#EFE9DC"/>`,
  },
  leaf: {
    well: 84,
    draw: () => {
      let s = `<circle cx="100" cy="100" r="98" fill="#2F6630"/><circle cx="100" cy="100" r="95" fill="#3F7D3A"/>`;
      for (let i = -4; i <= 4; i++) {
        const x = 100 + i * 20;
        const half = Math.sqrt(Math.max(0, 93 * 93 - (i * 20) ** 2));
        s += `<path d="M${x} ${f(100 - half)}L${x} ${f(100 + half)}" stroke="#4E9148" stroke-width="2"/>`;
      }
      s += `<path d="M5 100L195 100" stroke="#A9CF7A" stroke-width="3"/>`;
      return s;
    },
  },
};

// Each shape: (x, y, size, rotationDeg, color, rnd) => svg
const g = (x, y, rot, inner) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})">${inner}</g>`;

const SHAPES = {
  chunk: (x, y, s, rot, c, rnd) => {
    const pts = [];
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = s * (0.78 + rnd() * 0.32);
      pts.push(`${f(Math.cos(a) * r)},${f(Math.sin(a) * r)}`);
    }
    return g(x, y, rot, `<polygon points="${pts.join(" ")}" fill="${c}" stroke="${shade(c, -0.12)}" stroke-width="2" stroke-linejoin="round"/><ellipse cx="${f(-s * 0.2)}" cy="${f(-s * 0.25)}" rx="${f(s * 0.3)}" ry="${f(s * 0.14)}" fill="${shade(c, 0.14)}"/>`);
  },
  drum: (x, y, s, rot, c) =>
    g(x, y, rot, `<rect x="${f(s * 0.6)}" y="${f(-s * 0.13)}" width="${f(s * 0.95)}" height="${f(s * 0.26)}" rx="3" fill="#F3E9D2"/><circle cx="${f(s * 1.55)}" cy="${f(-s * 0.14)}" r="${f(s * 0.17)}" fill="#F3E9D2"/><circle cx="${f(s * 1.55)}" cy="${f(s * 0.14)}" r="${f(s * 0.17)}" fill="#F3E9D2"/><ellipse cx="0" cy="0" rx="${f(s * 1.05)}" ry="${f(s * 0.74)}" fill="${c}" stroke="${shade(c, -0.12)}" stroke-width="2"/><ellipse cx="${f(-s * 0.25)}" cy="${f(-s * 0.25)}" rx="${f(s * 0.45)}" ry="${f(s * 0.2)}" fill="${shade(c, 0.13)}"/>`),
  fishSteak: (x, y, s, rot, c) =>
    g(x, y, rot, `<ellipse cx="0" cy="0" rx="${f(s * 1.25)}" ry="${f(s * 0.8)}" fill="${c}" stroke="${shade(c, -0.16)}" stroke-width="2.5"/><path d="M${f(-s * 0.9)} 0L${f(s * 0.9)} 0M${f(-s * 0.4)} ${f(-s * 0.5)}L${f(-s * 0.4)} ${f(s * 0.5)}M${f(s * 0.1)} ${f(-s * 0.55)}L${f(s * 0.1)} ${f(s * 0.55)}M${f(s * 0.55)} ${f(-s * 0.45)}L${f(s * 0.55)} ${f(s * 0.45)}" stroke="${shade(c, -0.14)}" stroke-width="1.6" fill="none"/><circle cx="0" cy="0" r="${f(s * 0.14)}" fill="${shade(c, 0.2)}"/>`),
  fishWhole: (x, y, s, rot, c) =>
    g(x, y, rot, `<polygon points="${f(s * 1.2)},0 ${f(s * 1.9)},${f(-s * 0.55)} ${f(s * 1.9)},${f(s * 0.55)}" fill="${shade(c, -0.08)}"/><ellipse cx="0" cy="0" rx="${f(s * 1.45)}" ry="${f(s * 0.55)}" fill="${c}" stroke="${shade(c, -0.15)}" stroke-width="2"/><circle cx="${f(-s * 0.95)}" cy="${f(-s * 0.1)}" r="${f(s * 0.1)}" fill="#2B2118"/><path d="M${f(-s * 0.3)} ${f(-s * 0.35)}L${f(-s * 0.3)} ${f(s * 0.35)}M${f(s * 0.3)} ${f(-s * 0.35)}L${f(s * 0.3)} ${f(s * 0.35)}" stroke="${shade(c, -0.15)}" stroke-width="1.5"/>`),
  egg: (x, y, s, rot) =>
    g(x, y, rot, `<ellipse cx="0" cy="0" rx="${f(s)}" ry="${f(s * 0.8)}" fill="#FFFDF6" stroke="#E3DAC4" stroke-width="2"/><circle cx="${f(s * 0.1)}" cy="0" r="${f(s * 0.42)}" fill="#F2B233"/>`),
  eggWhole: (x, y, s, rot, c) =>
    g(x, y, rot, `<ellipse cx="0" cy="0" rx="${f(s)}" ry="${f(s * 0.78)}" fill="${c}" stroke="${shade(c, -0.14)}" stroke-width="2"/><ellipse cx="${f(-s * 0.3)}" cy="${f(-s * 0.3)}" rx="${f(s * 0.3)}" ry="${f(s * 0.14)}" fill="${shade(c, 0.14)}"/>`),
  shrimp: (x, y, s, rot, c) => {
    const r = s * 0.75;
    return g(x, y, rot, `<path d="M${f(r)} 0A${f(r)} ${f(r)} 0 1 0 ${f(-r * 0.2)} ${f(r * 0.98)}" fill="none" stroke="${c}" stroke-width="${f(s * 0.6)}" stroke-linecap="round"/><path d="M${f(r)} 0A${f(r)} ${f(r)} 0 1 0 ${f(-r * 0.2)} ${f(r * 0.98)}" fill="none" stroke="${shade(c, -0.14)}" stroke-width="${f(s * 0.6)}" stroke-dasharray="1.5 ${f(s * 0.42)}"/>`);
  },
  potato: (x, y, s, rot, c) =>
    g(x, y, rot, `<ellipse cx="0" cy="0" rx="${f(s)}" ry="${f(s * 0.8)}" fill="${c}" stroke="${shade(c, -0.14)}" stroke-width="2"/>`),
  ball: (x, y, s, rot, c) =>
    g(x, y, 0, `<circle cx="0" cy="0" r="${f(s)}" fill="${c}" stroke="${shade(c, -0.12)}" stroke-width="2"/><ellipse cx="${f(-s * 0.3)}" cy="${f(-s * 0.35)}" rx="${f(s * 0.3)}" ry="${f(s * 0.17)}" fill="#FFFFFF" opacity="0.45"/>`),
  oval: (x, y, s, rot, c) =>
    g(x, y, rot, `<ellipse cx="0" cy="0" rx="${f(s * 1.3)}" ry="${f(s * 0.7)}" fill="${c}" stroke="${shade(c, -0.12)}" stroke-width="2"/><ellipse cx="${f(-s * 0.3)}" cy="${f(-s * 0.25)}" rx="${f(s * 0.5)}" ry="${f(s * 0.14)}" fill="#FFFFFF" opacity="0.4"/>`),
  disc: (x, y, s, rot, c, rnd) => {
    let spots = "";
    for (let i = 0; i < 5; i++) {
      const a = rnd() * 6.28, r = rnd() * s * 0.7;
      spots += `<circle cx="${f(Math.cos(a) * r)}" cy="${f(Math.sin(a) * r)}" r="${f(s * (0.06 + rnd() * 0.08))}" fill="${shade(c, -0.18)}"/>`;
    }
    return g(x, y, rot, `<circle cx="0" cy="0" r="${f(s)}" fill="${c}" stroke="${shade(c, -0.14)}" stroke-width="2"/>${spots}`);
  },
  tri: (x, y, s, rot, c) =>
    g(x, y, rot, `<polygon points="0,${f(-s * 1.05)} ${f(s)},${f(s * 0.75)} ${f(-s)},${f(s * 0.75)}" fill="${c}" stroke="${shade(c, -0.15)}" stroke-width="5" stroke-linejoin="round"/><path d="M0 ${f(-s * 0.6)}L0 ${f(s * 0.45)}" stroke="${shade(c, -0.12)}" stroke-width="2"/>`),
  roll: (x, y, s, rot, c) =>
    g(x, y, rot, `<rect x="${f(-s * 1.4)}" y="${f(-s * 0.5)}" width="${f(s * 2.8)}" height="${f(s)}" rx="${f(s * 0.45)}" fill="${c}" stroke="${shade(c, -0.14)}" stroke-width="2"/><path d="M${f(-s * 0.9)} ${f(-s * 0.2)}L${f(s * 0.9)} ${f(-s * 0.2)}" stroke="${shade(c, 0.12)}" stroke-width="2"/>`),
  stick: (x, y, s, rot, c) =>
    g(x, y, rot, `<rect x="${f(-s * 1.7)}" y="${f(-s * 0.42)}" width="${f(s * 3.4)}" height="${f(s * 0.84)}" rx="${f(s * 0.4)}" fill="${c}" stroke="${shade(c, -0.12)}" stroke-width="2"/><path d="M${f(-s)} ${f(-s * 0.4)}L${f(-s * 0.8)} ${f(s * 0.4)}M${f(-s * 0.3)} ${f(-s * 0.4)}L${f(-s * 0.1)} ${f(s * 0.4)}M${f(s * 0.4)} ${f(-s * 0.4)}L${f(s * 0.6)} ${f(s * 0.4)}M${f(s * 1.1)} ${f(-s * 0.4)}L${f(s * 1.3)} ${f(s * 0.4)}" stroke="${shade(c, -0.2)}" stroke-width="2"/>`),
  spiral: (x, y, s, rot, c) => {
    let d = "";
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const a = t * Math.PI * 5.2;
      const r = s * (0.12 + t * 0.88);
      d += (i ? "L" : "M") + f(Math.cos(a) * r) + " " + f(Math.sin(a) * r);
    }
    return g(x, y, rot, `<path d="${d}" fill="none" stroke="${shade(c, -0.14)}" stroke-width="${f(s * 0.36)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${f(s * 0.24)}" stroke-linecap="round" stroke-linejoin="round"/>`);
  },
  crescent: (x, y, s, rot, c) =>
    g(x, y, rot, `<path d="M${f(-s * 1.2)} 0A${f(s * 1.2)} ${f(s * 1.2)} 0 0 1 ${f(s * 1.2)} 0Q0 ${f(s * 0.55)} ${f(-s * 1.2)} 0Z" fill="${c}" stroke="${shade(c, -0.14)}" stroke-width="2" stroke-linejoin="round"/><path d="M${f(-s * 0.95)} ${f(-s * 0.2)}A${f(s)} ${f(s)} 0 0 1 ${f(s * 0.95)} ${f(-s * 0.2)}" fill="none" stroke="${shade(c, -0.12)}" stroke-width="1.6" stroke-dasharray="3 3"/>`),
  square: (x, y, s, rot, c) =>
    g(x, y, rot, `<rect x="${f(-s * 0.8)}" y="${f(-s * 0.8)}" width="${f(s * 1.6)}" height="${f(s * 1.6)}" rx="${f(s * 0.2)}" fill="${c}" stroke="${shade(c, -0.12)}" stroke-width="2"/><circle cx="0" cy="0" r="${f(s * 0.16)}" fill="${shade(c, -0.2)}"/>`),
  chilli: (x, y, s, rot, c) =>
    g(x, y, rot, `<path d="M${f(-s * 0.8)} 0Q0 ${f(-s * 0.45)} ${f(s * 0.8)} ${f(s * 0.1)}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/><circle cx="${f(-s * 0.85)}" cy="0" r="2.2" fill="#2F6630"/>`),
  lemon: (x, y, s, rot) =>
    g(x, y, rot, `<path d="M${f(-s)} 0A${f(s)} ${f(s)} 0 0 1 ${f(s)} 0Z" fill="#F3E36E" stroke="#9DB640" stroke-width="2.5" stroke-linejoin="round"/><path d="M0 0L0 ${f(-s * 0.85)}M0 0L${f(-s * 0.6)} ${f(-s * 0.6)}M0 0L${f(s * 0.6)} ${f(-s * 0.6)}" stroke="#D8C84E" stroke-width="1.5"/>`),
  onion: (x, y, s, rot, c) =>
    g(x, y, 0, `<circle cx="0" cy="0" r="${f(s)}" fill="#F6ECF4" stroke="${c}" stroke-width="2.5"/><circle cx="0" cy="0" r="${f(s * 0.55)}" fill="none" stroke="${c}" stroke-width="1.8"/>`),
  slice: (x, y, s, rot, c) =>
    g(x, y, 0, `<circle cx="0" cy="0" r="${f(s)}" fill="${shade(c, 0.22)}" stroke="${c}" stroke-width="3"/><circle cx="0" cy="0" r="${f(s * 0.45)}" fill="none" stroke="${c}" stroke-width="1.5" stroke-dasharray="2 3"/>`),
  mound: (x, y, s, rot, c, rnd) => {
    let o = "";
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.28 + rnd();
      o += `<circle cx="${f(Math.cos(a) * s * 0.45)}" cy="${f(Math.sin(a) * s * 0.45)}" r="${f(s * (0.55 + rnd() * 0.15))}" fill="${c}"/>`;
    }
    o += `<circle cx="0" cy="0" r="${f(s * 0.6)}" fill="${shade(c, 0.07)}"/>`;
    for (let i = 0; i < 7; i++) {
      const a = rnd() * 6.28, r = rnd() * s * 0.8;
      o += `<circle cx="${f(Math.cos(a) * r)}" cy="${f(Math.sin(a) * r)}" r="${f(1.5 + rnd() * 2)}" fill="${shade(c, -0.2)}"/>`;
    }
    return g(x, y, rot, o);
  },
  shell: (x, y, s, rot, c) =>
    g(x, y, 0, `<circle cx="0" cy="0" r="${f(s)}" fill="${c}" stroke="${shade(c, -0.16)}" stroke-width="2.5"/><circle cx="0" cy="0" r="${f(s * 0.52)}" fill="#6B4526"/><circle cx="${f(s * 0.12)}" cy="${f(-s * 0.1)}" r="${f(s * 0.2)}" fill="#E9D27A"/><circle cx="${f(-s * 0.18)}" cy="${f(s * 0.12)}" r="${f(s * 0.12)}" fill="#3E8E2F"/>`),
  naan: (x, y, s, rot, c, rnd) => {
    let spots = "";
    for (let i = 0; i < 6; i++) spots += `<circle cx="${f((rnd() - 0.5) * s * 1.1)}" cy="${f((rnd() - 0.3) * s * 1.2)}" r="${f(s * (0.07 + rnd() * 0.09))}" fill="${shade(c, -0.22)}"/>`;
    return g(x, y, rot, `<path d="M0 ${f(-s * 1.45)}C${f(s * 0.9)} ${f(-s * 0.6)} ${f(s * 1.15)} ${f(s * 0.5)} 0 ${f(s * 1.2)}C${f(-s * 1.15)} ${f(s * 0.5)} ${f(-s * 0.9)} ${f(-s * 0.6)} 0 ${f(-s * 1.45)}Z" fill="${c}" stroke="${shade(c, -0.14)}" stroke-width="2"/>${spots}`);
  },
  layers: (x, y, s, rot, c, rnd) => {
    let d = "";
    for (let i = 0; i <= 36; i++) {
      const t = i / 36, a = t * Math.PI * 5, r = s * (0.1 + t * 0.78);
      d += (i ? "L" : "M") + f(Math.cos(a) * r) + " " + f(Math.sin(a) * r);
    }
    let spots = "";
    for (let i = 0; i < 6; i++) {
      const a = rnd() * 6.28, r = rnd() * s * 0.75;
      spots += `<circle cx="${f(Math.cos(a) * r)}" cy="${f(Math.sin(a) * r)}" r="${f(s * (0.06 + rnd() * 0.07))}" fill="${shade(c, -0.2)}"/>`;
    }
    return g(x, y, rot, `<circle cx="0" cy="0" r="${f(s)}" fill="${c}" stroke="${shade(c, -0.14)}" stroke-width="2"/><path d="${d}" fill="none" stroke="${shade(c, -0.1)}" stroke-width="1.6"/>${spots}`);
  },
  dome: (x, y, s, rot, c) =>
    g(x, y, 0, `<circle cx="0" cy="0" r="${f(s)}" fill="${c}" stroke="${shade(c, -0.1)}" stroke-width="2"/><circle cx="0" cy="0" r="${f(s * 0.72)}" fill="${shade(c, 0.03)}" stroke="${shade(c, -0.06)}" stroke-width="1.5"/><circle cx="0" cy="0" r="${f(s * 0.34)}" fill="#8A5A2B" opacity="0.75"/>`),
  flower: (x, y, s, rot, c) => {
    let o = `<circle cx="0" cy="0" r="${f(s)}" fill="${c}" stroke="${shade(c, -0.16)}" stroke-width="2"/>`;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.28;
      o += `<ellipse cx="${f(Math.cos(a) * s * 0.55)}" cy="${f(Math.sin(a) * s * 0.55)}" rx="${f(s * 0.3)}" ry="${f(s * 0.13)}" transform="rotate(${f((a * 180) / Math.PI)} ${f(Math.cos(a) * s * 0.55)} ${f(Math.sin(a) * s * 0.55)})" fill="none" stroke="${shade(c, -0.2)}" stroke-width="1.5"/>`;
    }
    return g(x, y, rot, o + `<circle cx="0" cy="0" r="${f(s * 0.16)}" fill="${shade(c, -0.2)}"/>`);
  },
};

// Scatter kinds are sprinkled everywhere instead of being placed as main pieces.
const SCATTER = {
  herb: (W, n, c, rnd) => {
    let o = "";
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.28, r = Math.sqrt(rnd()) * (W - 8);
      o += `<ellipse cx="${f(100 + Math.cos(a) * r)}" cy="${f(100 + Math.sin(a) * r)}" rx="3.6" ry="1.7" transform="rotate(${f(rnd() * 180)} ${f(100 + Math.cos(a) * r)} ${f(100 + Math.sin(a) * r)})" fill="${c}"/>`;
    }
    return o;
  },
  dots: (W, n, c, rnd, size) => {
    let o = "";
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.28, r = Math.sqrt(rnd()) * (W - 8);
      o += `<circle cx="${f(100 + Math.cos(a) * r)}" cy="${f(100 + Math.sin(a) * r)}" r="${f(4.2 * size * (0.8 + rnd() * 0.4))}" fill="${c}" stroke="${shade(c, -0.14)}" stroke-width="1"/>`;
    }
    return o;
  },
  strands: (W, n, c, rnd) => {
    let o = "";
    for (let i = 0; i < n; i++) {
      const p = () => {
        const a = rnd() * 6.28, r = Math.sqrt(rnd()) * (W - 8);
        return `${f(100 + Math.cos(a) * r)} ${f(100 + Math.sin(a) * r)}`;
      };
      o += `<path d="M${p()}Q${p()} ${p()}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`;
    }
    return o;
  },
};

/**
 * recipe: [vessel, base, ...items]
 *   base: "none" | ["g", background, grainColor, ...moreGrainColors] | ["l", liquidColor, oilColor?]
 *   item: [shape, count, color, sizeScale?]
 */
export function drawDish(id, recipe) {
  const [vesselName, base, ...items] = recipe;
  const vessel = VESSELS[vesselName];
  if (!vessel) throw new Error(`${id}: unknown vessel "${vesselName}"`);
  const W = vessel.well;
  const rnd = rng(id);
  let out = vessel.draw();

  if (Array.isArray(base) && base[0] === "g") {
    const [, bg, ...cols] = base;
    out += `<circle cx="100" cy="100" r="${W - 2}" fill="${bg}"/>`;
    const count = Math.round(W * 2.1);
    for (let i = 0; i < count; i++) {
      const a = rnd() * 6.28, r = Math.sqrt(rnd()) * (W - 7);
      const x = 100 + Math.cos(a) * r, y = 100 + Math.sin(a) * r;
      const c = cols[Math.floor(rnd() * cols.length)];
      out += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="5" ry="1.9" transform="rotate(${f(rnd() * 180)} ${f(x)} ${f(y)})" fill="${c}"/>`;
    }
  } else if (Array.isArray(base) && base[0] === "l") {
    const [, c, oil] = base;
    out += `<circle cx="100" cy="100" r="${W - 2}" fill="${c}"/>`;
    out += `<path d="M${f(100 - W * 0.6)} ${f(100 - W * 0.25)}A${f(W * 0.7)} ${f(W * 0.7)} 0 0 1 ${f(100 + W * 0.2)} ${f(100 - W * 0.66)}" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.28"/>`;
    if (oil) {
      for (let i = 0; i < 9; i++) {
        const a = rnd() * 6.28, r = Math.sqrt(rnd()) * (W - 12);
        out += `<circle cx="${f(100 + Math.cos(a) * r)}" cy="${f(100 + Math.sin(a) * r)}" r="${f(2 + rnd() * 3.5)}" fill="${oil}" opacity="0.7"/>`;
      }
    }
  } else if (base !== "none") {
    throw new Error(`${id}: bad base`);
  }

  const mains = [];
  const scatters = [];
  for (const it of items) {
    const [shape, count, color, scale = 1] = it;
    if (SCATTER[shape]) scatters.push(it);
    else if (SHAPES[shape]) for (let i = 0; i < count; i++) mains.push({ shape, color, scale });
    else throw new Error(`${id}: unknown shape "${shape}"`);
  }
  const T = mains.length;
  const baseSize = Math.max(8, Math.min(34, (W * 0.52) / Math.sqrt(Math.max(1, T))));
  const start = rnd() * 6.28;
  mains.forEach((m, k) => {
    const s = baseSize * m.scale;
    const maxR = Math.max(0, W - s * 1.5 - 3);
    const rr = T === 1 ? 0 : Math.min(maxR, W * 0.8 * Math.sqrt((k + 0.35) / T));
    const a = start + k * 2.39996;
    out += SHAPES[m.shape](100 + Math.cos(a) * rr, 100 + Math.sin(a) * rr, s, rnd() * 360, m.color, rnd);
  });
  for (const [shape, count, color, scale = 1] of scatters) out += SCATTER[shape](W, count, color, rnd, scale);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">${out}</svg>`;
}
