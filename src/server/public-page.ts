// HTML for the public result page and the "this plate is gone" page.
// Written by hand (no React, no JavaScript) to keep it tiny and readable by any crawler.
import type { Lang } from "@/lib/catalog";
import { FB_APP_ID } from "@/lib/config";
import { DOMAIN, STRINGS, dishCount } from "@/lib/i18n";
import type { Snapshot } from "./published";

// Cache rules (explained in HANDOVER-REPORT.md):
//  - page: may be stored, but must be re-checked with the server on every use
//  - image: reused for at most 10 minutes
//  - gone / not found: never stored
export const PAGE_CACHE = "public, no-cache";
export const IMAGE_CACHE = "public, max-age=600, must-revalidate";
export const GONE_CACHE = "no-store";

export function siteOrigin(request: Request): string {
  const configured = process.env.SITE_URL?.replace(/\/+$/, "");
  if (configured) return configured;
  const u = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? u.host;
  const proto = request.headers.get("x-forwarded-proto") ?? u.protocol.replace(":", "");
  return `${proto}://${host}`;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const BN_RANGE = "U+0951-0952,U+0964-0965,U+0980-09FE,U+200C-200D,U+25CC";
const CSS = `
@font-face{font-family:"Noto Serif Bengali";font-weight:700;font-display:swap;src:url(/fonts/noto-serif-bengali-bengali-700-normal.woff2) format("woff2");unicode-range:${BN_RANGE}}
@font-face{font-family:"Noto Sans Bengali";font-weight:400;font-display:swap;src:url(/fonts/noto-sans-bengali-bengali-400-normal.woff2) format("woff2");unicode-range:${BN_RANGE}}
@font-face{font-family:"Noto Sans Bengali";font-weight:700;font-display:swap;src:url(/fonts/noto-sans-bengali-bengali-700-normal.woff2) format("woff2");unicode-range:${BN_RANGE}}
*{box-sizing:border-box}
body{margin:0;background:#FFF7E9;color:#173D32;font-family:"Noto Sans Bengali",system-ui,sans-serif;line-height:1.6;min-height:100vh;display:flex;flex-direction:column}
a{color:inherit}
:focus-visible{outline:3px solid #A83E2A;outline-offset:2px;border-radius:6px}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px;border-bottom:1px solid #173D3222}
.brand{font-family:"Noto Serif Bengali",serif;font-weight:700;font-size:18px;text-decoration:none}
.lang{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border:1px solid #173D3255;border-radius:999px;font-weight:700;font-size:14px;text-decoration:none}
main{width:100%;max-width:720px;margin:0 auto;padding:20px 16px 32px;flex:1}
h1{font-family:"Noto Serif Bengali",serif;font-size:28px;line-height:1.3;margin:16px 0 4px}
h2{font-family:"Noto Serif Bengali",serif;font-size:20px;margin:24px 0 8px}
.card{display:block;width:100%;height:auto;aspect-ratio:1200/630;border-radius:16px;background:#173D3222;box-shadow:0 8px 24px #173D3233}
.facts{font-weight:700;color:#8F3322;font-size:18px;margin:0}
.badge{font-family:"Noto Serif Bengali",serif;font-size:22px;font-weight:700;color:#8F3322;margin:4px 0 0}
ol{margin:0;padding:0;list-style:none;columns:2;column-gap:24px}
li{padding:6px 0;border-bottom:1px solid #173D321a;break-inside:avoid}
.cta{background:#173D32;color:#FFF7E9;border-radius:20px;padding:20px;margin-top:28px;text-align:center}
.cta p{margin:0 0 12px;font-family:"Noto Serif Bengali",serif;font-size:22px;font-weight:700}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:8px 24px;border-radius:999px;background:#A83E2A;color:#fff;font-weight:700;text-decoration:none}
.muted{color:#173D32cc;font-size:14px}
.gone{text-align:center;padding-top:40px}
.made{font-weight:400;font-size:14px}.made a{font-weight:700;display:inline-block;padding:10px 0}
footer{display:flex;flex-direction:column-reverse;align-items:flex-end;gap:2px;padding:14px 20px 18px;border-top:1px solid #173D3222;background:#F7E6C899;font-weight:700;letter-spacing:.02em}
`.replace(/\n/g, "");

function shell(o: { lang: Lang; title: string; head: string; body: string; toggleHref: string }): string {
  const t = STRINGS[o.lang];
  return `<!doctype html><html lang="${o.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#173D32"><title>${esc(o.title)}</title><meta name="robots" content="noindex">${o.head}<link rel="icon" href="/icon.svg" type="image/svg+xml"><style>${CSS}</style></head><body><header><a class="brand" href="/">${esc(t.brand)}</a><a class="lang" href="${o.toggleHref}" lang="${o.lang === "bn" ? "en" : "bn"}" aria-label="${esc(t.langToggleLabel)}">${esc(t.langToggle)}</a></header><main>${o.body}</main><footer lang="en"><span class="made">Made by <a href="/about">Imran Ruhul</a></span><span>${DOMAIN}</span></footer></body></html>`;
}

export function livePage(o: { id: string; origin: string; lang: Lang; snapshot: Snapshot }): string {
  const { snapshot: s, lang } = o;
  const t = STRINGS[lang];
  const f = s.facts[lang];
  const url = `${o.origin}/p/${o.id}`;
  const image = `${url}/preview.jpg`;
  const who = s.displayName ? t.publicBy(s.displayName) : "";
  const facts = [f.countLine, f.detailLine].filter(Boolean).join(" · ");
  const ogTitle = [who || t.brand, f.title].join(": ");
  const ogDesc = [facts, f.badge, t.publicInvite].filter(Boolean).join(" · ");
  const names = s.dishes.map((d) => d[lang]);
  const alt = `${f.title}. ${facts}. ${names.slice(0, 8).join(", ")}`;
  const head = [
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta name="description" content="${esc(ogDesc)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(STRINGS.bn.brand)}">`,
    `<meta property="og:locale" content="${lang === "bn" ? "bn_BD" : "en_US"}">`,
    `<meta property="og:title" content="${esc(ogTitle)}">`,
    `<meta property="og:description" content="${esc(ogDesc)}">`,
    `<meta property="og:image" content="${esc(image)}">`,
    `<meta property="og:image:type" content="image/jpeg">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(alt)}">`,
    FB_APP_ID ? `<meta property="fb:app_id" content="${esc(FB_APP_ID)}">` : "",
    `<meta name="twitter:card" content="summary_large_image">`,
  ].join("");
  const body =
    `<img class="card" src="/p/${o.id}/preview.jpg" width="1200" height="630" alt="${esc(alt)}">` +
    `<h1>${esc(who ? `${who}: ${f.title}` : f.title)}</h1>` +
    `<p class="facts">${esc(facts)}</p>` +
    (f.badge ? `<p class="badge">${esc(f.badge)}</p>` : "") +
    `<h2>${esc(t.fullList)} · ${esc(dishCount(s.dishes.length, lang))}</h2>` +
    `<ol>${names.map((n) => `<li>${esc(n)}</li>`).join("")}</ol>` +
    `<div class="cta"><p>${esc(t.publicInvite)}</p><a class="btn" href="/plates">${esc(t.cta)}</a></div>`;
  return shell({ lang, title: `${ogTitle} · ${t.brand}`, head, body, toggleHref: `/p/${o.id}?lang=${lang === "bn" ? "en" : "bn"}` });
}

export function gonePage(lang: Lang, status: "gone" | "missing"): string {
  const t = STRINGS[lang];
  const title = status === "gone" ? t.goneTitle : t.notFoundTitle;
  const text = status === "gone" ? t.goneBody : t.notFoundBody;
  const plate = `<svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="#8A6426"/><circle cx="60" cy="60" r="53" fill="#C69C5D"/><circle cx="60" cy="60" r="44" fill="none" stroke="#9A7436" stroke-width="2" stroke-dasharray="4 5"/><circle cx="60" cy="60" r="20" fill="none" stroke="#9A7436" stroke-width="2"/></svg>`;
  const body = `<div class="gone">${plate}<h1>${esc(title)}</h1><p>${esc(text)}</p><div class="cta"><p>${esc(t.goneCta)}</p><a class="btn" href="/plates">${esc(t.cta)}</a></div></div>`;
  return shell({ lang, title: `${title} · ${t.brand}`, head: "", body, toggleHref: `?lang=${lang === "bn" ? "en" : "bn"}` });
}
