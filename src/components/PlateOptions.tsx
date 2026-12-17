"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, CUISINES, isRegion, parsePlateKey, type PlateSpec } from "@/lib/catalog";
import { DEMO, DEMO_FAV_CARD } from "@/lib/demo";
import { dishCount, formatDate, num, plateDesc, plateName, ratio } from "@/lib/i18n";
import { buildCard, buildPlateOnly } from "@/lib/plate/scene";
import { categoryCompletion, cuisineCompletion } from "@/lib/score";
import { Flag } from "./Flag";
import { listOccasionDrafts, loadIds, storageKey, today, type DraftInfo } from "@/lib/store";
import { useLang } from "./Lang";
import { PlateSvg } from "./PlateSvg";

type Saved = { counts: Record<string, number>; drafts: DraftInfo[] };

/** The plate choices, always in the same order: Foods I have eaten, Favourites, Today's Special (with Party and Treat), then lifetime categories. */
export function PlateOptions() {
  const { lang, t } = useLang();
  const [saved, setSaved] = useState<Saved>({ counts: {}, drafts: [] });

  useEffect(() => {
    const date = today();
    const counts: Record<string, number> = {};
    for (const key of ["favorites", "special", "party", "treat"]) counts[key] = loadIds(storageKey(parsePlateKey(key)!, date)).length;
    const tasted = new Set(loadIds("mfp:v1:tasted"));
    for (const c of CATEGORIES) counts["c-" + c.id] = categoryCompletion(c.id, tasted).tasted;
    counts.tasted = cuisineCompletion(tasted).tasted;
    setSaved({ counts, drafts: listOccasionDrafts().filter((d) => d.date !== date) });
  }, []);

  const status = (key: string) => {
    const n = saved.counts[key] ?? 0;
    return n > 0 ? `${dishCount(n, lang)} · ${t.continue}` : t.start;
  };
  const thumb = (plate: PlateSpec, ids: string[]) => <PlateThumb plate={plate} ids={ids} />;
  // home albums (Bangladeshi, regional map) in the third column; other countries in their own row; collections as chips
  const home = CATEGORIES.filter((c) => (c.kind === "cuisine" && c.cc === "bd") || isRegion(c));
  const foreign = CATEGORIES.filter((c) => c.kind === "cuisine" && c.cc !== "bd");
  const collections = CATEGORIES.filter((c) => !home.includes(c) && !foreign.includes(c));
  const progress = (id: string) => {
    const n = saved.counts["c-" + id] ?? 0;
    const total = categoryCompletion(id, new Set()).total;
    return n > 0 ? `${dishCount(n, lang)} / ${dishCount(total, lang)} · ${t.continue}` : `${dishCount(total, lang)} · ${t.start}`;
  };
  const special = parsePlateKey("special")!, party = parsePlateKey("party")!, treat = parsePlateKey("treat")!;
  const passport = parsePlateKey("tasted")!;

  return (
    // the three cards of a row share one height; foreign countries have their own full-width row, so none runs long
    <div className="grid gap-4 lg:grid-cols-3">
      {/* 0. The top plate: everything I have eaten, counted country by country */}
      <Link href="/make/tasted" className="flex flex-col gap-4 rounded-3xl border-2 border-terracotta bg-white/70 p-4 shadow-md transition-transform hover:-translate-y-0.5 sm:flex-row sm:items-center lg:col-span-3">
        <div className="mx-auto w-44 shrink-0 sm:mx-0 sm:w-48">{thumb(passport, DEMO.tasted)}</div>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-3xl font-bold text-terracotta-deep">{t.tastedName}</h3>
          <p className="mt-1 text-green/90">{t.tastedDesc}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {CUISINES.map((c) => (
              <li key={c.id} className="inline-flex items-center gap-2 rounded-full border border-green/20 bg-cream px-3 py-1 text-sm font-bold">
                <Flag code={c.cc} className="w-7" />
                <span>
                  {lang === "bn" ? c.sbn : c.sen} {ratio(saved.counts["c-" + c.id] ?? 0, categoryCompletion(c.id, new Set()).total, lang)}
                </span>
              </li>
            ))}
          </ul>
          <span className="mt-1 inline-flex min-h-11 items-center font-bold text-terracotta-deep">{status("tasted")} →</span>
        </div>
      </Link>
      {/* 1. Favourites: a mini album page, pinned at a slant to a wine-and-rose card scattered with hearts */}
      <Link
        href="/make/favorites"
        className="on-dark group relative flex flex-col overflow-hidden rounded-3xl p-4 text-cream shadow-md transition-transform hover:-translate-y-0.5"
        style={{ background: "linear-gradient(155deg, #7E2A4A 0%, #5A2238 55%, #3E1527 100%)" }}
      >
        <FavHearts />
        <div className="relative mx-auto mt-2 w-[86%] max-w-72 -rotate-3 rounded-lg bg-[#FBEEEA] p-1.5 shadow-[0_12px_28px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:rotate-0">
          <FavAlbumMini />
          <span aria-hidden="true" className="absolute -right-3 -top-3 grid h-10 w-10 place-items-center rounded-full bg-[#B8476A] text-lg text-cream shadow-md ring-2 ring-[#FBEEEA]">♥</span>
        </div>
        <h3 className="relative mt-5 font-display text-2xl font-bold">{t.favName}</h3>
        <p className="relative mt-1 text-cream/90">{t.favDesc}</p>
        <p className="relative mt-2 text-sm text-[#F7C6D4]">{t.favHint}</p>
        <span className="relative mt-auto inline-flex min-h-11 items-center pt-3 font-bold text-[#F7C6D4]">{status("favorites")} →</span>
      </Link>

      {/* 2. Today's Special with its two variants */}
      <section aria-labelledby="today-h" className="flex flex-col rounded-3xl border-2 border-brass bg-white/60 p-4 shadow-md">
        <h3 id="today-h" className="sr-only">
          {t.todayGroup}
        </h3>
        <Link href="/make/special" className="group flex items-center gap-3 rounded-2xl">
          <div className="w-28 shrink-0">{thumb(special, DEMO.special)}</div>
          <div>
            <p className="font-display text-2xl font-bold">{t.specialName}</p>
            <p className="text-green/85">{t.specialDesc}</p>
            <span className="inline-flex min-h-11 items-center font-bold text-terracotta-deep">{status("special")} →</span>
          </div>
        </Link>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <Link href="/make/party" className="on-dark flex flex-col rounded-2xl bg-terracotta-deep p-3 text-cream">
            <div className="mx-auto w-20">{thumb(party, DEMO.party)}</div>
            <p className="mt-2 font-display text-lg font-bold">{t.partyName}</p>
            <p className="text-sm text-cream/90">{t.partyDesc}</p>
            <span className="mt-auto inline-flex min-h-11 items-center pt-1 text-sm font-bold text-brass-light">{status("party")} →</span>
          </Link>
          <Link href="/make/treat" className="flex flex-col rounded-2xl bg-cream-deep p-3 text-[#5A2114]">
            <div className="mx-auto w-20">{thumb(treat, DEMO.treat)}</div>
            <p className="mt-2 font-display text-lg font-bold">{t.treatName}</p>
            <p className="text-sm">{t.treatDesc}</p>
            <span className="mt-auto inline-flex min-h-11 items-center pt-1 text-sm font-bold text-terracotta-deep">{status("treat")} →</span>
          </Link>
        </div>
        <p className="mt-2 text-xs text-green/85">{t.todayGroupSub}</p>
        {saved.drafts.length > 0 ? (
          <div className="mt-2 border-t border-green/10 pt-2">
            <p className="text-sm font-bold">{t.earlierDrafts}</p>
            <ul className="mt-1 space-y-1">
              {saved.drafts.slice(0, 5).map((d) => (
                <li key={d.variant + d.date}>
                  <Link href={`/result/${d.variant}?d=${d.date}`} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
                    {plateName(parsePlateKey(d.variant)!, lang)} · {formatDate(d.date, lang)} · {dishCount(d.count, lang)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {/* 3. Lifetime-tasted albums at home: Bangladeshi and the regional map, then the collections as chips */}
      <section aria-labelledby="life-h" className="flex flex-col rounded-3xl border border-green/20 bg-white/60 p-4 shadow-md">
        <h3 id="life-h" className="text-sm font-bold text-brass-ink">
          {t.lifetimeGroup}
        </h3>
        <ul className="mt-1 divide-y divide-green/10">
          {home.map((c) => {
            const plate = parsePlateKey("c-" + c.id)!;
            return (
              <li key={c.id}>
                <Link href={`/make/c-${c.id}`} className="flex items-center gap-3 py-2">
                  <div className="w-24 shrink-0">
                    <PlateThumb plate={plate} ids={isRegion(c) ? ["mezbani-beef", "mishti-doi", "chomchom", "beef-satkora", "chui-jhal", "kacchi-biryani"] : ["kacchi-biryani", "shorshe-ilish", "panta-ilish", "mezbani-beef", "nihari", "patishapta", "chomchom"]} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-2xl font-bold">{plateName(plate, lang)}</p>
                    <p className="text-green/85">{plateDesc(plate, lang)}</p>
                    <span className="inline-flex min-h-9 items-center text-sm font-bold text-terracotta-deep">{progress(c.id)} →</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
        {collections.length ? (
          <div className="mt-2 border-t border-green/10 pt-3">
            <p className="text-sm font-bold text-brass-ink">{t.moreAlbums}</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {collections.map((c) => (
                <li key={c.id}>
                  <Link href={`/make/c-${c.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-green/20 bg-cream px-3 text-sm font-bold hover:border-terracotta/50">
                    {plateName(parsePlateKey("c-" + c.id)!, lang)}
                    <span className="font-normal text-green/80">{num(saved.counts["c-" + c.id] ?? 0, lang)}/{num(categoryCompletion(c.id, new Set()).total, lang)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {/* 4. Each foreign country's own album: equal tiles in a full-width row */}
      {foreign.length ? (
        <section aria-labelledby="foreign-h" className="rounded-3xl border border-green/20 bg-white/60 p-4 shadow-md lg:col-span-3">
          <h3 id="foreign-h" className="font-display text-2xl font-bold">
            {t.foreignGroup}
          </h3>
          <p className="mt-1 text-green/85">{t.foreignGroupSub}</p>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {foreign.map((c) => {
              const done = saved.counts["c-" + c.id] ?? 0;
              const total = categoryCompletion(c.id, new Set()).total;
              return (
                <li key={c.id}>
                  <Link href={`/make/c-${c.id}`} className="flex h-full flex-col gap-2 rounded-2xl border-2 border-green/15 bg-cream p-3 transition-transform hover:-translate-y-0.5 hover:border-terracotta/50 sm:flex-row sm:items-center">
                    <Flag code={c.cc} className="w-12 shrink-0 rounded-sm shadow-sm sm:w-14" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-lg font-bold leading-tight">{plateName(parsePlateKey("c-" + c.id)!, lang)}</span>
                      <span className="mt-0.5 block text-sm font-bold text-terracotta-deep">{progress(c.id)} →</span>
                      {done > 0 ? (
                        <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-green/15" aria-hidden="true">
                          <span className="block h-full rounded-full bg-terracotta" style={{ width: `${Math.max(4, (done * 100) / total)}%` }} />
                        </span>
                      ) : null}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-green/85">{t.moreSoon}</p>
        </section>
      ) : null}
    </div>
  );
}

/** The real favourites album picture, small: what the person will get. */
function FavAlbumMini() {
  const { lang } = useLang();
  const scene = useMemo(() => buildCard({ plate: parsePlateKey("favorites")!, ids: DEMO_FAV_CARD, lang, size: "square" }), [lang]);
  return <PlateSvg scene={scene} className="overflow-hidden rounded-md" label="" />;
}

/** Soft hearts in the background of the favourites card (decoration only). */
function FavHearts() {
  const hearts = [
    { x: "6%", y: "8%", s: 26, o: 0.18, r: -14 },
    { x: "84%", y: "6%", s: 18, o: 0.22, r: 12 },
    { x: "88%", y: "44%", s: 34, o: 0.12, r: 18 },
    { x: "4%", y: "52%", s: 16, o: 0.2, r: -8 },
    { x: "78%", y: "82%", s: 22, o: 0.16, r: -18 },
    { x: "14%", y: "88%", s: 40, o: 0.08, r: 10 },
  ];
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
      {hearts.map((h, i) => (
        <svg key={i} x={h.x} y={h.y} width={h.s} height={h.s} viewBox="0 0 24 24" overflow="visible">
          <path transform={`rotate(${h.r} 12 12)`} d="M12 21s-8.5-5.4-8.5-11.2A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.5 3.4C20.5 15.6 12 21 12 21z" fill="#F7C6D4" opacity={h.o} />
        </svg>
      ))}
    </svg>
  );
}

function PlateThumb({ plate, ids }: { plate: PlateSpec; ids: string[] }) {
  const { lang } = useLang();
  const scene = useMemo(() => buildPlateOnly(plate, ids, lang), [plate, ids, lang]);
  return <PlateSvg scene={scene} label="" />;
}
